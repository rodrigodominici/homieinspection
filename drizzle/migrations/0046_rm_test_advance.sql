CREATE OR REPLACE FUNCTION public.rm_test_advance(p_id uuid, p_step text, p_date date DEFAULT NULL, p_inspector uuid DEFAULT NULL, p_executive uuid DEFAULT NULL, p_contractor uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
  UPDATE public.inspections SET property_overrides_json=COALESCE(property_overrides_json,'{}')||jsonb_build_object('keys_status',CASE WHEN COALESCE(property_overrides_json->>'keys_status','')='administracion' THEN 'propietario' ELSE 'administracion' END,'keys_detail','Prueba de integración') WHERE id=p_id;
 WHEN 'availability' THEN
  PERFORM public.rm_move_availability(p_id,p_date,'Prueba de integración');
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
END $$;
REVOKE EXECUTE ON FUNCTION public.rm_test_advance(uuid,text,date,uuid,uuid,uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.rm_test_advance(uuid,text,date,uuid,uuid,uuid) TO authenticated, service_role;