CREATE OR REPLACE FUNCTION public.is_visible_checkout_for_comercial(_inspection_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.inspections i
    WHERE i.id = _inspection_id
      AND i.inspection_type IN ('check_out','captacion','check_in')
      AND i.status IN ('submitted','in_review','approved','published','accepted','sent')
  );
$$;
DROP POLICY IF EXISTS "Comercial can view submitted inspections" ON public.inspections;
CREATE POLICY "Comercial can view submitted inspections" ON public.inspections
FOR SELECT TO authenticated
USING ((SELECT public.is_comercial()) AND inspection_type IN ('check_out','captacion','check_in')
  AND status IN ('submitted','in_review','approved','published','accepted','sent'));