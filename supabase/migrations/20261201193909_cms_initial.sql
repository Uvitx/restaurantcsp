-- Ejecutar una vez en un proyecto Supabase dedicado y vacío.
begin;
create schema csp_private;
revoke all on schema csp_private from public;
grant usage on schema csp_private to authenticated;
create table public.members(id uuid primary key references auth.users on delete cascade,email text unique not null, role text not null check(role in ('admin','editor')));
create table public.drafts(key text primary key, body jsonb not null);
create table public.published(like public.drafts including all);
create table public.quotes(id uuid primary key default gen_random_uuid(), data jsonb not null,status text not null default 'Nueva' check(status in ('Nueva','En seguimiento','Cerrada')),created timestamptz not null default now(),fingerprint text not null);
create index quotes_source_created on public.quotes(fingerprint,created);
create index quotes_recent on public.quotes(created desc);
alter table public.members enable row level security;
alter table public.drafts enable row level security;
alter table public.published enable row level security;
alter table public.quotes enable row level security;
revoke all on public.members,public.drafts,public.published,public.quotes from public,anon,authenticated;
grant select on public.published to anon,authenticated;
grant select,insert,update on public.drafts,public.published to authenticated;
grant select on public.members,public.quotes to authenticated;
grant update(status) on public.quotes to authenticated;
create function csp_private.my_role() returns text language sql stable security definer set search_path='' as $$
 select role from public.members where id=(select auth.uid())
$$;
revoke all on function csp_private.my_role() from public,anon;
grant execute on function csp_private.my_role() to authenticated;
create policy team_access on public.members for select to authenticated using(id=(select auth.uid()) or (select csp_private.my_role())='admin');
create policy public_content on public.published for select to anon,authenticated using(true);
create policy publish_content on public.published for all to authenticated using((select csp_private.my_role())='admin') with check((select csp_private.my_role())='admin');
create policy edit_drafts on public.drafts for all to authenticated using((select csp_private.my_role()) in ('admin','editor')) with check((select csp_private.my_role()) in ('admin','editor'));
create policy read_quotes on public.quotes for select to authenticated using((select csp_private.my_role())='admin');
create policy manage_quotes on public.quotes for update to authenticated using((select csp_private.my_role())='admin') with check((select csp_private.my_role())='admin');
create function public.save_document(doc_key text,new_body jsonb,publish_now boolean) returns void language plpgsql security invoker set search_path='' as $$
begin
 insert into public.drafts values(doc_key,new_body) on conflict(key) do update set body=excluded.body;
 if publish_now then
 insert into public.published values(doc_key,new_body) on conflict(key) do update set body=excluded.body;
 end if;
end $$;
revoke all on function public.save_document from public,anon;
grant execute on function public.save_document to authenticated;
create function csp_private.update_member(target_email text,new_role text) returns void language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if auth.uid() is null or csp_private.my_role() is distinct from 'admin' then raise exception 'Acceso restringido';end if;
 select id into strict target from auth.users where lower(email)=lower(target_email);
 if target=auth.uid() then raise exception 'Acceso propio protegido';end if;
 if new_role='revocar' then delete from public.members where id=target;
 else insert into public.members values(target,lower(target_email),new_role) on conflict(id) do update set role=excluded.role,email=excluded.email;end if;
end $$;
create function public.set_member(target_email text,new_role text) returns void language sql security invoker set search_path='' as $$
 select csp_private.update_member(target_email,new_role)
$$;
revoke all on function csp_private.update_member,public.set_member from public,anon;
grant execute on function csp_private.update_member,public.set_member to authenticated;
grant select,insert on public.quotes to service_role;
create function public.accept_quote(payload jsonb,source_hash text) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(source_hash,0));
 if (select count(*) from public.quotes where fingerprint=source_hash and created>now()-interval '1 hour')>=4 then return false;end if;
 insert into public.quotes(data,fingerprint) values(payload,source_hash);
 return true;
end $$;
revoke all on function public.accept_quote from public,anon,authenticated;
grant execute on function public.accept_quote to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('cms-media','cms-media',false,3145728,array['image/jpeg','image/webp','image/png']);
create policy team_upload on storage.objects for insert to authenticated with check(bucket_id='cms-media' and (select csp_private.my_role()) in ('admin','editor'));
create policy team_media on storage.objects for select to authenticated using(bucket_id='cms-media' and (select csp_private.my_role()) in ('admin','editor'));
create policy published_media on storage.objects for select to anon,authenticated using(bucket_id='cms-media' and exists(select 1 from public.published p where p.body->'blocks' @> jsonb_build_array(jsonb_build_object('image','/media/'||storage.objects.name))));
commit;
