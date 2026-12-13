DO $$ DECLARE def text; BEGIN
 SELECT pg_get_functiondef('public.aq_order_action(uuid,text,jsonb)'::regprocedure) INTO def;
 def:=replace(def,'IF NOT FOUND THEN RAISE EXCEPTION ''invalid_item'';','IF NOT FOUND OR item.is_archived THEN RAISE EXCEPTION ''invalid_item'';'); EXECUTE def;
 SELECT pg_get_functiondef('public.aq_evidence_access(text,boolean)'::regprocedure) INTO def;
 def:=replace(def,'AND wi.status<>''done''','AND wi.status<>''done'' AND NOT wi.is_archived'); EXECUTE def;
END $$;
