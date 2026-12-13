ALTER TABLE public.additional_quotation_work_items ADD COLUMN is_archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.additional_quotation_work_items DROP CONSTRAINT additional_quotation_work_items_quotation_id_line_id_key;
CREATE UNIQUE INDEX aqwi_active_line ON public.additional_quotation_work_items(quotation_id,line_id) WHERE NOT is_archived;
ALTER TABLE public.additional_quotation_work_orders ADD COLUMN effective_snapshot jsonb;
CREATE TABLE public.additional_quotation_revisions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES public.additional_quotation_work_orders(id) ON DELETE CASCADE,
 before_snapshot jsonb NOT NULL, proposed_snapshot jsonb NOT NULL, decisions jsonb, reason text NOT NULL, token text NOT NULL DEFAULT gen_random_uuid()::text UNIQUE,
 status text NOT NULL DEFAULT 'sent' CHECK(status IN ('sent','resolved')), created_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now(), submitter_name text, submitted_at timestamptz
);
GRANT SELECT ON public.additional_quotation_revisions TO authenticated; GRANT ALL ON public.additional_quotation_revisions TO service_role;
ALTER TABLE public.additional_quotation_revisions ENABLE ROW LEVEL SECURITY;
CREATE INDEX aqr_order ON public.additional_quotation_revisions(order_id); CREATE INDEX aqr_creator ON public.additional_quotation_revisions(created_by);
CREATE UNIQUE INDEX aqr_one_active ON public.additional_quotation_revisions(order_id) WHERE status='sent';
CREATE POLICY aqr_staff ON public.additional_quotation_revisions FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.additional_quotation_work_orders w JOIN public.inspection_additional_quotations q ON q.id=w.quotation_id WHERE w.id=order_id AND public.aq_can_manage(q.inspection_id)));
CREATE OR REPLACE FUNCTION public.aq_revise(p_order_id uuid,p_item_id uuid,p_values jsonb,p_reason text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE w public.additional_quotation_work_orders%ROWTYPE; wi public.additional_quotation_work_items%ROWTYPE; q public.inspection_additional_quotations%ROWTYPE; v public.additional_quotation_versions%ROWTYPE; old_line jsonb; new_line jsonb; rid uuid;
BEGIN SELECT * INTO w FROM public.additional_quotation_work_orders WHERE id=p_order_id FOR UPDATE; SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=w.quotation_id;
 IF NOT FOUND OR NOT public.aq_can_manage(q.inspection_id) THEN RAISE EXCEPTION 'not_authorized'; END IF;
 SELECT * INTO wi FROM public.additional_quotation_work_items WHERE id=p_item_id AND order_id=w.id AND NOT is_archived FOR UPDATE;
 IF NOT FOUND OR wi.status='done' OR w.status NOT IN ('open','in_progress','rejected') THEN RAISE EXCEPTION 'completed_work_immutable'; END IF;
 IF EXISTS(SELECT 1 FROM public.additional_quotation_revisions WHERE order_id=w.id AND status='sent') THEN RAISE EXCEPTION 'revision_pending'; END IF;
 SELECT * INTO v FROM public.additional_quotation_versions WHERE id=w.version_id;
 SELECT x INTO old_line FROM jsonb_array_elements(coalesce(w.effective_snapshot,v.snapshot)->'sections') s CROSS JOIN LATERAL jsonb_array_elements(s->'repairs') x WHERE x->>'id'=wi.line_id::text;
 new_line:=old_line||jsonb_build_object('name',trim(p_values->>'name'),'description',p_values->>'description','quantity',(p_values->>'quantity')::numeric,'unit_price',(p_values->>'unit_price')::numeric,'contractor_unit_price',(p_values->>'contractor_unit_price')::numeric);
 IF length(trim(coalesce(p_reason,'')))<3 OR length(trim(coalesce(new_line->>'name','')))=0 OR coalesce((new_line->>'quantity')::numeric,0)<=0 OR coalesce((new_line->>'unit_price')::numeric,-1)<0 OR coalesce((new_line->>'contractor_unit_price')::numeric,-1)<0 OR new_line=old_line THEN RAISE EXCEPTION 'invalid_revision'; END IF;
 INSERT INTO public.additional_quotation_revisions(order_id,before_snapshot,proposed_snapshot,reason,created_by) VALUES(w.id,old_line,new_line,left(p_reason,2000),auth.uid()) RETURNING id INTO rid;
 INSERT INTO public.inspection_audit_log(inspection_id,action,performed_by,note) VALUES(q.inspection_id,'additional_revision_sent',auth.uid(),rid::text||': '||left(p_reason,2000)); RETURN rid;
END $$;
CREATE OR REPLACE FUNCTION public.aq_revision_public(p_property_id text,p_token text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.additional_quotation_revisions%ROWTYPE; w public.additional_quotation_work_orders%ROWTYPE; q public.inspection_additional_quotations%ROWTYPE; v public.additional_quotation_versions%ROWTYPE; subtotal numeric; payload jsonb; tax numeric;
BEGIN SELECT rev.* INTO r FROM public.additional_quotation_revisions rev JOIN public.additional_quotation_work_orders wo ON wo.id=rev.order_id JOIN public.inspection_additional_quotations aq ON aq.id=wo.quotation_id JOIN public.inspections i ON i.id=aq.inspection_id WHERE rev.token=p_token AND i.property_id=p_property_id;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT * INTO w FROM public.additional_quotation_work_orders WHERE id=r.order_id; SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=w.quotation_id; SELECT * INTO v FROM public.additional_quotation_versions WHERE id=w.version_id;
 subtotal:=(r.proposed_snapshot->>'quantity')::numeric*(r.proposed_snapshot->>'unit_price')::numeric;
 tax:=CASE WHEN coalesce((v.snapshot->'tax_config'->>'enabled')::boolean,false) THEN round(subtotal*(v.snapshot->'tax_config'->>'percentage')::numeric/100) ELSE 0 END;
 payload:=jsonb_build_object('title','Revisión · '||q.title,'reason',r.reason||' · Anterior: '||(r.before_snapshot->>'quantity')||' × '||(r.before_snapshot->>'unit_price'),'number',q.number,'property',w.property_summary,'sections',jsonb_build_array(jsonb_build_object('title','Cambio propuesto','repairs',jsonb_build_array(r.proposed_snapshot-'contractor_unit_price'-'catalog_id'))),'tax_config',v.snapshot->'tax_config','quotation_totals',jsonb_build_object('subtotal',subtotal,'owner',subtotal,'tenant',0,'discount',0,'tax',tax,'total',subtotal+tax));
 RETURN jsonb_build_object('id',r.id,'version_number',1,'created_at',r.created_at,'audience','owner','snapshot',payload,'decisions',r.decisions,'submitter_name',r.submitter_name,'locked',r.status='resolved','status',r.status);
END $$;
CREATE OR REPLACE FUNCTION public.aq_revision_decide(p_property_id text,p_token text,p_name text,p_decisions jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.additional_quotation_revisions%ROWTYPE; w public.additional_quotation_work_orders%ROWTYPE; q public.inspection_additional_quotations%ROWTYPE; v public.additional_quotation_versions%ROWTYPE; sections jsonb; payload jsonb; subtotal numeric; owner_total numeric; tenant_total numeric; d numeric; tax numeric;
BEGIN SELECT rev.* INTO r FROM public.additional_quotation_revisions rev JOIN public.additional_quotation_work_orders wo ON wo.id=rev.order_id JOIN public.inspection_additional_quotations aq ON aq.id=wo.quotation_id JOIN public.inspections i ON i.id=aq.inspection_id WHERE rev.token=p_token AND i.property_id=p_property_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'invalid_token'; END IF;
 SELECT * INTO w FROM public.additional_quotation_work_orders WHERE id=r.order_id FOR UPDATE; SELECT * INTO r FROM public.additional_quotation_revisions WHERE id=r.id FOR UPDATE; SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=w.quotation_id;
 IF r.status='resolved' THEN IF r.decisions=p_decisions THEN RETURN r.decisions; ELSE RAISE EXCEPTION 'already_answered'; END IF; END IF;
 IF length(trim(coalesce(p_name,'')))<2 OR jsonb_typeof(p_decisions) IS DISTINCT FROM 'array' OR jsonb_array_length(p_decisions)<>1 OR p_decisions->0->>'repair_item_id' IS DISTINCT FROM r.proposed_snapshot->>'id' OR coalesce(p_decisions->0->>'decision','') NOT IN ('accepted','rejected','observed') OR length(coalesce(p_decisions->0->>'comment',''))>2000 THEN RAISE EXCEPTION 'invalid_decisions'; END IF;
 IF EXISTS(SELECT 1 FROM public.additional_quotation_work_items WHERE order_id=w.id AND line_id=(r.proposed_snapshot->>'id')::uuid AND (status='done' OR is_archived)) THEN RAISE EXCEPTION 'completed_work_immutable'; END IF;
 IF p_decisions->0->>'decision'='accepted' THEN
 SELECT * INTO v FROM public.additional_quotation_versions WHERE id=w.version_id; payload:=coalesce(w.effective_snapshot,v.snapshot);
 SELECT jsonb_agg(s||jsonb_build_object('repairs',(SELECT jsonb_agg(CASE WHEN x->>'id'=r.proposed_snapshot->>'id' THEN r.proposed_snapshot ELSE x END) FROM jsonb_array_elements(s->'repairs') x))) INTO sections FROM jsonb_array_elements(payload->'sections') s;
 SELECT coalesce(sum((x->>'quantity')::numeric*(x->>'unit_price')::numeric),0),coalesce(sum((x->>'quantity')::numeric*(x->>'unit_price')::numeric) FILTER(WHERE x->>'payer_role'='owner'),0),coalesce(sum((x->>'quantity')::numeric*(x->>'unit_price')::numeric) FILTER(WHERE x->>'payer_role'='tenant'),0) INTO subtotal,owner_total,tenant_total FROM jsonb_array_elements(sections) s CROSS JOIN LATERAL jsonb_array_elements(s->'repairs') x WHERE NOT coalesce((x->>'is_pending_quote')::boolean,false);
 d:=least(subtotal,CASE WHEN payload->'discount'->>'type'='percentage' THEN subtotal*(payload->'discount'->>'value')::numeric/100 ELSE coalesce((payload->'discount'->>'value')::numeric,0) END);
 tax:=CASE WHEN coalesce((payload->'tax_config'->>'enabled')::boolean,false) THEN round((subtotal-d)*(payload->'tax_config'->>'percentage')::numeric/100) ELSE 0 END;
 UPDATE public.additional_quotation_work_orders SET effective_snapshot=payload||jsonb_build_object('sections',sections,'quotation_totals',jsonb_build_object('subtotal',subtotal,'owner',owner_total,'tenant',tenant_total,'discount',d,'tax',tax,'total',subtotal-d+tax)) WHERE id=w.id;
 UPDATE public.additional_quotation_work_items SET snapshot=r.proposed_snapshot-'unit_price'-'payer_role',updated_at=now() WHERE order_id=w.id AND line_id=(r.proposed_snapshot->>'id')::uuid AND NOT is_archived;
 END IF;
 UPDATE public.additional_quotation_revisions SET status='resolved',decisions=p_decisions,submitter_name=left(trim(p_name),200),submitted_at=now() WHERE id=r.id;
 INSERT INTO public.inspection_audit_log(inspection_id,action,note) VALUES(q.inspection_id,'additional_revision_resolved',r.id::text||' '||(p_decisions->0->>'decision'));
 RETURN p_decisions;
END $$;
ALTER FUNCTION public.aq_public(text,text) RENAME TO aq_public_original;
CREATE OR REPLACE FUNCTION public.aq_public(p_property_id text,p_token text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN RETURN coalesce(public.aq_revision_public(p_property_id,p_token),public.aq_public_original(p_property_id,p_token)); END $$;
ALTER FUNCTION public.aq_decide(text,text,text,jsonb) RENAME TO aq_decide_original;
CREATE OR REPLACE FUNCTION public.aq_decide(p_property_id text,p_token text,p_name text,p_decisions jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF public.aq_revision_public(p_property_id,p_token) IS NOT NULL THEN RETURN public.aq_revision_decide(p_property_id,p_token,p_name,p_decisions); ELSE RETURN public.aq_decide_original(p_property_id,p_token,p_name,p_decisions); END IF; END $$;
-- Patch only additional-module functions; original inspection functions are untouched.
DO $$ DECLARE def text; BEGIN
 SELECT pg_get_functiondef('public.aq_order_action(uuid,text,jsonb)'::regprocedure) INTO def;
 def:=replace(def,'IF item.status=''done'' THEN','IF EXISTS(SELECT 1 FROM public.additional_quotation_revisions r WHERE r.order_id=w.id AND r.status=''sent'' AND r.proposed_snapshot->>''id''=item.line_id::text) THEN RAISE EXCEPTION ''revision_pending''; END IF; IF item.status=''done'' THEN');
 def:=replace(def,'IF w.status NOT IN (''in_progress'',''rejected'') OR EXISTS','IF EXISTS(SELECT 1 FROM public.additional_quotation_revisions WHERE order_id=w.id AND status=''sent'') THEN RAISE EXCEPTION ''revision_pending''; END IF; IF w.status NOT IN (''in_progress'',''rejected'') OR EXISTS');
 def:=replace(def,'order_id=w.id AND status=''pending''','order_id=w.id AND NOT is_archived AND status=''pending'''); EXECUTE def;
 SELECT pg_get_functiondef('public.aq_document(uuid,text)'::regprocedure) INTO def;
 def:=replace(def,'SELECT * INTO v FROM public.additional_quotation_versions WHERE id=w.version_id;','SELECT * INTO v FROM public.additional_quotation_versions WHERE id=w.version_id; v.snapshot:=coalesce(w.effective_snapshot,v.snapshot);');
 def:=replace(def,'WHERE wi.order_id=w.id;','WHERE wi.order_id=w.id AND NOT wi.is_archived;'); EXECUTE def;
END $$;
CREATE OR REPLACE FUNCTION public.aq_reassign(p_order_id uuid,p_item_ids uuid[],p_contractor_id uuid,p_external jsonb,p_reason text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE w public.additional_quotation_work_orders%ROWTYPE; q public.inspection_additional_quotations%ROWTYPE; nid uuid; pname text; ext jsonb;
BEGIN SELECT * INTO w FROM public.additional_quotation_work_orders WHERE id=p_order_id FOR UPDATE; SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=w.quotation_id;
 IF NOT FOUND OR NOT public.aq_can_manage(q.inspection_id) THEN RAISE EXCEPTION 'not_authorized'; END IF;
 IF w.status NOT IN ('open','in_progress','rejected') OR EXISTS(SELECT 1 FROM public.additional_quotation_revisions WHERE order_id=w.id AND status='sent') OR length(trim(coalesce(p_reason,'')))<3 OR coalesce(cardinality(p_item_ids),0)=0 THEN RAISE EXCEPTION 'invalid_reassignment'; END IF;
 IF (SELECT count(*) FROM public.additional_quotation_work_items WHERE id=ANY(p_item_ids) AND order_id=w.id AND NOT is_archived AND status<>'done')<>cardinality(p_item_ids) THEN RAISE EXCEPTION 'completed_work_immutable'; END IF;
 IF p_contractor_id IS NOT NULL AND p_external IS NOT NULL THEN RAISE EXCEPTION 'one_provider_required'; END IF;
 IF p_contractor_id IS NOT NULL THEN SELECT name INTO pname FROM public.contractors WHERE id=p_contractor_id AND is_active AND country='CL'; IF NOT FOUND THEN RAISE EXCEPTION 'invalid_contractor'; END IF;
 ELSE IF length(trim(coalesce(p_external->>'name','')))=0 THEN RAISE EXCEPTION 'provider_name_required'; END IF; ext:=jsonb_build_object('name',left(p_external->>'name',200),'email',left(p_external->>'email',200),'phone',left(p_external->>'phone',100)); pname:=ext->>'name'; END IF;
 INSERT INTO public.additional_quotation_work_orders(quotation_id,version_id,contractor_id,external_provider,property_summary,provider_name,assigned_by,effective_snapshot) VALUES(w.quotation_id,w.version_id,p_contractor_id,ext,w.property_summary,pname,auth.uid(),w.effective_snapshot) RETURNING id INTO nid;
 UPDATE public.additional_quotation_work_items SET is_archived=true WHERE id=ANY(p_item_ids) AND order_id=w.id;
 INSERT INTO public.additional_quotation_work_items(order_id,quotation_id,line_id,snapshot) SELECT nid,quotation_id,line_id,snapshot FROM public.additional_quotation_work_items WHERE id=ANY(p_item_ids) AND order_id=w.id;
 IF NOT EXISTS(SELECT 1 FROM public.additional_quotation_work_items WHERE order_id=w.id AND NOT is_archived) THEN UPDATE public.additional_quotation_work_orders SET status='approved',review_note='Reasignada: '||p_reason,reviewed_by=auth.uid(),reviewed_at=now() WHERE id=w.id; END IF;
 INSERT INTO public.inspection_audit_log(inspection_id,action,performed_by,note) VALUES(q.inspection_id,'additional_order_reassigned',auth.uid(),w.id::text||' → '||nid::text||' '||left(p_reason,2000)); RETURN nid;
END $$;
REVOKE ALL ON FUNCTION public.aq_revise(uuid,uuid,jsonb,text),public.aq_reassign(uuid,uuid[],uuid,jsonb,text),public.aq_revision_public(text,text),public.aq_revision_decide(text,text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.aq_revise(uuid,uuid,jsonb,text),public.aq_reassign(uuid,uuid[],uuid,jsonb,text) TO authenticated;
REVOKE ALL ON FUNCTION public.aq_public_original(text,text),public.aq_decide_original(text,text,text,jsonb) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.aq_public(text,text),public.aq_decide(text,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.aq_public(text,text),public.aq_decide(text,text,text,jsonb) TO anon,authenticated;
