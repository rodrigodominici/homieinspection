DO $$ DECLARE def text; BEGIN
 SELECT pg_get_functiondef('public.aq_assign(uuid,uuid[],uuid,jsonb)'::regprocedure) INTO def;
 def:=replace(def,'cid:=coalesce(p_contractor_id,q.contractor_id);','cid:=CASE WHEN p_external IS NOT NULL THEN NULL ELSE coalesce(p_contractor_id,q.contractor_id) END;'); EXECUTE def;
END $$;
