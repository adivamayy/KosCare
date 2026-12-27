-- KosCare: skema awal + RLS (PRD bab 16, dengan D-19: hasil AI di agent_runs.result)

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  role text not null check (role in ('owner','tenant')),
  full_name text not null,
  phone text,
  is_active boolean not null default true,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  name text not null,
  address text not null,
  latitude numeric(9,6) check (latitude between -90 and 90),
  longitude numeric(9,6) check (longitude between -180 and 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  number text not null,
  occupancy_status text check (occupancy_status in ('OCCUPIED','AVAILABLE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, number)
);

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id),
  property_id uuid not null references public.properties(id),
  room_id uuid not null references public.rooms(id),
  start_date date not null,
  end_date date,
  status text not null default 'ACTIVE' check (status in ('ACTIVE','ENDED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index on public.tenants (profile_id) where status = 'ACTIVE';

create sequence public.complaint_code_seq;
create sequence public.wo_number_seq;

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('KC-' || lpad(nextval('public.complaint_code_seq')::text, 4, '0')),
  property_id uuid not null references public.properties(id),
  room_id uuid not null references public.rooms(id),
  tenant_id uuid not null references public.profiles(id),
  area_label text,
  title text not null check (char_length(title) between 5 and 80),
  description text not null check (char_length(description) between 10 and 1000),
  tenant_category text not null check (tenant_category in ('AC','ELECTRICAL','PLUMBING','BUILDING_FURNITURE','CLEANLINESS','INTERNET','OTHER')),
  final_category text check (final_category in ('AC','ELECTRICAL','PLUMBING','BUILDING_FURNITURE','CLEANLINESS','INTERNET','OTHER')),
  final_urgency text check (final_urgency in ('LOW','MEDIUM','HIGH','EMERGENCY')),
  safety_flag boolean not null default false,
  status text not null default 'SUBMITTED' check (status in ('SUBMITTED','TRIAGED','AWAITING_APPROVAL','IN_PROGRESS','AWAITING_CONFIRMATION','RESOLVED','DUPLICATE','REJECTED')),
  duplicate_of uuid references public.complaints(id),
  reopen_count int not null default 0,
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, idempotency_key)
);

create table public.complaint_attachments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id),
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp')),
  size_bytes int not null check (size_bytes between 1 and 5242880),
  created_at timestamptz not null default now()
);

create table public.complaint_events (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id),
  actor_id uuid references public.profiles(id),
  type text not null,
  from_status text,
  to_status text,
  public_note text,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  complaint_id uuid references public.complaints(id),
  parent_run_id uuid references public.agent_runs(id),
  requested_by uuid references public.profiles(id),
  trigger text not null,
  instruction text check (char_length(instruction) <= 500),
  status text not null default 'QUEUED' check (status in ('QUEUED','RUNNING','WAITING_APPROVAL','COMPLETED','NEEDS_HUMAN','FAILED')),
  plan jsonb,
  result jsonb,
  error_code text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index on public.agent_runs (complaint_id) where status in ('QUEUED','RUNNING');

create table public.agent_steps (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.agent_runs(id),
  seq int not null,
  tool_name text not null,
  input_redacted jsonb not null,
  output_redacted jsonb,
  status text not null,
  duration_ms int,
  created_at timestamptz not null default now(),
  unique (run_id, seq)
);

create table public.maintenance_proposals (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id),
  property_id uuid not null references public.properties(id),
  agent_run_id uuid references public.agent_runs(id),
  version int not null default 1,
  summary text not null,
  service_category text not null,
  evidence jsonb not null default '[]',
  suggested_steps jsonb not null default '[]',
  place_ids text[] not null default '{}',
  missing_info jsonb not null default '[]',
  estimated_cost numeric(12,2),
  cost_source text,
  status text not null default 'DRAFT' check (status in ('DRAFT','PENDING_APPROVAL','APPROVED','REJECTED','REVISION_REQUESTED','EXPIRED','SUPERSEDED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (complaint_id, version),
  check (estimated_cost is null or cost_source is not null)
);
create unique index on public.maintenance_proposals (complaint_id) where status in ('DRAFT','PENDING_APPROVAL');

create table public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.maintenance_proposals(id),
  property_id uuid not null references public.properties(id),
  proposal_version int not null,
  payload_hash text not null,
  status text not null default 'PENDING' check (status in ('PENDING','APPROVED','REJECTED','REVISION_REQUESTED','EXPIRED','CANCELLED')),
  expires_at timestamptz not null default (now() + interval '72 hours'),
  decided_by uuid references public.profiles(id),
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index on public.approval_requests (proposal_id) where status = 'PENDING';

create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  wo_number text not null unique default ('WO-' || to_char(now() at time zone 'Asia/Jakarta','YYYY') || '-' || lpad(nextval('public.wo_number_seq')::text, 4, '0')),
  proposal_id uuid not null unique references public.maintenance_proposals(id),
  complaint_id uuid not null references public.complaints(id),
  property_id uuid not null references public.properties(id),
  room_id uuid not null references public.rooms(id),
  service_category text not null,
  selected_place_id text,
  provider_name text,
  provider_contact text,
  confirmation_note text,
  scheduled_at timestamptz,
  status text not null default 'PENDING_CONFIRMATION' check (status in ('PENDING_CONFIRMATION','SCHEDULED','IN_PROGRESS','COMPLETED','CANCELLED')),
  completion_note text,
  actual_cost numeric(12,2) check (actual_cost >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'SCHEDULED' or scheduled_at is not null)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id),
  property_id uuid not null references public.properties(id),
  event_id uuid not null,
  template_id text not null,
  message text not null,
  entity_type text not null,
  entity_id uuid not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (recipient_id, event_id)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  actor_type text not null check (actor_type in ('user','agent','system')),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  result text not null,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

