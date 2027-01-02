create function public.expire_approvals()
returns void language plpgsql security definer set search_path = '' as $$
declare a record; cid uuid;
begin
  for a in
    update public.approval_requests set status = 'EXPIRED'
    where status = 'PENDING' and expires_at <= now() and private.owns_property(property_id)
    returning id, proposal_id, property_id
  loop
    update public.maintenance_proposals set status = 'EXPIRED' where id = a.proposal_id
    returning complaint_id into cid;
    update public.complaints set status = 'TRIAGED' where id = cid and status = 'AWAITING_APPROVAL';
    update public.agent_runs set status = 'COMPLETED' where complaint_id = cid and status = 'WAITING_APPROVAL';
    insert into public.audit_logs (property_id, actor_type, action, entity_type, entity_id, result)
    values (a.property_id, 'system', 'approval.expire', 'approval', a.id, 'OK');
  end loop;
end $$;

revoke all on function public.expire_approvals() from public, anon;
grant execute on function public.expire_approvals() to authenticated;