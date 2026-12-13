CREATE TABLE public.inspection_additional_quotations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), inspection_id uuid NOT NULL REFERENCES public.inspections(id) ON DELETE CASCADE,
 number integer NOT NULL, title text NOT NULL, reason text NOT NULL, status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','sent','responded','cancelled')),
 lines jsonb NOT NULL DEFAULT '[]', discount_type text NOT NULL DEFAULT 'fixed' CHECK(discount_type IN ('fixed','percentage')), discount_value numeric NOT NULL DEFAULT 0 CHECK(discount_value>=0), discount_reason text,
 provider_kind text CHECK(provider_kind IN ('registered','external')), contractor_id uuid REFERENCES public.contractors(id), external_provider jsonb,
 draft_revision integer NOT NULL DEFAULT 1, created_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(inspection_id,number)
);
GRANT SELECT ON public.inspection_additional_quotations TO authenticated; GRANT ALL ON public.inspection_additional_quotations TO service_role;
ALTER TABLE public.inspection_additional_quotations ENABLE ROW LEVEL SECURITY;
CREATE INDEX aq_contractor ON public.inspection_additional_quotations(contractor_id); CREATE INDEX aq_creator ON public.inspection_additional_quotations(created_by);
CREATE OR REPLACE FUNCTION public.aq_can_manage(p_inspection_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.inspections i JOIN public.profiles p ON p.id=auth.uid() WHERE i.id=p_inspection_id AND i.market='CL' AND i.inspection_type IN ('captacion','check_out') AND p.is_active AND p.approval_status='approved' AND public.user_has_market(auth.uid(),i.market) AND (public.has_role(auth.uid(),'admin') OR (public.has_role(auth.uid(),'executive') AND i.executive_id=auth.uid())))
$$;
REVOKE ALL ON FUNCTION public.aq_can_manage(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.aq_can_manage(uuid) TO authenticated,service_role;
CREATE POLICY aq_staff ON public.inspection_additional_quotations FOR SELECT TO authenticated USING(public.aq_can_manage(inspection_id));
CREATE TABLE public.additional_quotation_versions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), quotation_id uuid NOT NULL REFERENCES public.inspection_additional_quotations(id) ON DELETE CASCADE,
 version_number integer NOT NULL, draft_revision integer NOT NULL, snapshot jsonb NOT NULL, owner_token text NOT NULL DEFAULT gen_random_uuid()::text UNIQUE, tenant_token text NOT NULL DEFAULT gen_random_uuid()::text UNIQUE,
 decisions jsonb, submitter_name text, submitted_at timestamptz, published_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(quotation_id,version_number), UNIQUE(quotation_id,draft_revision)
);
GRANT SELECT ON public.additional_quotation_versions TO authenticated; GRANT ALL ON public.additional_quotation_versions TO service_role;
ALTER TABLE public.additional_quotation_versions ENABLE ROW LEVEL SECURITY;
CREATE INDEX aqv_author ON public.additional_quotation_versions(published_by);
CREATE POLICY aqv_staff ON public.additional_quotation_versions FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.inspection_additional_quotations q WHERE q.id=quotation_id AND public.aq_can_manage(q.inspection_id)));
CREATE TABLE public.additional_quotation_work_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), quotation_id uuid NOT NULL REFERENCES public.inspection_additional_quotations(id) ON DELETE CASCADE, version_id uuid NOT NULL REFERENCES public.additional_quotation_versions(id),
 contractor_id uuid REFERENCES public.contractors(id), external_provider jsonb, property_summary jsonb NOT NULL, provider_name text NOT NULL,
 status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','in_review','approved','rejected')), keys_status text, keys_note text,
 assigned_by uuid NOT NULL REFERENCES public.profiles(id), assigned_at timestamptz NOT NULL DEFAULT now(), accepted_by uuid REFERENCES public.profiles(id), reviewed_by uuid REFERENCES public.profiles(id), review_note text, reviewed_at timestamptz,
 CHECK((contractor_id IS NOT NULL AND external_provider IS NULL) OR (contractor_id IS NULL AND external_provider IS NOT NULL))
);
GRANT SELECT ON public.additional_quotation_work_orders TO authenticated; GRANT ALL ON public.additional_quotation_work_orders TO service_role;
ALTER TABLE public.additional_quotation_work_orders ENABLE ROW LEVEL SECURITY;
CREATE INDEX aqwo_quote ON public.additional_quotation_work_orders(quotation_id); CREATE INDEX aqwo_version ON public.additional_quotation_work_orders(version_id); CREATE INDEX aqwo_contractor ON public.additional_quotation_work_orders(contractor_id,assigned_at DESC);
CREATE INDEX aqwo_assigned ON public.additional_quotation_work_orders(assigned_by); CREATE INDEX aqwo_accepted ON public.additional_quotation_work_orders(accepted_by); CREATE INDEX aqwo_reviewed ON public.additional_quotation_work_orders(reviewed_by);
CREATE OR REPLACE FUNCTION public.aq_can_work(p_order_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.additional_quotation_work_orders w JOIN public.inspection_additional_quotations q ON q.id=w.quotation_id JOIN public.profiles p ON p.id=auth.uid()
 WHERE w.id=p_order_id AND p.is_active AND p.approval_status='approved' AND (public.aq_can_manage(q.inspection_id) OR (w.contractor_id IS NOT NULL AND w.contractor_id=public.current_contractor_id() AND public.has_role(auth.uid(),'contractor'))))
