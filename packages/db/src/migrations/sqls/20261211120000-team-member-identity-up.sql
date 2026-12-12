-- Snapshot each member's identity at the moment they create or join a team,
-- taken from their own verified session (JWT email + club profile). Lets the
-- admin dashboard list rosters without a cross-project Supabase lookup, and
-- makes the email (which lives only in Supabase auth.users) available at all.
-- Nullable: rows created before this migration have no snapshot.
ALTER TABLE team_members
  ADD COLUMN full_name text,
  ADD COLUMN wat_iam   text,
  ADD COLUMN email     text;
