# Knightfall 3D Chess

A multiplayer 3D chess room built with Next.js, React Three Fiber, chess.js and Supabase Realtime.

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. In Supabase Authentication, enable Anonymous Sign-Ins.
4. Run `supabase/schema.sql` in the Supabase SQL Editor.
5. Run `npm run dev`.

## Deployment

Connect this repository to the Vercel project `knightfall-3d-chess`. Configure the two public Supabase environment variables in Vercel.

## Security note

This is an MVP. Before public production use, move move-submission validation to a trusted server-side RPC, tighten row-level security, and add rate limiting and room expiry.
