ALTER TABLE public.inspection_photos
  DROP CONSTRAINT IF EXISTS inspection_photos_photo_stage_check;

ALTER TABLE public.inspection_photos
  ADD CONSTRAINT inspection_photos_photo_stage_check
  CHECK (
    photo_stage IS NULL
    OR photo_stage = ANY (ARRAY['before'::text, 'after'::text, 'warranty'::text, 'marketing'::text, 'marketing_work'::text])
  );

DROP POLICY IF EXISTS "contractor reads own work order final checks" ON public.work_order_final_checks;
CREATE POLICY "contractor reads own work order final checks"
  ON public.work_order_final_checks
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.inspection_work_orders w
      WHERE w.id = work_order_final_checks.work_order_id
        AND w.contractor_id = (SELECT public.current_contractor_id())
    )
    AND public.contractor_can_read_work_evidence(work_order_final_checks.inspection_id)
  );

DROP POLICY IF EXISTS "inspection_photos_final_inspector_work_select" ON storage.objects;
CREATE POLICY "inspection_photos_final_inspector_work_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'inspection-photos'
    AND EXISTS (
      SELECT 1
      FROM public.inspection_work_orders w
      WHERE w.final_inspector_id = (SELECT auth.uid())
        AND objects.name LIKE ('inspections/' || w.inspection_id::text || '/obra-%')
    )
  );

CREATE OR REPLACE FUNCTION public.my_final_check_assignments()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'work_order_id', w.id,
    'status', w.status,
    'inspection_id', i.id,
    'property_name', i.property_name,
    'address', i.address,
    'market', i.market,
    'items', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', it.id,
        'title', r.title_snapshot,
        'vacancy_type', it.vacancy_type,
        'last', (
          SELECT jsonb_build_object('result', c.result, 'comment', c.comment, 'created_at', c.created_at)
          FROM public.work_order_final_checks c
          WHERE c.work_order_item_id = it.id
          ORDER BY c.created_at DESC
          LIMIT 1
        ),
        'warranty_photos', (
          SELECT coalesce(jsonb_agg(jsonb_build_object(
            'id', p.id,
            'storage_path', p.storage_path,
            'created_at', p.created_at
          ) ORDER BY p.created_at ASC), '[]'::jsonb)
          FROM public.inspection_photos p
          WHERE p.work_order_item_id = it.id
            AND p.photo_stage = 'warranty'
        )
      ) ORDER BY r.sort_order), '[]'::jsonb)
      FROM public.inspection_work_order_items it
      JOIN public.inspection_repair_items r ON r.id = it.repair_item_id
      WHERE it.work_order_id = w.id
        AND NOT it.is_archived
    )
  ) ORDER BY w.assigned_at DESC), '[]'::jsonb)
  FROM public.inspection_work_orders w
  JOIN public.inspections i ON i.id = w.inspection_id
  WHERE w.final_inspector_id = (SELECT auth.uid())
    AND w.status IN ('in_review', 'approved', 'rejected', 'in_progress', 'open');
$$;

CREATE OR REPLACE FUNCTION public.contractor_published_findings_report(p_work_order_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wo record;
  v_insp record;
  v_ver record;
  v_payload jsonb;
  v_sections jsonb;
BEGIN
  SELECT * INTO v_wo
  FROM public.inspection_work_orders
  WHERE id = p_work_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'work_order_not_found';
  END IF;

  SELECT id, property_id, property_name, address, inspection_type, market
    INTO v_insp
  FROM public.inspections
  WHERE id = v_wo.inspection_id;

  IF NOT (
    (v_wo.contractor_id = public.current_contractor_id() AND public.contractor_can_read_work_evidence(v_wo.inspection_id))
    OR (
      (public.has_role((SELECT auth.uid()), 'admin') OR public.has_role((SELECT auth.uid()), 'executive'))
      AND public.user_has_market((SELECT auth.uid()), v_insp.market)
    )
  ) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;

  SELECT irv.id, irv.version_number, irv.created_at, irv.normalized_payload
    INTO v_ver
  FROM public.inspection_report_versions irv
  WHERE irv.inspection_id = v_wo.inspection_id
    AND irv.status = 'published'
    AND irv.audience = 'owner'
    AND irv.is_latest = true
  ORDER BY irv.version_number DESC NULLS LAST, irv.created_at DESC
  LIMIT 1;

  IF NOT FOUND OR v_ver.normalized_payload IS NULL THEN
    RETURN NULL;
  END IF;

  v_payload := v_ver.normalized_payload;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', coalesce(s.elem->>'id', s.ord::text),
    'title', coalesce(s.elem->>'title', 'Sección'),
    'type', s.elem->>'type',
    'final_observation', s.elem->>'final_observation',
    'photos', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', p.elem->>'id',
        'storage_path', ip.storage_path,
        'caption', p.elem->>'caption'
      ) ORDER BY p.ord)
      FROM jsonb_array_elements(coalesce(s.elem->'photos', '[]'::jsonb)) WITH ORDINALITY AS p(elem, ord)
      JOIN public.inspection_photos ip
        ON ip.id::text = p.elem->>'id'
       AND ip.inspection_id = v_wo.inspection_id
    ), '[]'::jsonb),
    'repairs', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', coalesce(r.elem->>'id', r.ord::text),
        'name', coalesce(r.elem->>'name', 'Trabajo'),
        'description', r.elem->>'description',
        'category', r.elem->>'category',
        'quantity', r.elem->'quantity',
        'unit', r.elem->>'unit'
      ) ORDER BY r.ord)
      FROM jsonb_array_elements(coalesce(s.elem->'repairs', '[]'::jsonb)) WITH ORDINALITY AS r(elem, ord)
    ), '[]'::jsonb)
  ) ORDER BY s.ord), '[]'::jsonb)
    INTO v_sections
  FROM jsonb_array_elements(coalesce(v_payload->'sections', '[]'::jsonb)) WITH ORDINALITY AS s(elem, ord);

  RETURN jsonb_build_object(
    'version_id', v_ver.id,
    'version_number', coalesce(v_ver.version_number, NULLIF(v_payload->>'version_number', '')::int),
    'published_at', coalesce(v_payload->>'published_at', v_ver.created_at::text),
    'property', jsonb_build_object(
      'property_id', v_insp.property_id,
      'property_name', v_insp.property_name,
      'address', v_insp.address,
      'property_type', v_payload->'property'->>'property_type',
      'inspection_type', v_insp.inspection_type,
      'market', v_insp.market
    ),
    'sections', v_sections
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.contractor_published_findings_report(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contractor_published_findings_report(uuid) TO authenticated, service_role;