CREATE TABLE public.inspection_key_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES public.inspections(id) ON DELETE CASCADE,
  work_order_id uuid REFERENCES public.inspection_work_orders(id) ON DELETE SET NULL,
  origin text NOT NULL CHECK (origin IN ('recepcion','orden_trabajo','administrador')),
  location text NOT NULL CHECK (location IN ('candado','conserjeria','oficina_homie','persona','otro')),
  lock_code text,
  lock_place text,
  holder_role text CHECK (holder_role IS NULL OR holder_role IN ('receptor','contratista','propietario','administracion')),
  holder_name text,
  return_date date,
  detail text,
  accesses text[] NOT NULL DEFAULT '{}',
  key_sets integer CHECK (key_sets IS NULL OR key_sets >= 1),
  photo_path text,
  created_by uuid,
  created_by_email text,
  created_by_name text,
  created_by_role text,
  client_id uuid UNIQUE,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX inspection_key_movements_inspection_idx ON public.inspection_key_movements (inspection_id, created_at DESC);
CREATE INDEX inspection_key_movements_work_order_idx ON public.inspection_key_movements (work_order_id);
GRANT SELECT ON public.inspection_key_movements TO authenticated;
GRANT ALL ON public.inspection_key_movements TO service_role;
ALTER TABLE public.inspection_key_movements ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.can_read_key_movements(p_inspection_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p JOIN public.inspections i ON i.id = p_inspection_id
    WHERE p.id = auth.uid() AND p.is_active AND p.approval_status = 'approved'
      AND (
        public.has_role(p.id, 'admin')
        OR (i.status <> 'archived' AND (
          (p.role IS DISTINCT FROM 'property_advisor' AND (i.executive_id = p.id OR i.inspector_id = p.id))
          OR public.contractor_can_read_work_evidence(i.id)
          OR EXISTS (SELECT 1 FROM public.inspection_work_orders w WHERE w.inspection_id = i.id AND w.final_inspector_id = p.id)
          OR EXISTS (SELECT 1 FROM public.additional_quotation_work_orders w JOIN public.inspection_additional_quotations q ON q.id = w.quotation_id
                     WHERE q.inspection_id = i.id AND w.contractor_id IS NOT NULL AND w.contractor_id = public.current_contractor_id())
        ))
      )
  );
