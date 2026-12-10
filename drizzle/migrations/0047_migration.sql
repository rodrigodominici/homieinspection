CREATE OR REPLACE FUNCTION public.rm_final_photos_changed()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE iid uuid; objects jsonb;
BEGIN
 IF current_setting('rm.batch_final_photos', true) = 'on' THEN RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END; END IF;
 iid:=CASE WHEN TG_OP='DELETE' THEN OLD.inspection_id ELSE NEW.inspection_id END;
 IF TG_OP='DELETE' THEN IF OLD.photo_stage IS DISTINCT FROM 'after' THEN RETURN OLD; END IF;
 ELSE IF NEW.photo_stage IS DISTINCT FROM 'after' THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND (NEW.storage_path,NEW.photo_stage) IS NOT DISTINCT FROM (OLD.storage_path,OLD.photo_stage) THEN RETURN NEW; END IF; END IF;
 SELECT COALESCE(jsonb_agg(jsonb_build_object('bucket',p.storage_bucket,'path',p.storage_path) ORDER BY p.sort_order,p.created_at),'[]') INTO objects FROM public.inspection_photos p WHERE p.inspection_id=iid AND p.photo_stage='after';
 PERFORM public.rm_enqueue(iid,'inspection.final_photos_ready',jsonb_build_object('fotos','[]'::jsonb),objects);
 RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END $function$;

-- Test-only: replace the whole final gallery and emit exactly one final_photos_ready event.
CREATE OR REPLACE FUNCTION public.rm_test_replace_final_photos(p_inspection_id uuid, p_paths text[])
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_test boolean; v_sec uuid; v_item uuid; objects jsonb; n int := 0; p text;
BEGIN
 IF auth.uid() IS NOT NULL AND public.get_user_role(auth.uid()) <> 'admin' THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT is_test INTO v_test FROM public.inspections WHERE id = p_inspection_id;
 IF v_test IS DISTINCT FROM true THEN RAISE EXCEPTION 'only_test_inspections'; END IF;
 IF coalesce(array_length(p_paths,1),0) = 0 THEN RAISE EXCEPTION 'no_photos'; END IF;
 SELECT id INTO v_sec FROM public.inspection_sections WHERE inspection_id = p_inspection_id ORDER BY sort_order LIMIT 1;
 SELECT i.id INTO v_item FROM public.inspection_work_order_items i JOIN public.inspection_work_orders w ON w.id = i.work_order_id WHERE w.inspection_id = p_inspection_id LIMIT 1;
 PERFORM set_config('rm.batch_final_photos', 'on', true);
 DELETE FROM public.inspection_photos WHERE inspection_id = p_inspection_id AND photo_stage = 'after';
 FOREACH p IN ARRAY p_paths LOOP
  n := n + 1;
  INSERT INTO public.inspection_photos (inspection_id, inspection_section_id, field_key, group_key, storage_bucket, storage_path, uploaded_by, sort_order, photo_stage, work_order_item_id, visible_to_owner)
  VALUES (p_inspection_id, v_sec, 'after_photo', 'photo', 'inspection-photos', p, auth.uid(), n, 'after', v_item, false);
 END LOOP;
 PERFORM set_config('rm.batch_final_photos', 'off', true);
 SELECT COALESCE(jsonb_agg(jsonb_build_object('bucket',storage_bucket,'path',storage_path) ORDER BY sort_order,created_at,id),'[]') INTO objects FROM public.inspection_photos WHERE inspection_id = p_inspection_id AND photo_stage = 'after';
 PERFORM public.rm_enqueue(p_inspection_id,'inspection.final_photos_ready',jsonb_build_object('fotos','[]'::jsonb),objects);
 RETURN jsonb_build_object('photos', n);
END $function$;
REVOKE ALL ON FUNCTION public.rm_test_replace_final_photos(uuid, text[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.rm_test_replace_final_photos(uuid, text[]) TO authenticated, service_role;