$$;
REVOKE ALL ON FUNCTION public.aq_can_work(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.aq_can_work(uuid) TO authenticated,service_role;
CREATE POLICY aqwo_access ON public.additional_quotation_work_orders FOR SELECT TO authenticated USING(public.aq_can_work(id));
CREATE TABLE public.additional_quotation_work_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES public.additional_quotation_work_orders(id) ON DELETE CASCADE, quotation_id uuid NOT NULL REFERENCES public.inspection_additional_quotations(id) ON DELETE CASCADE,
 line_id uuid NOT NULL, snapshot jsonb NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','done','not_done')), comment text, actual_cost numeric CHECK(actual_cost>=0), evidence jsonb NOT NULL DEFAULT '[]', updated_by uuid REFERENCES public.profiles(id), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(quotation_id,line_id)
);
GRANT SELECT ON public.additional_quotation_work_items TO authenticated; GRANT ALL ON public.additional_quotation_work_items TO service_role;
ALTER TABLE public.additional_quotation_work_items ENABLE ROW LEVEL SECURITY;
CREATE INDEX aqwi_order ON public.additional_quotation_work_items(order_id); CREATE INDEX aqwi_actor ON public.additional_quotation_work_items(updated_by);
CREATE POLICY aqwi_access ON public.additional_quotation_work_items FOR SELECT TO authenticated USING(public.aq_can_work(order_id));
CREATE TABLE public.additional_quotation_documents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES public.additional_quotation_work_orders(id) ON DELETE CASCADE, kind text NOT NULL CHECK(kind IN ('execution','settlement')), snapshot jsonb NOT NULL, created_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.additional_quotation_documents TO authenticated; GRANT ALL ON public.additional_quotation_documents TO service_role;
ALTER TABLE public.additional_quotation_documents ENABLE ROW LEVEL SECURITY;
CREATE INDEX aqdoc_order ON public.additional_quotation_documents(order_id,created_at DESC); CREATE INDEX aqdoc_creator ON public.additional_quotation_documents(created_by);
CREATE POLICY aqdoc_staff ON public.additional_quotation_documents FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.additional_quotation_work_orders w JOIN public.inspection_additional_quotations q ON q.id=w.quotation_id WHERE w.id=order_id AND public.aq_can_manage(q.inspection_id)));
CREATE OR REPLACE FUNCTION public.aq_save(p_inspection_id uuid,p_id uuid,p_data jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE q public.inspection_additional_quotations%ROWTYPE; l jsonb; result_id uuid; n integer;
BEGIN
 IF NOT public.aq_can_manage(p_inspection_id) THEN RAISE EXCEPTION 'not_authorized'; END IF;
 PERFORM 1 FROM public.inspections WHERE id=p_inspection_id FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.inspection_report_versions WHERE inspection_id=p_inspection_id AND status='published') THEN RAISE EXCEPTION 'original_quotation_required'; END IF;
 IF p_id IS NOT NULL THEN SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=p_id AND inspection_id=p_inspection_id FOR UPDATE; IF NOT FOUND OR q.status='cancelled' OR EXISTS(SELECT 1 FROM public.additional_quotation_work_orders WHERE quotation_id=p_id) THEN RAISE EXCEPTION 'quotation_not_editable'; END IF; END IF;
 IF length(trim(coalesce(p_data->>'title','')))=0 OR length(trim(coalesce(p_data->>'reason','')))<3 OR jsonb_typeof(p_data->'lines') IS DISTINCT FROM 'array' OR jsonb_array_length(p_data->'lines')>200 THEN RAISE EXCEPTION 'invalid_quotation'; END IF;
 IF (SELECT count(DISTINCT x->>'id') FROM jsonb_array_elements(p_data->'lines') x)<>jsonb_array_length(p_data->'lines') THEN RAISE EXCEPTION 'duplicate_lines'; END IF;
 FOR l IN SELECT * FROM jsonb_array_elements(p_data->'lines') LOOP
 IF (l->>'id')::uuid IS NULL OR length(trim(coalesce(l->>'name','')))=0 OR coalesce((l->>'quantity')::numeric,0)<=0 OR coalesce((l->>'unit_price')::numeric,-1)<0 OR coalesce((l->>'contractor_unit_price')::numeric,-1)<0 OR coalesce(l->>'payer_role','') NOT IN ('owner','tenant') OR coalesce(l->>'payment_nature','') NOT IN ('required','optional') OR NOT EXISTS(SELECT 1 FROM public.inspection_sections WHERE id=(l->>'section_id')::uuid AND inspection_id=p_inspection_id AND section_type NOT IN ('handover_meta','reception_meta')) THEN RAISE EXCEPTION 'invalid_line'; END IF;
 END LOOP;
 IF coalesce(p_data->>'discount_type','fixed') NOT IN ('fixed','percentage') OR coalesce((p_data->>'discount_value')::numeric,0)<0 OR (p_data->>'discount_type'='percentage' AND (p_data->>'discount_value')::numeric>100) THEN RAISE EXCEPTION 'invalid_discount'; END IF;
 IF p_data->>'provider_kind'='registered' AND NOT EXISTS(SELECT 1 FROM public.contractors WHERE id=(p_data->>'contractor_id')::uuid AND is_active AND country='CL') THEN RAISE EXCEPTION 'invalid_contractor'; END IF;
 IF p_data->>'provider_kind'='external' AND length(trim(coalesce(p_data->'external_provider'->>'name','')))=0 THEN RAISE EXCEPTION 'provider_name_required'; END IF;
 IF p_id IS NULL THEN
 SELECT coalesce(max(number),0)+1 INTO n FROM public.inspection_additional_quotations WHERE inspection_id=p_inspection_id;
 INSERT INTO public.inspection_additional_quotations(inspection_id,number,title,reason,created_by) VALUES(p_inspection_id,n,trim(p_data->>'title'),trim(p_data->>'reason'),auth.uid()) RETURNING id INTO result_id;
 ELSE result_id:=p_id; END IF;
 UPDATE public.inspection_additional_quotations SET title=left(trim(p_data->>'title'),200),reason=left(trim(p_data->>'reason'),2000),lines=p_data->'lines',discount_type=coalesce(p_data->>'discount_type','fixed'),discount_value=coalesce((p_data->>'discount_value')::numeric,0),discount_reason=left(p_data->>'discount_reason',1000),provider_kind=p_data->>'provider_kind',contractor_id=CASE WHEN p_data->>'provider_kind'='registered' THEN (p_data->>'contractor_id')::uuid END,external_provider=CASE WHEN p_data->>'provider_kind'='external' THEN jsonb_build_object('name',left(p_data->'external_provider'->>'name',200),'email',left(p_data->'external_provider'->>'email',200),'phone',left(p_data->'external_provider'->>'phone',100)) END,status='draft',draft_revision=draft_revision+1,updated_at=now() WHERE id=result_id;
 INSERT INTO public.inspection_audit_log(inspection_id,action,performed_by,note) VALUES(p_inspection_id,'additional_quotation_saved',auth.uid(),result_id::text);
 RETURN result_id;
