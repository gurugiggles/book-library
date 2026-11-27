# Family Library

A lightweight web app where a parent builds a library of the books their child already owns and shares it by link, so gift-givers can skip duplicates. No accounts: a secret phrase unlocks editing.

## How it works
- One library per family, named by the family (e.g. "Mara & Sara's Library").
- Link = readable slug + short random ID (`/maras-library-k7x2m9`). The ID alone finds the library; the slug is cosmetic.
- Anyone with the link can view. Editing needs the secret phrase (hashed, case-insensitive, locks for 15 minutes after 5 wrong tries).
- One entry per book (no editions). Search uses Open Library.
- All database access happens on the server. The database has row-level security on with no public policies.

## Setup
1. **Database.** In Supabase: SQL Editor > New query > paste `supabase/schema.sql` > Run.
2. **Environment variables** (Vercel: Project Settings > Environment Variables; locally: `.env.local`). See `.env.example`.
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (secret, never commit or share)
   - `SESSION_SECRET` (long random string)
3. **Run locally:** `npm install && npm run dev`
4. **Deploy:** import this repo in Vercel, add the three variables, deploy.

## Not built yet
- Cover upload for hand-added books.
- Rate limiting on library creation.
- Post-MVP items (see the PRD).
