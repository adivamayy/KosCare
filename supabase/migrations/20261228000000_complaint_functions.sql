create function public.create_complaint(
  p_tenant uuid, p_key uuid, p_category text, p_title text, p_description text,
  p_area text, p_files jsonb
) returns public.complaints language plpgsql security definer set search_path = '' as $$
declare
  t record; c public.complaints; f jsonb; ev uuid; owner uuid;
  danger boolean;
begin
  perform pg_advisory_xact_lock(hashtext(p_tenant::text));
  select * into c from public.complaints where tenant_id = p_tenant and idempotency_key = p_key;
  if found then return c; end if;

  select ten.property_id, ten.room_id into t from public.tenants ten
    join public.profiles p on p.id = ten.profile_id
    where ten.profile_id = p_tenant and ten.status = 'ACTIVE' and p.is_active;
  if not found then raise exception 'NO_TENANCY'; end if;
  if (select count(*) from public.complaints
      where tenant_id = p_tenant and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'RATE_LIMITED';
  end if;

  danger := (p_title || ' ' || p_description) ~* '(percikan|asap|terbakar|bau gas|kesetrum|korsleting|spark|smoke|gas smell)';

  insert into public.complaints (property_id, room_id, tenant_id, area_label, title, description,
    tenant_category, safety_flag, final_urgency, idempotency_key)
  values (t.property_id, t.room_id, p_tenant, p_area, p_title, p_description,
    p_category, danger, case when danger then 'EMERGENCY' end, p_key)
  returning * into c;

  for f in select * from jsonb_array_elements(p_files) loop
    insert into public.complaint_attachments (complaint_id, storage_path, mime_type, size_bytes)
    values (c.id, f->>'path', f->>'mime', (f->>'size')::int);
  end loop;

  insert into public.complaint_events (complaint_id, actor_id, type, to_status)
  values (c.id, p_tenant, 'SUBMITTED', 'SUBMITTED') returning id into ev;

  select owner_id into owner from public.properties where id = t.property_id;
  insert into public.notifications (recipient_id, property_id, event_id, template_id, message, entity_type, entity_id)
  values (owner, t.property_id, ev, 'complaint_new', 'Keluhan baru ' || c.code, 'complaint', c.id);

  insert into public.audit_logs (property_id, actor_type, actor_id, action, entity_type, entity_id, result)
  values (t.property_id, 'user', p_tenant, 'complaint.create', 'complaint', c.id, 'OK');

  insert into public.agent_runs (property_id, complaint_id, trigger)
  values (t.property_id, c.id, 'NEW_COMPLAINT');
  return c;
end $$;

create function public.create_tenant(
  p_owner uuid, p_user uuid, p_room uuid, p_name text, p_phone text, p_start date
) returns uuid language plpgsql security definer set search_path = '' as $$
declare prop uuid; tid uuid;
begin
  select r.property_id into prop from public.rooms r
    join public.properties p on p.id = r.property_id
    where r.id = p_room and p.owner_id = p_owner;
  if not found then raise exception 'ROOM_NOT_FOUND'; end if;

  insert into public.profiles (id, role, full_name, phone) values (p_user, 'tenant', p_name, p_phone);
  insert into public.tenants (profile_id, property_id, room_id, start_date)
    values (p_user, prop, p_room, p_start) returning id into tid;
  update public.rooms set occupancy_status = 'OCCUPIED' where id = p_room;
  insert into public.audit_logs (property_id, actor_type, actor_id, action, entity_type, entity_id, result)
    values (prop, 'user', p_owner, 'tenant.create', 'tenant', tid, 'OK');
  return tid;
end $$;

revoke all on function public.create_complaint(uuid,uuid,text,text,text,text,jsonb) from public, anon, authenticated;
revoke all on function public.create_tenant(uuid,uuid,uuid,text,text,date) from public, anon, authenticated;
grant execute on function public.create_complaint(uuid,uuid,text,text,text,text,jsonb) to service_role;
grant execute on function public.create_tenant(uuid,uuid,uuid,text,text,date) to service_role;