-- Index
create index on public.profiles (role);
create index on public.properties (owner_id);
create index on public.tenants (room_id, status);
create index on public.complaints (property_id, status);
create index on public.complaints (room_id, created_at);
create index on public.complaints (tenant_id);
create index on public.complaint_attachments (complaint_id);
create index on public.complaint_events (complaint_id, created_at);
create index on public.agent_runs (property_id, created_at);
create index on public.maintenance_proposals (property_id, status);
create index on public.approval_requests (property_id, status);
create index on public.work_orders (property_id, status);
create index on public.notifications (recipient_id, read_at);
create index on public.audit_logs (property_id, created_at);

-- updated_at otomatis
create function public.set_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','properties','rooms','tenants','complaints','agent_runs','maintenance_proposals','approval_requests','work_orders'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- Append-only
create function public.block_change() returns trigger language plpgsql set search_path = '' as $$
begin raise exception '% bersifat append-only', tg_table_name; end $$;

create trigger append_only before update or delete on public.audit_logs for each row execute function public.block_change();
create trigger append_only before update or delete on public.complaint_events for each row execute function public.block_change();

-- Helper RLS (schema private supaya tidak bisa dipanggil lewat API)
create schema private;

create function private.is_active_user() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_active and not must_change_password)
$$;

create function private.owns_property(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_active_user() and exists (select 1 from public.properties where id = p and owner_id = auth.uid())
$$;

create function private.lives_in(p uuid, r uuid default null) returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_active_user() and exists (
    select 1 from public.tenants
    where profile_id = auth.uid() and status = 'ACTIVE' and property_id = p and (r is null or room_id = r))
$$;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

-- RLS: browser hanya boleh SELECT; semua tulis lewat server
do $$
declare t text;
begin
  foreach t in array array['profiles','properties','rooms','tenants','complaints','complaint_attachments','complaint_events','agent_runs','agent_steps','maintenance_proposals','approval_requests','work_orders','notifications','audit_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
grant usage on sequence public.complaint_code_seq, public.wo_number_seq to service_role;

create policy read on public.profiles for select to authenticated using (
  id = auth.uid() or exists (select 1 from public.tenants t where t.profile_id = profiles.id and private.owns_property(t.property_id)));
create policy read on public.properties for select to authenticated using (
  private.owns_property(id) or private.lives_in(id));
create policy read on public.rooms for select to authenticated using (
  private.owns_property(property_id) or private.lives_in(property_id, id));
create policy read on public.tenants for select to authenticated using (
  private.owns_property(property_id) or (profile_id = auth.uid() and private.is_active_user()));
create policy read on public.complaints for select to authenticated using (
  private.owns_property(property_id) or (tenant_id = auth.uid() and private.is_active_user()));
create policy read on public.complaint_attachments for select to authenticated using (
  exists (select 1 from public.complaints c where c.id = complaint_id));
create policy read on public.complaint_events for select to authenticated using (
  exists (select 1 from public.complaints c where c.id = complaint_id
          and (is_public or private.owns_property(c.property_id))));
create policy read on public.agent_runs for select to authenticated using (private.owns_property(property_id));
create policy read on public.agent_steps for select to authenticated using (
  exists (select 1 from public.agent_runs r where r.id = run_id));
create policy read on public.maintenance_proposals for select to authenticated using (private.owns_property(property_id));
create policy read on public.approval_requests for select to authenticated using (private.owns_property(property_id));
create policy read on public.work_orders for select to authenticated using (private.owns_property(property_id));
create policy read on public.audit_logs for select to authenticated using (private.owns_property(property_id));
create policy read on public.notifications for select to authenticated using (
  recipient_id = auth.uid() and private.is_active_user());

-- Bucket foto (privat)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('complaint-photos', 'complaint-photos', false, 5242880, array['image/jpeg','image/png','image/webp']);
