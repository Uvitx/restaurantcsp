begin;
drop policy publish_content on public.published;
create policy insert_publication on public.published for insert to authenticated
  with check ((select csp_private.my_role()) = 'admin');
create policy update_publication on public.published for update to authenticated
  using ((select csp_private.my_role()) = 'admin')
  with check ((select csp_private.my_role()) = 'admin');
commit;
