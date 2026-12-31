# Set up Phase 2

## 1. Supabase
1. Create a project at supabase.com/dashboard.
2. SQL Editor: for a brand-new Supabase project, open `database/000_full_setup.sql` from this repository, paste the entire file into one new Supabase SQL query, and run it once. It creates the full schema, RLS policies, editor/photo/music/sealing/delivery database objects and the private `capsule-photos` bucket. Do not run it again after success. The individual SQL files remain available for staged setups.
3. Copy `.env.example` to `.env.local`. Fill in the Project URL (Connect button) and the publishable key (Settings → API Keys). Never put a secret key in a `NEXT_PUBLIC_` variable.

## 2. Google OAuth
1. console.cloud.google.com: create a project, open **Google Auth Platform**, fill in Branding, set Audience to External and add yourself as a test user.
2. Clients → Create client → Web application.
   - Authorised JavaScript origin: `http://localhost:3000`
   - Authorised redirect URI: `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback` (Supabase shows it on the Google provider screen)
3. Supabase → Authentication → Sign In / Providers → Google: enable it and paste the client ID and secret.
4. Supabase → Authentication → URL Configuration: Site URL `http://localhost:3000`; Redirect URL `http://localhost:3000/auth/callback**`.

For production, add your Vercel domain to steps 2 and 4, set both env vars in Vercel, and publish the Google app.

## 3. Test
Run `npm install && npm run dev`.
1. Signed out: Create is disabled; `/dashboard` and `/create` send you to `/login`.
2. Cancel at Google: you see a "cancelled" message.
3. Sign in: you return to the page you wanted; the header shows your name.
4. Table Editor → `profiles` has your row.
5. `/create`: save a name. `/dashboard` shows it, and `capsules` has one `draft` row.
6. Restart the dev server and reload: the capsule is still there.
7. Rename it: the same row changes (one capsule per user).
8. Sign in with a second Google account (add it as a test user): it sees no capsule.
9. Log out: `/dashboard` redirects again.

## If something fails
- `redirect_uri_mismatch`: the Google redirect URI must be the Supabase one, not your app's.
- You land on `/?code=...`: the redirect URL in step 2.4 doesn't match your app's address.
- "permission denied for table": `rls-policies.sql` wasn't run.

## 4. Test the editor
1. Open `/create`, type anything: the bar shows Saving…, then All changes saved.
2. Reload: title, birth date, guesses, goals, journal and letter are all there.
3. Add and remove goals, reload: the list matches.
4. Pick a future birth date: saving stops with a message.
5. Go offline and type: an error appears and your text stays. Reconnect and press Save.
6. Close the tab right after typing: the browser warns you.
7. Set the row's `status` to `sealed` and `sealed_at` to now in Table Editor: `/create` sends you to the dashboard. Set both back afterwards.

## 5. Test photos
1. `/create/photos`: add several photos; each appears as a Polaroid and survives a reload.
2. Try a portrait phone photo (it should be upright), a PDF and a file over 15 MB (both refused).
3. Reorder and remove, then reload: the order holds.
4. Storage → `capsule-photos` is private; files sit in a folder named after your user ID.
5. A second account sees none of them.

## 6. YouTube song search
1. Run `database/004_music.sql` after `003_photos.sql`.
2. In Google Cloud, enable **YouTube Data API v3**, create an API key and restrict it to that API.
3. Set `YOUTUBE_API_KEY` in `.env.local` and in Vercel, then restart. Search has a daily quota; check yours under the API's Quotas page.

Test `/create/music`: search, pick, play, save, reload, swap the song, remove it. A sealed capsule redirects to the dashboard.

Before launch: the privacy page must say you use YouTube API Services and link Google's Privacy Policy. Refresh stored titles by video ID at delivery (30-day limit on stored API data).

## 7. Sealing
Run `database/005_sealing.sql` after `004_music.sql`. Test `/create/seal`: it needs a letter or journal entry and the tick box. Afterwards the dashboard shows the sealed tin, the `/create` pages redirect, and `delivery_jobs` has one `pending` row. Nothing sends it until email delivery is built.

To unseal a test capsule: delete its `delivery_jobs` row, then set `status` to `draft` and `sealed_at` to null.

Database tests (in-memory Postgres, no Supabase needed): `npm test`.

## 8. Delivery, admin and going live
1. Run `database/006_delivery.sql`.
2. In Resend, verify a sending domain and create an API key.
3. In Vercel set `SUPABASE_SECRET_KEY`, `CRON_SECRET` (long random text), `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAILS` and `CONTACT_EMAIL`, then redeploy.
4. `vercel.json` runs delivery daily at 19:00 UTC (from 00:30 IST). The Hobby plan allows once a day, at any point in that hour. One run sends for about 45 seconds. All capsules fall due together, so for many users run it more often (Pro, or an outside scheduler sending `Authorization: Bearer <CRON_SECRET>`) and check Resend's sending limits.
5. Test with your own capsule: set its job's `scheduled_at` to the past, then `curl -H "Authorization: Bearer YOUR_SECRET" https://YOUR-APP/api/cron/deliver`.
6. `/admin` opens only for Google accounts in `ADMIN_EMAILS`. Turn off Supabase's Email provider.
7. Publish the Google OAuth app.

## 9. Opening and deleting
`/open` shows a sealed capsule once its date has passed, even if the email didn't arrive. Account deletion (dashboard) needs `SUPABASE_SECRET_KEY`; test it with a spare account and confirm its folder in `capsule-photos` is gone. If a delivery fails, `ADMIN_EMAILS` get an alert.
