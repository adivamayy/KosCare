create function public.close_complaint(p_complaint uuid, p_action text, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.complaints; ev uuid; v_next text; v_note text; v_msg text;
begin
  select * into c from public.complaints where id = p_complaint for update;
  if not found or not private.owns_property(c.property_id) then
    return jsonb_build_object('error','NOT_FOUND');
  end if;
  if coalesce(char_length(trim(p_reason)), 0) not between 5 and 500 then
    return jsonb_build_object('error','VALIDATION_ERROR');
  end if;

  if p_action = 'reject' and c.status in ('SUBMITTED','TRIAGED') then
    v_next := 'REJECTED';
    v_note := 'Ditolak: ' || trim(p_reason);
    v_msg := 'Keluhan ' || c.code || ' ditolak';
  elsif p_action = 'close' and c.status = 'AWAITING_CONFIRMATION' then
    v_next := 'RESOLVED';
    v_note := 'Ditutup tanpa konfirmasi: ' || trim(p_reason);
    v_msg := 'Keluhan ' || c.code || ' ditutup oleh pemilik kos';
  else
    return jsonb_build_object('error','INVALID_STATE');
  end if;

  update public.complaints set status = v_next where id = c.id;
  update public.maintenance_proposals set status = 'REJECTED' where complaint_id = c.id and status = 'DRAFT';

  insert into public.complaint_events (complaint_id, actor_id, type, from_status, to_status, public_note)
  values (c.id, auth.uid(), upper(p_action), c.status, v_next, v_note) returning id into ev;
  insert into public.notifications (recipient_id, property_id, event_id, template_id, message, entity_type, entity_id)
  values (c.tenant_id, c.property_id, ev, p_action, v_msg, 'complaint', c.id);
  insert into public.audit_logs (property_id, actor_type, actor_id, action, entity_type, entity_id, result, before, after)
  values (c.property_id, 'user', auth.uid(), 'complaint.' || p_action, 'complaint', c.id, 'OK',
    jsonb_build_object('status', c.status), jsonb_build_object('status', v_next, 'reason', trim(p_reason)));
  return jsonb_build_object('id', c.id, 'status', v_next);
end $$;

revoke all on function public.close_complaint(uuid,text,text) from public, anon;
grant execute on function public.close_complaint(uuid,text,text) to authenticated;