$$;
REVOKE ALL ON FUNCTION public.can_read_key_movements(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_key_movements(uuid) TO authenticated, service_role;

CREATE POLICY key_movements_read ON public.inspection_key_movements FOR SELECT TO authenticated
  USING (public.can_read_key_movements(inspection_id));

CREATE FUNCTION public.key_movement_immutable() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF pg_trigger_depth() <= 1 THEN RAISE EXCEPTION 'key_movement_immutable'; END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;
CREATE TRIGGER key_movement_immutable BEFORE UPDATE OR DELETE ON public.inspection_key_movements FOR EACH ROW EXECUTE FUNCTION public.key_movement_immutable();

CREATE FUNCTION public.key_movement_error(p jsonb, p_today date) RETURNS text LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE u text; r text; d text; a text;
BEGIN
  IF p IS NULL OR jsonb_typeof(p) IS DISTINCT FROM 'object' THEN RETURN 'ubicacion_invalida'; END IF;
  u := p->>'ubicacion'; r := p#>>'{persona,rol}'; d := NULLIF(btrim(COALESCE(p#>>'{persona,devuelve_el}','')),'');
  IF u IS NULL OR u NOT IN ('candado','conserjeria','oficina_homie','persona','otro') THEN RETURN 'ubicacion_invalida'; END IF;
  IF u = 'otro' AND p_today >= DATE '2027-02-01' THEN RETURN 'otro_no_disponible'; END IF;
  IF u = 'candado' AND NULLIF(btrim(COALESCE(p#>>'{candado,codigo}','')),'') IS NULL THEN RETURN 'candado_sin_codigo'; END IF;
  IF u = 'persona' THEN
    IF r IS NULL OR r NOT IN ('receptor','contratista','propietario','administracion') THEN RETURN 'persona_rol_invalido'; END IF;
    IF NULLIF(btrim(COALESCE(p#>>'{persona,nombre}','')),'') IS NULL THEN RETURN 'persona_sin_nombre'; END IF;
    IF r <> 'propietario' AND d IS NULL THEN RETURN 'persona_sin_fecha'; END IF;
    IF d IS NOT NULL THEN
      IF d !~ '^\d{4}-\d{2}-\d{2}$' THEN RETURN 'fecha_invalida'; END IF;
      BEGIN PERFORM d::date; EXCEPTION WHEN others THEN RETURN 'fecha_invalida'; END;
    END IF;
  END IF;
  IF u = 'otro' AND NULLIF(btrim(COALESCE(p->>'detalle','')),'') IS NULL THEN RETURN 'otro_sin_detalle'; END IF;
  IF p ? 'accesos' AND jsonb_typeof(p->'accesos') <> 'null' THEN
    IF jsonb_typeof(p->'accesos') <> 'array' THEN RETURN 'accesos_invalidos'; END IF;
    FOR a IN SELECT jsonb_array_elements_text(p->'accesos') LOOP
      IF a NOT IN ('llave_depto','control_porton','tarjeta','tag') THEN RETURN 'accesos_invalidos'; END IF;
    END LOOP;
  END IF;
  IF p ? 'juegos' AND jsonb_typeof(p->'juegos') <> 'null' THEN
    IF jsonb_typeof(p->'juegos') <> 'number' OR (p->>'juegos')::numeric < 1 OR (p->>'juegos')::numeric <> floor((p->>'juegos')::numeric) THEN RETURN 'juegos_invalidos'; END IF;
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.key_movement_error(jsonb, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.key_movement_error(jsonb, date) TO authenticated, service_role;

CREATE FUNCTION public.key_movement_insert(p_inspection_id uuid, p_origin text, p_data jsonb, p_work_order_id uuid DEFAULT NULL, p_client_id uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i public.inspections; pr public.profiles; err text; u text; photo text; rid uuid; rol text; acc text[]; data jsonb;
  v_code text; v_place text; v_hrole text; v_hname text; v_return date; v_detail text; v_sets integer;
BEGIN
  IF p_client_id IS NOT NULL THEN
    SELECT id INTO rid FROM public.inspection_key_movements WHERE client_id = p_client_id;
    IF rid IS NOT NULL THEN RETURN rid; END IF;
  END IF;
  SELECT * INTO i FROM public.inspections WHERE id = p_inspection_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'inspection_not_found'; END IF;
  IF i.market IS DISTINCT FROM 'CL' THEN RAISE EXCEPTION 'keys_market_not_enabled'; END IF;
  IF p_origin IS NULL OR p_origin NOT IN ('recepcion','orden_trabajo','administrador') THEN RAISE EXCEPTION 'invalid_origin'; END IF;
  err := public.key_movement_error(p_data, (now() AT TIME ZONE 'America/Santiago')::date);
  IF err IS NOT NULL THEN RAISE EXCEPTION '%', err; END IF;
  u := p_data->>'ubicacion';
  photo := NULLIF(btrim(COALESCE(p_data->>'foto_path','')),'');
  IF photo IS NOT NULL AND (left(photo, length('inspections/' || i.id::text || '/keys/')) <> 'inspections/' || i.id::text || '/keys/'
     OR NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'inspection-photos' AND name = photo)) THEN
    RAISE EXCEPTION 'foto_invalida';
  END IF;
  SELECT * INTO pr FROM public.profiles WHERE id = auth.uid();
  rol := CASE p_origin WHEN 'recepcion' THEN 'receptor' WHEN 'administrador' THEN 'administrador'
         ELSE CASE pr.role WHEN 'contractor' THEN 'contratista' WHEN 'inspector' THEN 'receptor' WHEN 'executive' THEN 'ejecutivo' WHEN 'admin' THEN 'administrador' ELSE pr.role END END;
  v_code := CASE WHEN u = 'candado' THEN left(btrim(p_data#>>'{candado,codigo}'), 100) END;
  v_place := CASE WHEN u = 'candado' THEN NULLIF(left(btrim(COALESCE(p_data#>>'{candado,lugar}','')), 300), '') END;
  v_hrole := CASE WHEN u = 'persona' THEN p_data#>>'{persona,rol}' END;
  v_hname := CASE WHEN u = 'persona' THEN left(btrim(p_data#>>'{persona,nombre}'), 200) END;
  v_return := CASE WHEN u = 'persona' THEN NULLIF(btrim(COALESCE(p_data#>>'{persona,devuelve_el}','')),'')::date END;
  v_detail := NULLIF(left(btrim(COALESCE(p_data->>'detalle','')), 1000), '');
  v_sets := CASE WHEN jsonb_typeof(p_data->'juegos') = 'number' THEN (p_data->>'juegos')::integer END;
  acc := CASE WHEN jsonb_typeof(p_data->'accesos') = 'array'
              THEN ARRAY(SELECT x FROM jsonb_array_elements_text(p_data->'accesos') WITH ORDINALITY t(x, o) GROUP BY x ORDER BY min(o))
              ELSE '{}'::text[] END;
  INSERT INTO public.inspection_key_movements(inspection_id, work_order_id, origin, location, lock_code, lock_place, holder_role, holder_name, return_date, detail, accesses, key_sets, photo_path, created_by, created_by_email, created_by_name, created_by_role, client_id)
  VALUES (i.id, p_work_order_id, p_origin, u, v_code, v_place, v_hrole, v_hname, v_return, v_detail, acc, v_sets, photo, pr.id, pr.email, pr.full_name, CASE WHEN pr.id IS NULL THEN NULL ELSE rol END, p_client_id)
  RETURNING id INTO rid;
  data := jsonb_strip_nulls(jsonb_build_object(
    'ubicacion', u,
    'candado', CASE WHEN u = 'candado' THEN jsonb_strip_nulls(jsonb_build_object('codigo', v_code, 'lugar', v_place)) END,
    'persona', CASE WHEN u = 'persona' THEN jsonb_strip_nulls(jsonb_build_object('rol', v_hrole, 'nombre', v_hname, 'devuelve_el', to_char(v_return, 'YYYY-MM-DD'))) END,
    'detalle', v_detail,
    'accesos', CASE WHEN cardinality(acc) > 0 THEN to_jsonb(acc) END,
    'juegos', v_sets,
    'origen', p_origin,
    'cargado_por', CASE WHEN pr.id IS NOT NULL THEN jsonb_strip_nulls(jsonb_build_object('email', pr.email, 'nombre', pr.full_name, 'rol', rol)) END));
  PERFORM public.rm_enqueue(i.id, 'inspection.keys_updated', data,
    CASE WHEN photo IS NOT NULL THEN jsonb_build_array(jsonb_build_object('bucket', 'inspection-photos', 'path', photo)) ELSE '[]'::jsonb END);
  INSERT INTO public.inspection_audit_log(inspection_id, action, performed_by, note)
  VALUES (i.id, 'key_movement_recorded', auth.uid(), 'origen=' || p_origin || ' ubicacion=' || u);
  RETURN rid;
END $$;
REVOKE ALL ON FUNCTION public.key_movement_insert(uuid, text, jsonb, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.key_movement_insert(uuid, text, jsonb, uuid, uuid) TO service_role;

CREATE FUNCTION public.record_key_movement(p_inspection_id uuid, p_origin text, p_data jsonb, p_client_id uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i public.inspections;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_active AND approval_status = 'approved') THEN RAISE EXCEPTION 'not_authorized'; END IF;
  SELECT * INTO i FROM public.inspections WHERE id = p_inspection_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF p_origin = 'recepcion' THEN
    IF i.inspector_id IS DISTINCT FROM auth.uid() OR i.inspection_type IS DISTINCT FROM 'captacion' OR i.status = 'archived' THEN RAISE EXCEPTION 'not_authorized'; END IF;
  ELSIF p_origin = 'administrador' THEN
    IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not_authorized'; END IF;
  ELSE
    RAISE EXCEPTION 'invalid_origin';
  END IF;
  RETURN public.key_movement_insert(p_inspection_id, p_origin, p_data, NULL, p_client_id);
END $$;
REVOKE ALL ON FUNCTION public.record_key_movement(uuid, text, jsonb, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_key_movement(uuid, text, jsonb, uuid) TO authenticated, service_role;

ALTER TABLE public.inspection_work_orders DROP CONSTRAINT inspection_work_orders_keys_status_check;
ALTER TABLE public.inspection_work_orders ADD CONSTRAINT inspection_work_orders_keys_status_check
  CHECK (keys_status IS NULL OR keys_status IN ('homie','administracion','responsable_autorizado','propietario','proveedor','candado','conserjeria','oficina_homie','persona','otro'));

CREATE FUNCTION public.submit_work_order_with_keys(p_work_order_id uuid, p_signer_name text, p_signature_data text, p_keys jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_wo record; v_pending int;
BEGIN
  SELECT * INTO v_wo FROM public.inspection_work_orders WHERE id = p_work_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'work_order_not_found'; END IF;
  IF v_wo.contractor_id IS DISTINCT FROM public.current_contractor_id()
     AND NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'executive')) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  IF v_wo.status NOT IN ('in_progress','rejected') THEN RAISE EXCEPTION 'invalid_status'; END IF;
  IF p_keys IS NULL THEN RAISE EXCEPTION 'keys_status_required'; END IF;
  SELECT count(*) INTO v_pending FROM public.inspection_work_order_items
  WHERE work_order_id = p_work_order_id AND NOT is_archived AND status NOT IN ('done','not_done');
  IF v_pending > 0 THEN RAISE EXCEPTION 'items_pending:%', v_pending; END IF;

  UPDATE public.inspection_work_orders
     SET status = 'in_review', submitted_at = now(),
         contractor_signature_name = COALESCE(p_signer_name, contractor_signature_name),
         contractor_signature_data = COALESCE(p_signature_data, contractor_signature_data),
         contractor_signed_at = now(),
         keys_status = p_keys->>'ubicacion', keys_lock_number = NULL, keys_lock_code = NULL
   WHERE id = p_work_order_id;
  PERFORM public.key_movement_insert(v_wo.inspection_id, 'orden_trabajo', p_keys, p_work_order_id, NULL);
  PERFORM public.recompute_inspection_work_status(v_wo.inspection_id);
  INSERT INTO public.inspection_audit_log (inspection_id, action, performed_by, note)
  VALUES (v_wo.inspection_id, 'work_order_submitted', auth.uid(), 'llaves=' || (p_keys->>'ubicacion'));
  RETURN jsonb_build_object('status','in_review');
END $$;
REVOKE ALL ON FUNCTION public.submit_work_order_with_keys(uuid, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_work_order_with_keys(uuid, text, text, jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.rm_work_order_changed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c text;
BEGIN
  IF TG_OP = 'UPDATE' AND (NEW.status, NEW.contractor_id) IS NOT DISTINCT FROM (OLD.status, OLD.contractor_id) THEN RETURN NEW; END IF;
  SELECT name INTO c FROM public.contractors WHERE id = NEW.contractor_id;
  PERFORM public.rm_enqueue(NEW.inspection_id, 'inspection.work_order_updated', jsonb_strip_nulls(jsonb_build_object('estado', CASE WHEN NEW.status = 'approved' THEN 'terminada' ELSE NEW.status END, 'contratista', c)));
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.rm_inspection_changed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ DECLARE a public.profiles; e public.profiles; ov jsonb; BEGIN
 ov:=COALESCE(NEW.property_snapshot_json,'{}')||COALESCE(NEW.property_overrides_json,'{}');
 IF (NEW.inspector_id,NEW.executive_id) IS DISTINCT FROM (OLD.inspector_id,OLD.executive_id) AND NEW.inspector_id IS NOT NULL AND NEW.executive_id IS NOT NULL THEN SELECT * INTO a FROM public.profiles WHERE id=NEW.inspector_id; SELECT * INTO e FROM public.profiles WHERE id=NEW.executive_id; PERFORM public.rm_enqueue(NEW.id,'inspection.created',jsonb_build_object('inspector_email',a.email,'inspector_name',a.full_name,'executive_email',e.email,'executive_name',e.full_name)); END IF;
 IF NEW.owner_feedback_status IS DISTINCT FROM OLD.owner_feedback_status THEN PERFORM public.rm_enqueue(NEW.id,'inspection.owner_feedback',jsonb_build_object('owner_feedback_status',NEW.owner_feedback_status)); END IF;
 IF NEW.status IS DISTINCT FROM OLD.status THEN
 IF NEW.status='sent' AND NEW.rm_rescheduled_to IS NULL THEN PERFORM public.rm_enqueue(NEW.id,'inspection.finalized',jsonb_build_object('quien_repara',NEW.quien_repara));
 ELSIF NEW.status='submitted' THEN PERFORM public.rm_enqueue(NEW.id,'inspection.submitted',jsonb_build_object('fecha_de_recepcion',COALESCE(ov->>'fecha_de_recepcion',ov->>'fecha_recepcion',to_char(COALESCE(NEW.inspection_completed_at,NEW.completed_at,now()) AT TIME ZONE 'America/Santiago','YYYY-MM-DD'))));
 ELSIF NEW.status NOT IN ('published','assigned','sent') THEN PERFORM public.rm_enqueue(NEW.id,'inspection.status_changed'); END IF;
 ELSIF NEW.quien_repara IS DISTINCT FROM OLD.quien_repara THEN PERFORM public.rm_enqueue(NEW.id,'inspection.status_changed'); END IF; RETURN NEW; END $$;

CREATE OR REPLACE FUNCTION public.aq_order_action(p_order_id uuid, p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE w public.additional_quotation_work_orders%ROWTYPE; q public.inspection_additional_quotations%ROWTYPE; item public.additional_quotation_work_items%ROWTYPE; path text; staff boolean;
BEGIN SELECT * INTO w FROM public.additional_quotation_work_orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND OR NOT public.aq_can_work(w.id) THEN RAISE EXCEPTION 'not_authorized'; END IF;
 SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=w.quotation_id; staff:=public.aq_can_manage(q.inspection_id);
 IF p_action='accept' AND w.status='open' THEN UPDATE public.additional_quotation_work_orders SET status='in_progress',accepted_by=auth.uid() WHERE id=w.id;
 ELSIF p_action='item' THEN
 IF w.status NOT IN ('in_progress','rejected') THEN RAISE EXCEPTION 'invalid_status'; END IF;
 SELECT * INTO item FROM public.additional_quotation_work_items WHERE id=(p_data->>'item_id')::uuid AND order_id=w.id FOR UPDATE;
 IF NOT FOUND OR item.is_archived THEN RAISE EXCEPTION 'invalid_item'; END IF;
 IF EXISTS(SELECT 1 FROM public.additional_quotation_revisions r WHERE r.order_id=w.id AND r.status='sent' AND r.proposed_snapshot->>'id'=item.line_id::text) THEN RAISE EXCEPTION 'revision_pending'; END IF; IF item.status='done' THEN RAISE EXCEPTION 'completed_work_immutable'; END IF;
 IF coalesce(p_data->>'status','') NOT IN ('pending','done','not_done') OR (p_data->>'status'='not_done' AND length(trim(coalesce(p_data->>'comment','')))=0) OR coalesce((p_data->>'actual_cost')::numeric,0)<0 OR jsonb_typeof(coalesce(p_data->'evidence','[]')) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'invalid_item'; END IF;
 FOR path IN SELECT jsonb_array_elements_text(coalesce(p_data->'evidence','[]')) LOOP
 IF path NOT LIKE w.id::text||'/'||item.id::text||'/%' OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='additional-work-evidence' AND name=path) THEN RAISE EXCEPTION 'invalid_evidence'; END IF; END LOOP;
 IF p_data->>'status'='done' AND jsonb_array_length(coalesce(p_data->'evidence','[]'))=0 THEN RAISE EXCEPTION 'evidence_required'; END IF;
 UPDATE public.additional_quotation_work_items SET status=p_data->>'status',comment=left(p_data->>'comment',2000),actual_cost=(p_data->>'actual_cost')::numeric,evidence=coalesce(p_data->'evidence','[]'),updated_by=auth.uid(),updated_at=now() WHERE id=item.id;
 ELSIF p_action='submit' THEN
 IF EXISTS(SELECT 1 FROM public.additional_quotation_revisions WHERE order_id=w.id AND status='sent') THEN RAISE EXCEPTION 'revision_pending'; END IF; IF w.status NOT IN ('in_progress','rejected') OR EXISTS(SELECT 1 FROM public.additional_quotation_work_items WHERE order_id=w.id AND NOT is_archived AND status='pending') THEN RAISE EXCEPTION 'items_pending'; END IF;
 IF jsonb_typeof(p_data->'llaves')='object' THEN
  PERFORM public.key_movement_insert(q.inspection_id,'orden_trabajo',p_data->'llaves',NULL,NULL);
  UPDATE public.additional_quotation_work_orders SET status='in_review',keys_status=p_data#>>'{llaves,ubicacion}',keys_note=NULL WHERE id=w.id;
 ELSE
  IF coalesce(p_data->>'keys_status','') NOT IN ('homie','administracion','responsable_autorizado','propietario','proveedor','candado') OR (p_data->>'keys_status'='candado' AND length(trim(coalesce(p_data->>'keys_note','')))=0) THEN RAISE EXCEPTION 'keys_required'; END IF;
  UPDATE public.additional_quotation_work_orders SET status='in_review',keys_status=p_data->>'keys_status',keys_note=left(p_data->>'keys_note',2000) WHERE id=w.id;
 END IF;
 ELSIF p_action IN ('approve','reject') THEN
 IF NOT staff OR w.status<>'in_review' OR (p_action='reject' AND length(trim(coalesce(p_data->>'note','')))=0) THEN RAISE EXCEPTION 'invalid_review'; END IF;
 UPDATE public.additional_quotation_work_orders SET status=CASE WHEN p_action='approve' THEN 'approved' ELSE 'rejected' END,review_note=left(p_data->>'note',2000),reviewed_by=auth.uid(),reviewed_at=now() WHERE id=w.id;
 ELSE RAISE EXCEPTION 'invalid_action'; END IF;
 INSERT INTO public.inspection_audit_log(inspection_id,action,performed_by,note) VALUES(q.inspection_id,'additional_work_order_'||p_action,auth.uid(),w.id::text||' '||coalesce(p_data->>'note',''));
END $function$;

CREATE OR REPLACE FUNCTION public.rm_test_advance(p_id uuid, p_step text, p_date date DEFAULT NULL::date, p_inspector uuid DEFAULT NULL::uuid, p_executive uuid DEFAULT NULL::uuid, p_contractor uuid DEFAULT NULL::uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE i public.inspections; wo uuid; nid uuid; tok text; sec uuid;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'admin_required'; END IF;
 SELECT * INTO i FROM public.inspections WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR NOT i.is_test THEN RAISE EXCEPTION 'test_inspection_required'; END IF;
 CASE p_step
 WHEN 'assign' THEN
  IF p_inspector IS NULL OR p_executive IS NULL THEN RAISE EXCEPTION 'inspector_and_executive_required'; END IF;
  UPDATE public.inspections SET inspector_id=p_inspector, executive_id=p_executive, status=CASE WHEN status='pending_assignment' THEN 'assigned' ELSE status END WHERE id=p_id;
  UPDATE public.inspections SET status='in_progress', started_at=COALESCE(started_at,now()) WHERE id=p_id AND status='assigned';
 WHEN 'visit' THEN
  IF p_date IS NULL THEN RAISE EXCEPTION 'date_required'; END IF;
  UPDATE public.inspections SET scheduled_at=p_date::timestamp AT TIME ZONE 'America/Santiago', rm_availability_choice='inmediata', rm_visit_date=p_date, rm_available_from=COALESCE(rm_available_from,p_date) WHERE id=p_id;
 WHEN 'reschedule' THEN
  nid:=public.rm_reschedule_inspection(p_id,p_date,'Prueba de integración');
  UPDATE public.inspections SET is_test=true WHERE id=nid;
  RETURN jsonb_build_object('new_inspection_id',nid);
 WHEN 'keys_schedule' THEN
  IF p_date IS NULL THEN RAISE EXCEPTION 'date_required'; END IF;
  UPDATE public.inspections SET property_overrides_json=COALESCE(property_overrides_json,'{}')||jsonb_build_object('fecha_recoleccion_llaves',p_date) WHERE id=p_id;
 WHEN 'keys_status' THEN
  PERFORM public.key_movement_insert(p_id,'administrador',jsonb_build_object('ubicacion',CASE WHEN (SELECT location FROM public.inspection_key_movements WHERE inspection_id=p_id ORDER BY created_at DESC LIMIT 1)='conserjeria' THEN 'oficina_homie' ELSE 'conserjeria' END,'detalle','Prueba de integración'),NULL,NULL);
 WHEN 'commercial' THEN
  UPDATE public.inspection_sections SET status='completed' WHERE inspection_id=p_id AND section_key='marketing_photos';
 WHEN 'submit' THEN
  UPDATE public.inspections SET status='submitted', inspection_completed_at=now(), completed_at=now() WHERE id=p_id;
 WHEN 'publish' THEN
  tok:=replace(gen_random_uuid()::text,'-','');
  UPDATE public.inspection_report_versions SET is_latest=false WHERE inspection_id=p_id;
  INSERT INTO public.inspection_report_versions(inspection_id,version_number,status,normalized_payload,public_token,is_latest,audience,published_by)
  VALUES(p_id,COALESCE((SELECT max(version_number) FROM public.inspection_report_versions WHERE inspection_id=p_id),0)+1,'published',jsonb_build_object('test',true),tok,true,'owner',auth.uid());
  UPDATE public.inspections SET status='published', published_at=now(), quien_repara='homie' WHERE id=p_id;
 WHEN 'owner_feedback' THEN
  UPDATE public.inspections SET owner_feedback_status='accepted', owner_feedback_last_submitted_at=now() WHERE id=p_id;
 WHEN 'work_order' THEN
  SELECT id INTO wo FROM public.inspection_work_orders WHERE inspection_id=p_id ORDER BY created_at LIMIT 1;
  IF wo IS NULL THEN
   IF p_contractor IS NULL THEN RAISE EXCEPTION 'contractor_required'; END IF;
   INSERT INTO public.inspection_work_orders(inspection_id,contractor_id,assigned_by) VALUES(p_id,p_contractor,auth.uid()) RETURNING id INTO wo;
   UPDATE public.inspections SET contractor_id=p_contractor, work_status='in_progress' WHERE id=p_id;
  ELSE
   UPDATE public.inspection_work_orders SET status='approved', reviewed_at=now(), reviewed_by=auth.uid() WHERE id=wo;
  END IF;
 WHEN 'finalize' THEN
  RETURN public.finalize_inspection(p_id,'Cierre de prueba de integración',true);
 ELSE RAISE EXCEPTION 'unknown_step';
 END CASE;
 RETURN jsonb_build_object('ok',true);
END $function$;