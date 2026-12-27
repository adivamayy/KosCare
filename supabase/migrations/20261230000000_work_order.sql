-- Work order: confirm / start / complete / cancel, dan konfirmasi tenant. Semua atomik.
create function public.work_order_action(p_wo uuid, p_action text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  w public.work_orders; c public.complaints; ev uuid;
  v_wo_status text; v_complaint text; v_note text; v_msg text; v_tpl text;
  v_at timestamptz;
begin
  select * into w from public.work_orders where id = p_wo for update;
  if not found or not private.owns_property(w.property_id) then return jsonb_build_object('error','NOT_FOUND'); end if;
  select * into c from public.complaints where id = w.complaint_id for update;
  v_complaint := c.status;

  if p_action = 'confirm' and w.status = 'PENDING_CONFIRMATION' then
    v_at := (p_data->>'scheduledAt')::timestamptz;
    if v_at is null or coalesce(trim(p_data->>'providerName'),'') = '' then
      return jsonb_build_object('error','VALIDATION_ERROR');
    end if;
    v_wo_status := 'SCHEDULED';
    update public.work_orders set status = v_wo_status, scheduled_at = v_at,
      provider_name = p_data->>'providerName', provider_contact = p_data->>'providerContact',
      confirmation_note = p_data->>'confirmationNote' where id = w.id;
    v_note := 'Dijadwalkan ' || to_char(v_at at time zone 'Asia/Jakarta','DD-MM-YYYY HH24:MI') || ' WIB';
    v_tpl := 'scheduled'; v_msg := 'Keluhan ' || c.code || ' dijadwalkan';
  elsif p_action = 'start' and w.status = 'SCHEDULED' then
    v_wo_status := 'IN_PROGRESS';
    update public.work_orders set status = v_wo_status where id = w.id;
    v_tpl := 'in_progress'; v_msg := 'Keluhan ' || c.code || ' sedang dikerjakan';
  elsif p_action = 'complete' and w.status = 'IN_PROGRESS' then
    if coalesce(trim(p_data->>'completionNote'),'') = '' then return jsonb_build_object('error','VALIDATION_ERROR'); end if;
    v_wo_status := 'COMPLETED'; v_complaint := 'AWAITING_CONFIRMATION';
    update public.work_orders set status = v_wo_status, completed_at = now(),
      completion_note = p_data->>'completionNote', actual_cost = (p_data->>'actualCost')::numeric where id = w.id;
    v_tpl := 'completed'; v_msg := 'Keluhan ' || c.code || ' selesai dikerjakan, mohon konfirmasi';
  elsif p_action = 'cancel' and w.status in ('PENDING_CONFIRMATION','SCHEDULED','IN_PROGRESS') then
    if coalesce(trim(p_data->>'reason'),'') = '' then return jsonb_build_object('error','VALIDATION_ERROR'); end if;
    v_wo_status := 'CANCELLED'; v_complaint := 'TRIAGED';
    update public.work_orders set status = v_wo_status where id = w.id;
    v_tpl := 'review'; v_msg := 'Keluhan ' || c.code || ' ditinjau ulang';
  else
    return jsonb_build_object('error','INVALID_STATE');
  end if;

  update public.complaints set status = v_complaint where id = c.id;
  insert into public.complaint_events (complaint_id, actor_id, type, from_status, to_status, public_note)
  values (c.id, auth.uid(), 'WORK_' || v_wo_status, c.status, v_complaint, v_note) returning id into ev;
  insert into public.notifications (recipient_id, property_id, event_id, template_id, message, entity_type, entity_id)
  values (c.tenant_id, c.property_id, ev, v_tpl, v_msg, 'complaint', c.id);
  insert into public.audit_logs (property_id, actor_type, actor_id, action, entity_type, entity_id, result, before, after)
  values (c.property_id, 'user', auth.uid(), 'work_order.' || p_action, 'work_order', w.id, 'OK',
    jsonb_build_object('status', w.status), jsonb_build_object('status', v_wo_status, 'data', p_data));
  return jsonb_build_object('id', w.id, 'status', v_wo_status, 'complaintStatus', v_complaint);
end $$;

create function public.confirm_resolution(p_complaint uuid, p_resolved boolean, p_note text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.complaints; ev uuid; v_owner uuid; v_next text;
begin
  select * into c from public.complaints where id = p_complaint for update;
  if not found or c.tenant_id is distinct from auth.uid() or not private.is_active_user() then
    return jsonb_build_object('error','NOT_FOUND');
  end if;
  if c.status = 'RESOLVED' and p_resolved then return jsonb_build_object('id', c.id, 'status', c.status); end if;
  if c.status <> 'AWAITING_CONFIRMATION' then return jsonb_build_object('error','INVALID_STATE'); end if;
  if not p_resolved and coalesce(trim(p_note),'') = '' then return jsonb_build_object('error','VALIDATION_ERROR'); end if;

  v_next := case when p_resolved then 'RESOLVED' else 'TRIAGED' end;
  update public.complaints set status = v_next,
    reopen_count = reopen_count + (case when p_resolved then 0 else 1 end) where id = c.id;
  insert into public.complaint_events (complaint_id, actor_id, type, from_status, to_status, public_note)
  values (c.id, auth.uid(), case when p_resolved then 'RESOLVED' else 'REOPENED' end, c.status, v_next, p_note)
  returning id into ev;
  select owner_id into v_owner from public.properties where id = c.property_id;
  insert into public.notifications (recipient_id, property_id, event_id, template_id, message, entity_type, entity_id)
  values (v_owner, c.property_id, ev, case when p_resolved then 'resolved' else 'reopened' end,
    'Keluhan ' || c.code || (case when p_resolved then ' selesai' else ' dibuka kembali' end), 'complaint', c.id);
  insert into public.audit_logs (property_id, actor_type, actor_id, action, entity_type, entity_id, result, before, after)
  values (c.property_id, 'user', auth.uid(), 'complaint.confirm', 'complaint', c.id, 'OK',
    jsonb_build_object('status', c.status), jsonb_build_object('status', v_next));
  return jsonb_build_object('id', c.id, 'status', v_next);
end $$;

revoke all on function public.work_order_action(uuid,text,jsonb) from public, anon;
revoke all on function public.confirm_resolution(uuid,boolean,text) from public, anon;
grant execute on function public.work_order_action(uuid,text,jsonb) to authenticated;
grant execute on function public.confirm_resolution(uuid,boolean,text) to authenticated;
