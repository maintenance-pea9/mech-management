alter table public."User" enable row level security;
alter table public."Job" enable row level security;
alter table public."ProcurementItem" enable row level security;
alter table public."FieldTrip" enable row level security;
alter table public."DocTemplate" enable row level security;
alter table public."GeneratedDoc" enable row level security;
alter table public."AuditLog" enable row level security;

revoke all on table public."User" from anon, authenticated;
revoke all on table public."Job" from anon, authenticated;
revoke all on table public."ProcurementItem" from anon, authenticated;
revoke all on table public."FieldTrip" from anon, authenticated;
revoke all on table public."DocTemplate" from anon, authenticated;
revoke all on table public."GeneratedDoc" from anon, authenticated;
revoke all on table public."AuditLog" from anon, authenticated;

grant usage on schema public to authenticated;
grant select on table public."User" to authenticated;

drop policy if exists "Users can read own profile" on public."User";
create policy "Users can read own profile"
on public."User"
for select
to authenticated
using ((select auth.uid()) = "authUserId");
