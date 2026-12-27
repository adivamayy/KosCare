create function public.submit_proposal(p_proposal uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare p public.maintenance_proposals; aid uuid; ev uuid; owner uuid; old_status text; ccode text;
begin
  select * into p from public.maintenance_proposals where id = p_proposal for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  select id into aid from public.approval_requests where proposal_id = p.id and status = 'PENDING';
  if found then return aid; end if;
  if p.status <> 'DRAFT' then raise exception 'INVALID_STATE'; end if;

  select status, code into old_status, ccode from public.complaints where id = p.complaint_id for update;
  if old_status not in ('SUBMITTED','TRIAGED') then raise exception 'INVALID_STATE'; end if;

  insert into public.approval_requests (proposal_id, property_id, proposal_version, payload_hash)
  values (p.id, p.property_id, p.version,
    md5(jsonb_build_array(p.summary, p.service_category, p.suggested_steps, p.place_ids, p.estimated_cost)::text))
  returning id into aid;
  update public.maintenance_proposals set status = 'PENDING_APPROVAL' where id = p.id;
  update public.complaints set status = 'AWAITING_APPROVAL' where id = p.complaint_id;

  insert into public.complaint_events (complaint_id, type, from_status, to_status)
  values (p.complaint_id, 'AWAITING_APPROVAL', old_status, 'AWAITING_APPROVAL') returning id into ev;
  select owner_id into owner from public.properties where id = p.property_id;
  insert into public.notifications (recipient_id, property_id, event_id, template_id, message, entity_type, entity_id)
  values (owner, p.property_id, ev, 'approval_pending', 'Menunggu persetujuan untuk ' || ccode, 'approval', aid);
  insert into public.audit_logs (property_id, actor_type, action, entity_type, entity_id, result)
  values (p.property_id, 'agent', 'approval.request', 'approval', aid, 'OK');
  return aid;
end $$;

-- Dipanggil dengan JWT owner. Error dikembalikan sebagai JSON supaya status EXPIRED tetap tersimpan.
create function public.decide_approval(p_approval uuid, p_decision text, p_version int, p_note text, p_place text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare a public.approval_requests; p public.maintenance_proposals; c public.complaints;
  wo uuid; ev uuid; new_status text; next_complaint text; hash text;
begin
  select * into a from public.approval_requests where id = p_approval for update;
  if not found or not private.owns_property(a.property_id) then return jsonb_build_object('error','NOT_FOUND'); end if;
  if p_decision not in ('APPROVE','REJECT','REVISE') then return jsonb_build_object('error','INVALID_STATE'); end if;
  if a.status = 'APPROVED' and p_decision = 'APPROVE' then
    select id into wo from public.work_orders where proposal_id = a.proposal_id;
    return jsonb_build_object('status','APPROVED','workOrderId',wo);
  end if;
  if a.status <> 'PENDING' then return jsonb_build_object('error','INVALID_STATE'); end if;

  select * into p from public.maintenance_proposals where id = a.proposal_id for update;
  select * into c from public.complaints where id = p.complaint_id for update;

  if a.expires_at <= now() then
    update public.approval_requests set status = 'EXPIRED' where id = a.id;
    update public.maintenance_proposals set status = 'EXPIRED' where id = p.id;
    update public.complaints set status = 'TRIAGED' where id = c.id and status = 'AWAITING_APPROVAL';
    return jsonb_build_object('error','APPROVAL_EXPIRED');
  end if;

  hash := md5(jsonb_build_array(p.summary, p.service_category, p.suggested_steps, p.place_ids, p.estimated_cost)::text);
  if a.proposal_version <> p_version or a.payload_hash <> hash or c.status <> 'AWAITING_APPROVAL' then
    return jsonb_build_object('error','VERSION_CONFLICT');
  end if;
  if p_decision <> 'APPROVE' and coalesce(trim(p_note),'') = '' then return jsonb_build_object('error','NOTE_REQUIRED'); end if;
  if p_place is not null and not (p_place = any(p.place_ids)) then return jsonb_build_object('error','INVALID_PLACE'); end if;

  new_status := case p_decision when 'APPROVE' then 'APPROVED' when 'REJECT' then 'REJECTED' else 'REVISION_REQUESTED' end;
  next_complaint := case p_decision when 'APPROVE' then 'IN_PROGRESS' else 'TRIAGED' end;
  update public.approval_requests set status = new_status, decided_by = auth.uid(), decided_at = now(), decision_note = p_note where id = a.id;
  update public.maintenance_proposals set status = new_status where id = p.id;
  update public.complaints set status = next_complaint where id = c.id;
  update public.agent_runs set status = 'COMPLETED' where complaint_id = c.id and status = 'WAITING_APPROVAL';

  if p_decision = 'APPROVE' then
    insert into public.work_orders (proposal_id, complaint_id, property_id, room_id, service_category, selected_place_id)
    values (p.id, c.id, c.property_id, c.room_id, p.service_category, p_place) returning id into wo;
  end if;

  insert into public.complaint_events (complaint_id, actor_id, type, from_status, to_status, is_public)
  values (c.id, auth.uid(), 'DECISION_' || new_status, c.status, next_complaint, p_decision = 'APPROVE') returning id into ev;
  if p_decision = 'APPROVE' then
    insert into public.notifications (recipient_id, property_id, event_id, template_id, message, entity_type, entity_id)
    values (c.tenant_id, c.property_id, ev, 'contacting', 'Keluhan ' || c.code || ' sedang diproses, menghubungi teknisi', 'complaint', c.id);
  end if;
  insert into public.audit_logs (property_id, actor_type, actor_id, action, entity_type, entity_id, result, before, after)
  values (c.property_id, 'user', auth.uid(), 'approval.decide', 'approval', a.id, 'OK',
    jsonb_build_object('status','PENDING'), jsonb_build_object('status', new_status));
  return jsonb_build_object('status', new_status, 'workOrderId', wo, 'complaintId', c.id);
end $$;

revoke all on function public.submit_proposal(uuid) from public, anon, authenticated;
grant execute on function public.submit_proposal(uuid) to service_role;
revoke all on function public.decide_approval(uuid,text,int,text,text) from public, anon;
grant execute on function public.decide_approval(uuid,text,int,text,text) to authenticated;