END $$;
CREATE OR REPLACE FUNCTION public.aq_publish(p_id uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE q public.inspection_additional_quotations%ROWTYPE; i public.inspections%ROWTYPE; t public.market_tax_settings%ROWTYPE; l jsonb; owner_total numeric:=0; tenant_total numeric:=0; total numeric; d numeric; tax numeric:=0; v uuid; n integer; sections jsonb;
BEGIN
 SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR NOT public.aq_can_manage(q.inspection_id) THEN RAISE EXCEPTION 'not_authorized'; END IF;
 SELECT id INTO v FROM public.additional_quotation_versions WHERE quotation_id=q.id AND draft_revision=q.draft_revision; IF v IS NOT NULL THEN RETURN v; END IF;
 IF q.status<>'draft' OR EXISTS(SELECT 1 FROM public.additional_quotation_work_orders WHERE quotation_id=q.id) THEN RAISE EXCEPTION 'quotation_not_editable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(q.lines) x WHERE NOT coalesce((x->>'is_pending_quote')::boolean,false)) THEN RAISE EXCEPTION 'priced_items_required'; END IF;
 SELECT * INTO i FROM public.inspections WHERE id=q.inspection_id;
 SELECT * INTO t FROM public.market_tax_settings WHERE market=i.market;
 FOR l IN SELECT * FROM jsonb_array_elements(q.lines) LOOP IF NOT coalesce((l->>'is_pending_quote')::boolean,false) THEN IF l->>'payer_role'='owner' THEN owner_total:=owner_total+(l->>'quantity')::numeric*(l->>'unit_price')::numeric; ELSE tenant_total:=tenant_total+(l->>'quantity')::numeric*(l->>'unit_price')::numeric; END IF; END IF; END LOOP;
 total:=owner_total+tenant_total; d:=least(total,CASE WHEN q.discount_type='percentage' THEN total*q.discount_value/100 ELSE q.discount_value END);
 IF coalesce(t.vat_enabled,false) THEN tax:=round((total-d)*t.vat_percentage/100); END IF;
 SELECT jsonb_agg(jsonb_build_object('id',s.id,'title',s.section_title,'repairs',(SELECT jsonb_agg(x) FROM jsonb_array_elements(q.lines) x WHERE x->>'section_id'=s.id::text)) ORDER BY s.sort_order) INTO sections FROM public.inspection_sections s WHERE s.inspection_id=q.inspection_id AND EXISTS(SELECT 1 FROM jsonb_array_elements(q.lines) x WHERE x->>'section_id'=s.id::text);
 SELECT coalesce(max(version_number),0)+1 INTO n FROM public.additional_quotation_versions WHERE quotation_id=q.id;
 INSERT INTO public.additional_quotation_versions(quotation_id,version_number,draft_revision,published_by,snapshot) VALUES(q.id,n,q.draft_revision,auth.uid(),jsonb_build_object('title',q.title,'reason',q.reason,'number',q.number,'property',jsonb_build_object('property_id',i.property_id,'address',i.address,'property_name',i.property_name,'market',i.market),'sections',coalesce(sections,'[]'),'tax_config',jsonb_build_object('enabled',coalesce(t.vat_enabled,false),'percentage',coalesce(t.vat_percentage,0),'label',coalesce(t.vat_label,'IVA'),'currency',coalesce(t.currency,'CLP')),'discount',jsonb_build_object('type',q.discount_type,'value',q.discount_value,'reason',q.discount_reason,'amount',d),'quotation_totals',jsonb_build_object('subtotal',total,'owner',owner_total,'tenant',tenant_total,'discount',d,'tax',tax,'total',total-d+tax))) RETURNING id INTO v;
 UPDATE public.inspection_additional_quotations SET status='sent',updated_at=now() WHERE id=q.id;
 INSERT INTO public.inspection_audit_log(inspection_id,action,performed_by,note) VALUES(q.inspection_id,'additional_quotation_published',auth.uid(),q.id::text||' v'||n);
 RETURN v;
END $$;
CREATE OR REPLACE FUNCTION public.aq_public(p_property_id text,p_token text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v public.additional_quotation_versions%ROWTYPE; q public.inspection_additional_quotations%ROWTYPE; audience text; sections jsonb; payload jsonb; sub numeric; d numeric; tax numeric;
BEGIN
 SELECT av.* INTO v FROM public.additional_quotation_versions av JOIN public.inspection_additional_quotations aq ON aq.id=av.quotation_id JOIN public.inspections i ON i.id=aq.inspection_id WHERE i.property_id=p_property_id AND (av.owner_token=p_token OR av.tenant_token=p_token);
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=v.quotation_id;
 audience:=CASE WHEN v.owner_token=p_token THEN 'owner' ELSE 'tenant' END;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',s->>'id','title',s->>'title','repairs',(SELECT coalesce(jsonb_agg(x-'contractor_unit_price'-'catalog_id'), '[]') FROM jsonb_array_elements(s->'repairs') x WHERE audience='owner' OR x->>'payer_role'='tenant'))),'[]') INTO sections FROM jsonb_array_elements(v.snapshot->'sections') s;
 payload:=v.snapshot||jsonb_build_object('sections',sections);
 IF audience='tenant' THEN
 sub:=(payload->'quotation_totals'->>'tenant')::numeric; d:=CASE WHEN (payload->'quotation_totals'->>'subtotal')::numeric=0 THEN 0 ELSE (payload->'quotation_totals'->>'discount')::numeric*sub/(payload->'quotation_totals'->>'subtotal')::numeric END;
 tax:=CASE WHEN coalesce((payload->'tax_config'->>'enabled')::boolean,false) THEN round((sub-d)*(payload->'tax_config'->>'percentage')::numeric/100) ELSE 0 END;
 payload:=payload||jsonb_build_object('quotation_totals',jsonb_build_object('subtotal',sub,'owner',0,'tenant',sub,'discount',d,'tax',tax,'total',sub-d+tax),'discount',(payload->'discount')||jsonb_build_object('amount',d,'value',d,'type','fixed'));
 END IF;
 RETURN jsonb_build_object('id',v.id,'version_number',v.version_number,'created_at',v.created_at,'audience',audience,'snapshot',payload,'decisions',CASE WHEN audience='owner' THEN v.decisions ELSE NULL END,'submitter_name',CASE WHEN audience='owner' THEN v.submitter_name ELSE NULL END,'locked',q.status<>'sent' OR v.id<>(SELECT id FROM public.additional_quotation_versions WHERE quotation_id=q.id ORDER BY version_number DESC LIMIT 1),'status',q.status);
END $$;
CREATE OR REPLACE FUNCTION public.aq_decide(p_property_id text,p_token text,p_name text,p_decisions jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v public.additional_quotation_versions%ROWTYPE; q public.inspection_additional_quotations%ROWTYPE; expected jsonb; dec jsonb;
BEGIN
 SELECT av.* INTO v FROM public.additional_quotation_versions av JOIN public.inspection_additional_quotations aq ON aq.id=av.quotation_id JOIN public.inspections i ON i.id=aq.inspection_id WHERE i.property_id=p_property_id AND av.owner_token=p_token;
 IF NOT FOUND THEN RAISE EXCEPTION 'invalid_token'; END IF;
 SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=v.quotation_id FOR UPDATE;
 SELECT * INTO v FROM public.additional_quotation_versions WHERE id=v.id FOR UPDATE;
 IF v.id<>(SELECT id FROM public.additional_quotation_versions WHERE quotation_id=q.id ORDER BY version_number DESC LIMIT 1) OR q.status IN ('draft','cancelled') THEN RAISE EXCEPTION 'expired_version'; END IF;
 IF v.decisions IS NOT NULL THEN IF v.decisions=p_decisions AND v.submitter_name=trim(p_name) THEN RETURN v.decisions; ELSE RAISE EXCEPTION 'already_answered'; END IF; END IF;
 IF length(trim(coalesce(p_name,'')))<2 OR length(p_name)>200 OR jsonb_typeof(p_decisions) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'invalid_decisions'; END IF;
 SELECT coalesce(jsonb_agg(x->>'id'),'[]') INTO expected FROM jsonb_array_elements(v.snapshot->'sections') s CROSS JOIN LATERAL jsonb_array_elements(s->'repairs') x WHERE NOT coalesce((x->>'is_pending_quote')::boolean,false);
 IF jsonb_array_length(expected)<>jsonb_array_length(p_decisions) OR (SELECT count(DISTINCT x->>'repair_item_id') FROM jsonb_array_elements(p_decisions) x)<>jsonb_array_length(expected) THEN RAISE EXCEPTION 'invalid_decisions'; END IF;
 FOR dec IN SELECT * FROM jsonb_array_elements(p_decisions) LOOP IF NOT expected ? (dec->>'repair_item_id') OR coalesce(dec->>'decision','') NOT IN ('accepted','rejected','observed') OR length(coalesce(dec->>'comment',''))>2000 THEN RAISE EXCEPTION 'invalid_decisions'; END IF; END LOOP;
 UPDATE public.additional_quotation_versions SET decisions=p_decisions,submitter_name=trim(p_name),submitted_at=now() WHERE id=v.id;
 UPDATE public.inspection_additional_quotations SET status='responded',updated_at=now() WHERE id=q.id;
 INSERT INTO public.inspection_audit_log(inspection_id,action,note) VALUES(q.inspection_id,'additional_quotation_answered',q.id::text||' v'||v.version_number);
 RETURN p_decisions;
END $$;
CREATE OR REPLACE FUNCTION public.aq_cancel(p_id uuid,p_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE q public.inspection_additional_quotations%ROWTYPE;
BEGIN SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=p_id FOR UPDATE; IF NOT FOUND OR NOT public.aq_can_manage(q.inspection_id) THEN RAISE EXCEPTION 'not_authorized'; END IF;
 IF EXISTS(SELECT 1 FROM public.additional_quotation_work_orders WHERE quotation_id=q.id) OR length(trim(coalesce(p_reason,'')))<3 THEN RAISE EXCEPTION 'cannot_cancel'; END IF;
 UPDATE public.inspection_additional_quotations SET status='cancelled',updated_at=now() WHERE id=q.id;
 INSERT INTO public.inspection_audit_log(inspection_id,action,performed_by,note) VALUES(q.inspection_id,'additional_quotation_cancelled',auth.uid(),q.id::text||': '||left(p_reason,2000)); END $$;
CREATE OR REPLACE FUNCTION public.aq_assign(p_id uuid,p_lines uuid[],p_contractor_id uuid DEFAULT NULL,p_external jsonb DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE q public.inspection_additional_quotations%ROWTYPE; v public.additional_quotation_versions%ROWTYPE; i public.inspections%ROWTYPE; cid uuid; ext jsonb; pname text; w uuid; l jsonb; count_valid integer:=0;
BEGIN SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR NOT public.aq_can_manage(q.inspection_id) THEN RAISE EXCEPTION 'not_authorized'; END IF;
 SELECT * INTO i FROM public.inspections WHERE id=q.inspection_id; IF i.quien_repara IS DISTINCT FROM 'homie' THEN RAISE EXCEPTION 'quien_repara_must_be_homie'; END IF;
 IF q.status<>'responded' OR p_lines IS NULL OR cardinality(p_lines)=0 THEN RAISE EXCEPTION 'accepted_items_required'; END IF;
 SELECT * INTO v FROM public.additional_quotation_versions WHERE quotation_id=q.id ORDER BY version_number DESC LIMIT 1;
 cid:=coalesce(p_contractor_id,q.contractor_id); ext:=CASE WHEN p_contractor_id IS NULL THEN coalesce(p_external,q.external_provider) END;
 IF cid IS NOT NULL AND ext IS NOT NULL THEN RAISE EXCEPTION 'one_provider_required'; END IF;
 IF cid IS NOT NULL THEN SELECT name INTO pname FROM public.contractors WHERE id=cid AND is_active AND country='CL'; IF NOT FOUND THEN RAISE EXCEPTION 'invalid_contractor'; END IF;
 ELSE IF length(trim(coalesce(ext->>'name','')))=0 THEN RAISE EXCEPTION 'provider_name_required'; END IF; ext:=jsonb_build_object('name',left(ext->>'name',200),'email',left(ext->>'email',200),'phone',left(ext->>'phone',100)); pname:=ext->>'name'; END IF;
 FOR l IN SELECT x FROM jsonb_array_elements(v.snapshot->'sections') s CROSS JOIN LATERAL jsonb_array_elements(s->'repairs') x WHERE (x->>'id')::uuid=ANY(p_lines) LOOP
 IF coalesce((l->>'is_pending_quote')::boolean,false) OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v.decisions) d WHERE d->>'repair_item_id'=l->>'id' AND d->>'decision'='accepted') THEN RAISE EXCEPTION 'item_not_approved'; END IF;
 count_valid:=count_valid+1; END LOOP;
 IF count_valid<>cardinality(p_lines) THEN RAISE EXCEPTION 'invalid_lines'; END IF;
 SELECT o.id INTO w FROM public.additional_quotation_work_orders o WHERE o.quotation_id=q.id AND o.contractor_id IS NOT DISTINCT FROM cid AND o.external_provider IS NOT DISTINCT FROM ext AND (SELECT array_agg(line_id ORDER BY line_id) FROM public.additional_quotation_work_items WHERE order_id=o.id)=(SELECT array_agg(x ORDER BY x) FROM unnest(p_lines) x); IF w IS NOT NULL THEN RETURN w; END IF;
 INSERT INTO public.additional_quotation_work_orders(quotation_id,version_id,contractor_id,external_provider,property_summary,provider_name,assigned_by) VALUES(q.id,v.id,cid,ext,v.snapshot->'property',pname,auth.uid()) RETURNING id INTO w;
 INSERT INTO public.additional_quotation_work_items(order_id,quotation_id,line_id,snapshot) SELECT w,q.id,(x->>'id')::uuid,x-'unit_price'-'payer_role' FROM jsonb_array_elements(v.snapshot->'sections') s CROSS JOIN LATERAL jsonb_array_elements(s->'repairs') x WHERE (x->>'id')::uuid=ANY(p_lines);
 INSERT INTO public.inspection_audit_log(inspection_id,action,performed_by,note) VALUES(q.inspection_id,'additional_work_order_assigned',auth.uid(),q.id::text||' OT '||w::text||' '||pname); RETURN w;
END $$;
CREATE OR REPLACE FUNCTION public.aq_order_action(p_order_id uuid,p_action text,p_data jsonb DEFAULT '{}') RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE w public.additional_quotation_work_orders%ROWTYPE; q public.inspection_additional_quotations%ROWTYPE; item public.additional_quotation_work_items%ROWTYPE; path text; staff boolean;
BEGIN SELECT * INTO w FROM public.additional_quotation_work_orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND OR NOT public.aq_can_work(w.id) THEN RAISE EXCEPTION 'not_authorized'; END IF;
 SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=w.quotation_id; staff:=public.aq_can_manage(q.inspection_id);
 IF p_action='accept' AND w.status='open' THEN UPDATE public.additional_quotation_work_orders SET status='in_progress',accepted_by=auth.uid() WHERE id=w.id;
 ELSIF p_action='item' THEN
 IF w.status NOT IN ('in_progress','rejected') THEN RAISE EXCEPTION 'invalid_status'; END IF;
 SELECT * INTO item FROM public.additional_quotation_work_items WHERE id=(p_data->>'item_id')::uuid AND order_id=w.id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'invalid_item'; END IF;
 IF item.status='done' THEN RAISE EXCEPTION 'completed_work_immutable'; END IF;
 IF coalesce(p_data->>'status','') NOT IN ('pending','done','not_done') OR (p_data->>'status'='not_done' AND length(trim(coalesce(p_data->>'comment','')))=0) OR coalesce((p_data->>'actual_cost')::numeric,0)<0 OR jsonb_typeof(coalesce(p_data->'evidence','[]')) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'invalid_item'; END IF;
 FOR path IN SELECT jsonb_array_elements_text(coalesce(p_data->'evidence','[]')) LOOP
 IF path NOT LIKE w.id::text||'/'||item.id::text||'/%' OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='additional-work-evidence' AND name=path) THEN RAISE EXCEPTION 'invalid_evidence'; END IF; END LOOP;
 IF p_data->>'status'='done' AND jsonb_array_length(coalesce(p_data->'evidence','[]'))=0 THEN RAISE EXCEPTION 'evidence_required'; END IF;
 UPDATE public.additional_quotation_work_items SET status=p_data->>'status',comment=left(p_data->>'comment',2000),actual_cost=(p_data->>'actual_cost')::numeric,evidence=coalesce(p_data->'evidence','[]'),updated_by=auth.uid(),updated_at=now() WHERE id=item.id;
 ELSIF p_action='submit' THEN
 IF w.status NOT IN ('in_progress','rejected') OR EXISTS(SELECT 1 FROM public.additional_quotation_work_items WHERE order_id=w.id AND status='pending') THEN RAISE EXCEPTION 'items_pending'; END IF;
 IF coalesce(p_data->>'keys_status','') NOT IN ('homie','administracion','responsable_autorizado','propietario','proveedor','candado') OR (p_data->>'keys_status'='candado' AND length(trim(coalesce(p_data->>'keys_note','')))=0) THEN RAISE EXCEPTION 'keys_required'; END IF;
 UPDATE public.additional_quotation_work_orders SET status='in_review',keys_status=p_data->>'keys_status',keys_note=left(p_data->>'keys_note',2000) WHERE id=w.id;
 ELSIF p_action IN ('approve','reject') THEN
 IF NOT staff OR w.status<>'in_review' OR (p_action='reject' AND length(trim(coalesce(p_data->>'note','')))=0) THEN RAISE EXCEPTION 'invalid_review'; END IF;
 UPDATE public.additional_quotation_work_orders SET status=CASE WHEN p_action='approve' THEN 'approved' ELSE 'rejected' END,review_note=left(p_data->>'note',2000),reviewed_by=auth.uid(),reviewed_at=now() WHERE id=w.id;
 ELSE RAISE EXCEPTION 'invalid_action'; END IF;
 INSERT INTO public.inspection_audit_log(inspection_id,action,performed_by,note) VALUES(q.inspection_id,'additional_work_order_'||p_action,auth.uid(),w.id::text||' '||coalesce(p_data->>'note',''));
END $$;
CREATE OR REPLACE FUNCTION public.aq_document(p_order_id uuid,p_kind text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE w public.additional_quotation_work_orders%ROWTYPE; q public.inspection_additional_quotations%ROWTYPE; v public.additional_quotation_versions%ROWTYPE; lines jsonb; subtotal numeric; discount numeric; tax numeric; doc uuid;
BEGIN SELECT * INTO w FROM public.additional_quotation_work_orders WHERE id=p_order_id FOR UPDATE; SELECT * INTO q FROM public.inspection_additional_quotations WHERE id=w.quotation_id;
 IF NOT FOUND OR NOT public.aq_can_manage(q.inspection_id) THEN RAISE EXCEPTION 'not_authorized'; END IF;
 IF w.status NOT IN ('in_review','approved') OR p_kind NOT IN ('execution','settlement') THEN RAISE EXCEPTION 'invalid_document'; END IF;
 SELECT * INTO v FROM public.additional_quotation_versions WHERE id=w.version_id;
 SELECT jsonb_agg(jsonb_build_object('id',x->>'id','name',x->>'name','description',wi.comment,'quantity',CASE WHEN wi.status='done' THEN (x->>'quantity')::numeric ELSE 0 END,'approved_quantity',(x->>'quantity')::numeric,'unit_price',(x->>'unit_price')::numeric,'unit',x->>'unit','payer_role',x->>'payer_role','status',wi.status,'evidence',wi.evidence)) INTO lines FROM public.additional_quotation_work_items wi JOIN LATERAL (SELECT x FROM jsonb_array_elements(v.snapshot->'sections') s CROSS JOIN LATERAL jsonb_array_elements(s->'repairs') x WHERE x->>'id'=wi.line_id::text) r ON true WHERE wi.order_id=w.id;
 SELECT coalesce(sum((x->>'quantity')::numeric*(x->>'unit_price')::numeric),0) INTO subtotal FROM jsonb_array_elements(lines) x;
 discount:=CASE WHEN (v.snapshot->'quotation_totals'->>'subtotal')::numeric=0 THEN 0 ELSE subtotal*(v.snapshot->'quotation_totals'->>'discount')::numeric/(v.snapshot->'quotation_totals'->>'subtotal')::numeric END;
 tax:=CASE WHEN coalesce((v.snapshot->'tax_config'->>'enabled')::boolean,false) THEN round((subtotal-discount)*(v.snapshot->'tax_config'->>'percentage')::numeric/100) ELSE 0 END;
 INSERT INTO public.additional_quotation_documents(order_id,kind,snapshot,created_by) VALUES(w.id,p_kind,jsonb_build_object('property',w.property_summary,'provider',w.provider_name,'sections',jsonb_build_array(jsonb_build_object('title',CASE WHEN p_kind='execution' THEN 'Informe de ejecución' ELSE 'Finiquito' END,'repairs',lines)),'tax_config',v.snapshot->'tax_config','discount',jsonb_build_object('amount',discount),'quotation_totals',jsonb_build_object('subtotal',subtotal,'owner',subtotal,'tenant',0,'discount',discount,'tax',tax,'total',subtotal-discount+tax)),auth.uid()) RETURNING id INTO doc;
 INSERT INTO public.inspection_audit_log(inspection_id,action,performed_by,note) VALUES(q.inspection_id,'additional_document_created',auth.uid(),w.id::text||' '||p_kind); RETURN doc;
END $$;
-- Open original inspections cannot close over pending additional approvals/work. Already-finalized inspections retain their state.
CREATE OR REPLACE FUNCTION public.aq_guard_close() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN IF OLD.status<>'sent' AND NEW.status='sent' AND NEW.market='CL' AND NEW.quien_repara='homie' AND (EXISTS(SELECT 1 FROM public.inspection_additional_quotations q WHERE q.inspection_id=NEW.id AND q.status='sent') OR EXISTS(SELECT 1 FROM public.additional_quotation_work_orders w JOIN public.inspection_additional_quotations q ON q.id=w.quotation_id WHERE q.inspection_id=NEW.id AND w.status<>'approved') OR EXISTS(SELECT 1 FROM public.inspection_additional_quotations q JOIN public.additional_quotation_versions v ON v.quotation_id=q.id WHERE q.inspection_id=NEW.id AND q.status='responded' AND v.version_number=(SELECT max(version_number) FROM public.additional_quotation_versions WHERE quotation_id=q.id) AND EXISTS(SELECT 1 FROM jsonb_array_elements(v.decisions) d WHERE d->>'decision'='accepted' AND NOT EXISTS(SELECT 1 FROM public.additional_quotation_work_items wi WHERE wi.quotation_id=q.id AND wi.line_id=(d->>'repair_item_id')::uuid)))) THEN RAISE EXCEPTION 'additional_work_pending'; END IF; RETURN NEW; END $$;
CREATE TRIGGER aq_guard_close BEFORE UPDATE OF status ON public.inspections FOR EACH ROW EXECUTE FUNCTION public.aq_guard_close();
REVOKE ALL ON FUNCTION public.aq_save(uuid,uuid,jsonb),public.aq_publish(uuid),public.aq_cancel(uuid,text),public.aq_assign(uuid,uuid[],uuid,jsonb),public.aq_order_action(uuid,text,jsonb),public.aq_document(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.aq_save(uuid,uuid,jsonb),public.aq_publish(uuid),public.aq_cancel(uuid,text),public.aq_assign(uuid,uuid[],uuid,jsonb),public.aq_order_action(uuid,text,jsonb),public.aq_document(uuid,text) TO authenticated;
REVOKE ALL ON FUNCTION public.aq_public(text,text),public.aq_decide(text,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.aq_public(text,text),public.aq_decide(text,text,text,jsonb) TO anon,authenticated;
CREATE OR REPLACE FUNCTION public.aq_evidence_access(p_path text,p_write boolean) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.additional_quotation_work_items wi JOIN public.additional_quotation_work_orders w ON w.id=wi.order_id WHERE split_part(p_path,'/',1)=w.id::text AND split_part(p_path,'/',2)=wi.id::text AND public.aq_can_work(w.id) AND (NOT p_write OR (w.status IN ('in_progress','rejected') AND wi.status<>'done')))
$$;
REVOKE ALL ON FUNCTION public.aq_evidence_access(text,boolean) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.aq_evidence_access(text,boolean) TO authenticated,service_role;
CREATE POLICY aq_evidence_read ON storage.objects FOR SELECT TO authenticated USING(bucket_id='additional-work-evidence' AND public.aq_evidence_access(name,false));
CREATE POLICY aq_evidence_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='additional-work-evidence' AND public.aq_evidence_access(name,true));
