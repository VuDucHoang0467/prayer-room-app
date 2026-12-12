create table public.users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null check (username = btrim(username) and length(username) between 1 and 40),
  created_at timestamptz not null default now()
);
create unique index users_folded on public.users (lower(username));

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  room_code text unique not null check (room_code ~ '^[A-Z0-9]{6}$'),
  title text not null check (length(title) between 1 and 90),
  description text check (length(description) <= 320),
  passcode text not null,
  created_by uuid not null references public.users(id),
  created_at timestamptz not null default now()
);
create index topics_creator on public.topics (created_by);

create table public.topic_members (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  user_id uuid not null references public.users(id),
  joined_at timestamptz not null default now(),
  unique(topic_id,user_id)
);
create index memberships_by_user on public.topic_members(user_id);

create table public.prayer_logs (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  user_id uuid not null references public.users(id),
  note text check (length(note) <= 240),
  created_at timestamptz not null default now(),
  foreign key (topic_id,user_id) references public.topic_members(topic_id,user_id) on delete cascade
);
create index prayers_recent on public.prayer_logs(topic_id,created_at desc);
create index prayers_member on public.prayer_logs(topic_id,user_id);
create index prayers_user on public.prayer_logs(user_id);

alter table public.users enable row level security;
alter table public.topics enable row level security;
alter table public.topic_members enable row level security;
alter table public.prayer_logs enable row level security;
revoke all on public.users, public.topics, public.topic_members, public.prayer_logs from public, anon, authenticated;
grant select, insert on public.users, public.topics, public.topic_members, public.prayer_logs to service_role;
grant update on public.users, public.topic_members to service_role;
alter publication supabase_realtime add table public.prayer_logs, public.topic_members;

-- Only a refresh signal is broadcast. Room data stays behind the server membership check.
create function public.signal_room() returns trigger language plpgsql set search_path = '' as $$
begin
  perform realtime.send('{}'::jsonb,'refresh','room:' || new.topic_id::text,false);
  return new;
end $$;
create trigger on_member after insert on public.topic_members for each row execute function public.signal_room();
create trigger on_prayer after insert on public.prayer_logs for each row execute function public.signal_room();

create function public.identify(p_name text) returns public.users language sql set search_path = '' as $$
  insert into public.users (username) values (p_name)
  on conflict (lower(username)) do update set username = users.username
  returning *;
$$;

create function public.create_room(p_code text,p_title text,p_description text,p_hash text,p_user uuid)
returns void language plpgsql set search_path = '' as $$
declare room_id uuid;
begin
  insert into public.topics(room_code,title,description,passcode,created_by)
  values(p_code,p_title,p_description,p_hash,p_user) returning id into room_id;
  insert into public.topic_members(topic_id,user_id) values(room_id,p_user);
end $$;

create function public.light_candle(p_code text,p_user uuid,p_note text)
returns boolean language plpgsql set search_path = '' as $$
declare room_id uuid;
begin
  select m.topic_id into room_id from public.topic_members m join public.topics t on t.id=m.topic_id
  where m.user_id=p_user and t.room_code=p_code for update of m;
  if room_id is null then return null; end if;
  if exists(select from public.prayer_logs where topic_id=room_id and user_id=p_user
            and created_at > clock_timestamp()-interval '3 seconds') then return false; end if;
  insert into public.prayer_logs(topic_id,user_id,note,created_at) values(room_id,p_user,p_note,clock_timestamp());
  return true;
end $$;

create function public.room_snapshot(p_code text,p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  with day_start as (
    select date_trunc('day',now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh' as midnight
  ), room as (
    select t.id,t.room_code,t.title,t.description
    from public.topics t join public.topic_members m on t.id=m.topic_id
    where t.room_code=p_code and m.user_id=p_user
  ), counts as (
    select u.id,u.username, count(l.id) as total,
      count(l.id) filter(where l.created_at >= d.midnight) as today
    from room r join public.topic_members m on m.topic_id=r.id
      join public.users u on u.id=m.user_id cross join day_start d
      left join public.prayer_logs l on l.topic_id=r.id and l.user_id=m.user_id
    group by u.id
  ), latest as (
    select l.id,u.username,l.note,l.created_at
    from room r join public.prayer_logs l on l.topic_id=r.id join public.users u on u.id=l.user_id
    order by l.created_at desc,l.id limit 20
  )
  select to_jsonb(r) || jsonb_build_object(
    'total',(select sum(total) from counts),
    'members',(select jsonb_agg(c order by total desc,today desc,username) from counts c),
    'logs',coalesce((select jsonb_agg(l order by created_at desc,id) from latest l),'[]'::jsonb),
    'resetMs',(select ceil(extract(epoch from (midnight+interval '24 hours'-now()))*1000) from day_start)
  ) from room r;
$$;

revoke execute on function public.signal_room(), public.identify(text), public.create_room(text,text,text,text,uuid),
  public.light_candle(text,uuid,text), public.room_snapshot(text,uuid) from public,anon,authenticated;
grant execute on function public.signal_room(), public.identify(text), public.create_room(text,text,text,text,uuid),
  public.light_candle(text,uuid,text), public.room_snapshot(text,uuid) to service_role;
