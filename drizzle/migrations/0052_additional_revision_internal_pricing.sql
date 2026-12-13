CREATE TABLE public.additional_work_effective_snapshots (
 order_id uuid PRIMARY KEY REFERENCES public.additional_quotation_work_orders(id) ON DELETE CASCADE, snapshot jsonb NOT NULL
);
GRANT SELECT ON public.additional_work_effective_snapshots TO authenticated; GRANT ALL ON public.additional_work_effective_snapshots TO service_role;
ALTER TABLE public.additional_work_effective_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY aq_effective_staff ON public.additional_work_effective_snapshots FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.additional_quotation_work_orders w JOIN public.inspection_additional_quotations q ON q.id=w.quotation_id WHERE w.id=order_id AND public.aq_can_manage(q.inspection_id)));
INSERT INTO public.additional_work_effective_snapshots(order_id,snapshot) SELECT id,effective_snapshot FROM public.additional_quotation_work_orders WHERE effective_snapshot IS NOT NULL;
UPDATE public.additional_quotation_work_orders SET effective_snapshot=NULL WHERE effective_snapshot IS NOT NULL;
COMMENT ON COLUMN public.additional_quotation_work_orders.effective_snapshot IS 'DEPRECATED: internal pricing lives in additional_work_effective_snapshots and must never be exposed to contractors.';
DO $$ DECLARE def text; fn text; BEGIN
 FOREACH fn IN ARRAY ARRAY['public.aq_revise(uuid,uuid,jsonb,text)','public.aq_revision_decide(text,text,text,jsonb)','public.aq_document(uuid,text)'] LOOP
 SELECT pg_get_functiondef(fn::regprocedure) INTO def;
 def:=replace(def,'w.effective_snapshot','(SELECT snapshot FROM public.additional_work_effective_snapshots WHERE order_id=w.id)');
 IF fn LIKE '%aq_revision_decide%' THEN
 def:=replace(def,'UPDATE public.additional_quotation_work_orders SET effective_snapshot=payload||','INSERT INTO public.additional_work_effective_snapshots(order_id,snapshot) VALUES(w.id,payload||');
 def:=replace(def,'''total'',subtotal-d+tax)) WHERE id=w.id;','''total'',subtotal-d+tax))) ON CONFLICT(order_id) DO UPDATE SET snapshot=excluded.snapshot;');
 END IF; EXECUTE def;
 END LOOP;
 SELECT pg_get_functiondef('public.aq_reassign(uuid,uuid[],uuid,jsonb,text)'::regprocedure) INTO def;
 def:=replace(def,',assigned_by,effective_snapshot)',',assigned_by)');
 def:=replace(def,',auth.uid(),w.effective_snapshot)',',auth.uid())');
 def:=replace(def,'UPDATE public.additional_quotation_work_items SET is_archived=true','INSERT INTO public.additional_work_effective_snapshots(order_id,snapshot) SELECT nid,snapshot FROM public.additional_work_effective_snapshots WHERE order_id=w.id; UPDATE public.additional_quotation_work_items SET is_archived=true'); EXECUTE def;
END $$;
