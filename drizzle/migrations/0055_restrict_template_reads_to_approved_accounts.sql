ALTER POLICY "Authenticated users can read templates"
ON public.inspection_templates TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.id = (SELECT auth.uid())
    AND p.is_active = true
    AND p.approval_status = 'approved'
));

ALTER POLICY "Authenticated users can read template sections"
ON public.inspection_template_sections TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.id = (SELECT auth.uid())
    AND p.is_active = true
    AND p.approval_status = 'approved'
));

ALTER POLICY "Authenticated users can read template fields"
ON public.inspection_template_fields TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.id = (SELECT auth.uid())
    AND p.is_active = true
    AND p.approval_status = 'approved'
));