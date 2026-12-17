ALTER TABLE public.inspections
  ADD COLUMN IF NOT EXISTS archived_at timestamptz,
  ADD COLUMN IF NOT EXISTS archived_reason text,
  ADD COLUMN IF NOT EXISTS archived_source text,
  ADD COLUMN IF NOT EXISTS archived_previous_status text,
  ADD COLUMN IF NOT EXISTS ftr_cleared_at timestamptz,
  ADD COLUMN IF NOT EXISTS ftr_cleared_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS ftr_cleared_reviewed_by uuid;

ALTER TABLE public.inspections DROP CONSTRAINT inspections_status_check;
ALTER TABLE public.inspections ADD CONSTRAINT inspections_status_check CHECK (status = ANY (ARRAY['pending','pending_assignment','assigned','in_progress','submitted','in_review','needs_changes','approved','published','sent','archived']));

CREATE INDEX IF NOT EXISTS inspections_ftr_cleared_idx ON public.inspections (ftr_cleared_at) WHERE ftr_cleared_at IS NOT NULL;

-- Archived inspections are visible and writable only for admins.
CREATE POLICY archived_inspections_admin_only ON public.inspections AS RESTRICTIVE FOR ALL TO authenticated
  USING (status <> 'archived' OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- An archived inspection only leaves that state through the automatic reactivation.
CREATE OR REPLACE FUNCTION public.guard_archived_inspection() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status = 'archived' AND NEW.status IS DISTINCT FROM OLD.status
     AND COALESCE(current_setting('app.ftr_reactivating', true), '') <> '1' THEN
    RAISE EXCEPTION 'archived_inspection_locked';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_guard_archived_inspection BEFORE UPDATE OF status ON public.inspections
  FOR EACH ROW EXECUTE FUNCTION public.guard_archived_inspection();

-- HubSpot cleared the contract end date: archive if not started, otherwise flag for the admin.
CREATE OR REPLACE FUNCTION public.ftr_archive_checkout(p_inspection_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i public.inspections;
BEGIN
  SELECT * INTO i FROM public.inspections WHERE id = p_inspection_id FOR UPDATE;
  IF NOT FOUND OR i.inspection_type <> 'check_out' OR i.market <> 'CL' THEN RETURN 'not_eligible'; END IF;
  IF i.status = 'archived' THEN
    RETURN CASE WHEN i.archived_source = 'hubspot_ftr_cleared' THEN 'already_archived' ELSE 'archived_other_reason' END;
  END IF;
  IF i.status IN ('pending','pending_assignment','assigned') THEN
    UPDATE public.inspections SET status = 'archived', archived_at = now(),
      archived_reason = 'Arrendatario desistió: FTR eliminada en HubSpot',
      archived_source = 'hubspot_ftr_cleared', archived_previous_status = i.status
    WHERE id = i.id;
    INSERT INTO public.inspection_audit_log (inspection_id, previous_status, new_status, action, note)
    VALUES (i.id, i.status, 'archived', 'ftr_cleared_archived', 'Arrendatario desistió: FTR eliminada en HubSpot');
    RETURN 'archived';
  END IF;
  IF i.ftr_cleared_at IS NOT NULL THEN RETURN 'already_flagged'; END IF;
  UPDATE public.inspections SET ftr_cleared_at = now(), ftr_cleared_reviewed_at = NULL, ftr_cleared_reviewed_by = NULL WHERE id = i.id;
  INSERT INTO public.inspection_audit_log (inspection_id, previous_status, new_status, action, note)
  VALUES (i.id, i.status, i.status, 'ftr_cleared_flagged', 'FTR eliminada en HubSpot con el check-out ya iniciado o terminado');
  RETURN 'flagged';
END $$;

-- A date arrived again for the contract: reactivate what this notice archived, or close the admin flag.
CREATE OR REPLACE FUNCTION public.ftr_restore_checkout(p_inspection_id uuid, p_date date) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i public.inspections; d text := to_char(p_date, 'YYYY-MM-DD'); snap jsonb; ov jsonb;
BEGIN
  IF p_date IS NULL THEN RETURN 'not_eligible'; END IF;
  SELECT * INTO i FROM public.inspections WHERE id = p_inspection_id FOR UPDATE;
  IF NOT FOUND OR i.inspection_type <> 'check_out' OR i.market <> 'CL' THEN RETURN 'not_eligible'; END IF;
  IF i.status = 'archived' THEN
    IF i.archived_source IS DISTINCT FROM 'hubspot_ftr_cleared' THEN RETURN 'archived_other_reason'; END IF;
    snap := (COALESCE(i.property_snapshot_json, '{}'::jsonb) - 'fecha_recoleccion_llaves' - 'hora_recoleccion_llaves')
            || jsonb_build_object('fecha_de_termino_real_de_contrato', d);
    ov := i.property_overrides_json;
    IF ov IS NOT NULL THEN
      ov := ov - 'fecha_recoleccion_llaves' - 'hora_recoleccion_llaves';
      IF ov ? 'fecha_de_termino_real_de_contrato' THEN ov := ov || jsonb_build_object('fecha_de_termino_real_de_contrato', d); END IF;
    END IF;
    PERFORM set_config('app.ftr_reactivating', '1', true);
    UPDATE public.inspections SET status = COALESCE(i.archived_previous_status, 'pending_assignment'),
      archived_at = NULL, archived_reason = NULL, archived_source = NULL, archived_previous_status = NULL,
      ftr_cleared_at = NULL, ftr_cleared_reviewed_at = NULL, ftr_cleared_reviewed_by = NULL,
      scheduled_at = NULL, property_snapshot_json = snap, property_overrides_json = ov
    WHERE id = i.id;
    PERFORM set_config('app.ftr_reactivating', '', true);
    INSERT INTO public.inspection_audit_log (inspection_id, previous_status, new_status, action, note)
    VALUES (i.id, 'archived', COALESCE(i.archived_previous_status, 'pending_assignment'), 'ftr_reactivated',
      'Reactivado por nueva FTR en HubSpot (' || d || '). La visita anterior queda sin efecto: hay que coordinarla de nuevo.');
    RETURN 'reactivated';
  END IF;
  IF i.ftr_cleared_at IS NOT NULL THEN
    UPDATE public.inspections SET ftr_cleared_at = NULL, ftr_cleared_reviewed_at = NULL, ftr_cleared_reviewed_by = NULL WHERE id = i.id;
    INSERT INTO public.inspection_audit_log (inspection_id, previous_status, new_status, action, note)
    VALUES (i.id, i.status, i.status, 'ftr_flag_closed', 'Aviso cerrado: llegó una nueva FTR desde HubSpot (' || d || ')');
    RETURN 'flag_closed';
  END IF;
  RETURN 'no_flag';
END $$;

REVOKE EXECUTE ON FUNCTION public.ftr_archive_checkout(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ftr_restore_checkout(uuid, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ftr_archive_checkout(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.ftr_restore_checkout(uuid, date) TO service_role;

-- Admin marks the "FTR cleared" notice as reviewed.
CREATE OR REPLACE FUNCTION public.ack_ftr_cleared(p_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'admin_required'; END IF;
  UPDATE public.inspections SET ftr_cleared_reviewed_at = now(), ftr_cleared_reviewed_by = auth.uid()
  WHERE id = p_id AND ftr_cleared_at IS NOT NULL AND ftr_cleared_reviewed_at IS NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.ack_ftr_cleared(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ack_ftr_cleared(uuid) TO authenticated, service_role;