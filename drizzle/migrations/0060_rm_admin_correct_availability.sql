CREATE OR REPLACE FUNCTION public.rm_move_availability(p_id uuid, p_date date, p_reason text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i public.inspections;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND is_active AND approval_status='approved') OR NOT public.has_role(auth.uid(),'admin') THEN
  RAISE EXCEPTION 'admin_required';
 END IF;
 PERFORM public.rm_require_actor(p_id,'admin');
 SELECT * INTO i FROM public.inspections WHERE id=p_id FOR UPDATE;
 IF i.rm_available_from IS NULL OR i.rm_rescheduled_to IS NOT NULL THEN RAISE EXCEPTION 'current_availability_required'; END IF;
 IF p_date IS NULL OR p_date<(now() AT TIME ZONE 'America/Santiago')::date OR NULLIF(trim(p_reason),'') IS NULL OR length(p_reason)>2000 THEN RAISE EXCEPTION 'date_and_reason_required'; END IF;
 IF i.rm_available_from IS NOT DISTINCT FROM p_date THEN RETURN; END IF;
 UPDATE public.inspections SET rm_available_from=p_date WHERE id=p_id;
 INSERT INTO public.rent_manager_availability_history(inspection_id,available_from,previous_date,reason,changed_by) VALUES(p_id,p_date,i.rm_available_from,trim(p_reason),auth.uid());
 PERFORM public.rm_enqueue(p_id,'inspection.availability_updated',jsonb_build_object('disponible_desde',p_date,'motivo',trim(p_reason)));
END $$;
REVOKE ALL ON FUNCTION public.rm_move_availability(uuid,date,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rm_move_availability(uuid,date,text) TO authenticated;