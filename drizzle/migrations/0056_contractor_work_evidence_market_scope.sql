CREATE FUNCTION public.contractor_can_read_work_evidence(p_inspection_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.inspection_work_orders w
    JOIN public.inspections i ON i.id = w.inspection_id
    JOIN public.profiles p ON p.id = (SELECT auth.uid())
    WHERE w.inspection_id = p_inspection_id
      AND w.contractor_id = p.contractor_id
      AND p.role = 'contractor' AND p.is_active = true
      AND p.approval_status = 'approved'
      AND public.user_has_market(p.id, i.market)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.contractor_can_read_work_evidence(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contractor_can_read_work_evidence(uuid) TO authenticated, service_role;

ALTER POLICY market_scope_repair_items ON public.inspection_repair_items
USING ((EXISTS (SELECT 1 FROM public.inspections i WHERE i.id = inspection_repair_items.inspection_id AND public.user_has_market((SELECT auth.uid()),i.market))) OR public.contractor_can_read_work_evidence(inspection_id));
ALTER POLICY market_scope_sections ON public.inspection_sections
USING ((EXISTS (SELECT 1 FROM public.inspections i WHERE i.id = inspection_sections.inspection_id AND public.user_has_market((SELECT auth.uid()),i.market))) OR public.contractor_can_read_work_evidence(inspection_id));
ALTER POLICY market_scope_field_values ON public.inspection_field_values
USING ((EXISTS (SELECT 1 FROM public.inspections i WHERE i.id = inspection_field_values.inspection_id AND public.user_has_market((SELECT auth.uid()),i.market))) OR public.contractor_can_read_work_evidence(inspection_id));
ALTER POLICY market_scope_photos ON public.inspection_photos
USING ((EXISTS (SELECT 1 FROM public.inspections i WHERE i.id = inspection_photos.inspection_id AND public.user_has_market((SELECT auth.uid()),i.market))) OR (photo_stage = 'marketing' AND public.advisor_can_read_marketing_photo(inspection_id)) OR public.contractor_can_read_work_evidence(inspection_id));