-- Run once in Supabase SQL Editor (already applied to the Knightfall project).
create extension if not exists pgcrypto;
create table if not exists public.chess_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  white_id uuid not null,
  black_id uuid,
  fen text not null,
  moves text[] not null default '{}',
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.chess_rooms enable row level security;
grant select, insert, update on public.chess_rooms to authenticated;
drop policy if exists "players can read their rooms" on public.chess_rooms;
create policy "players can read their rooms" on public.chess_rooms for select to authenticated using (auth.uid() = white_id or auth.uid() = black_id);
drop policy if exists "authenticated users create as white" on public.chess_rooms;
create policy "authenticated users create as white" on public.chess_rooms for insert to authenticated with check (auth.uid() = white_id and black_id is null);
drop policy if exists "players update their rooms" on public.chess_rooms;
create policy "players update their rooms" on public.chess_rooms for update to authenticated using (auth.uid() = white_id or auth.uid() = black_id) with check (auth.uid() = white_id or auth.uid() = black_id);
create or replace function public.join_chess_room(room_code text)
returns public.chess_rooms language plpgsql security invoker set search_path = '' as $$
declare r public.chess_rooms;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  update public.chess_rooms set black_id = auth.uid(), status = 'playing', updated_at = now()
  where code = upper(room_code) and black_id is null and white_id <> auth.uid() returning * into r;
  if r.id is null then raise exception 'Room not found, already full, or you are the host'; end if;
  return r;
end; $$;
grant execute on function public.join_chess_room(text) to authenticated;
alter publication supabase_realtime add table public.chess_rooms;
