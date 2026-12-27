create function public.notify_tenant_progress() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (recipient_id, property_id, event_id, template_id, message, entity_type, entity_id)
  select c.tenant_id, c.property_id, new.id,
    case new.type when 'SUBMITTED' then 'received' else 'reviewed' end,
    'Keluhan ' || c.code || case new.type when 'SUBMITTED' then ' sudah diterima' else ' sedang ditinjau' end,
    'complaint', c.id
  from public.complaints c
  join public.profiles p on p.id = c.tenant_id and p.is_active
  where c.id = new.complaint_id;
  return new;
end $$;

create trigger notify_tenant_progress after insert on public.complaint_events
for each row when (new.type in ('SUBMITTED', 'TRIAGED'))
execute function public.notify_tenant_progress();