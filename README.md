# Reports Hub

Internal web app for your ops team. Manage clients, attach their Looker Studio dashboards (Meta Ads / Google Ads / GA4 / Custom), and view them all from one place — each team member logs in with their work email, no passwords to manage.

**Stack:** Next.js 15 (App Router) · Supabase (Postgres + Auth) · Tailwind CSS · Vercel hosting

---

## What you'll end up with

- A live site at `https://your-project.vercel.app` (or a custom domain like `reports.yourcompany.com`)
- Login via magic link — team members enter their email, get a link, click it, they're in. No passwords.
- Only invited users can log in. Public sign-ups disabled.
- All data stored in your Supabase Postgres DB, accessible only to logged-in users
- **Cost: $0** to start. ~$25/month when you want daily backups and guaranteed uptime.

---

## Prerequisites (create free accounts for all of these)

1. **GitHub** → [github.com](https://github.com) — to host the code
2. **Supabase** → [supabase.com](https://supabase.com) — database + auth
3. **Vercel** → [vercel.com](https://vercel.com) — hosting (sign up with GitHub for 1-click deploys)
4. **Node.js 20+** installed locally → [nodejs.org](https://nodejs.org) — only if you want to test locally before deploying (optional)

Total setup time: **~45 minutes** the first time.

---

## Part 1 — Supabase setup (15 min)

### 1.1 Create the project

1. Go to [supabase.com](https://supabase.com) → sign up → **New Project**
2. Name: `reports-hub` (or whatever)
3. Database password: generate a strong one and save it in your password manager (you won't need it day-to-day, but don't lose it)
4. Region: pick the one closest to your team (e.g., Mumbai for India)
5. Plan: **Free** — fine to start. You can upgrade to Pro ($25/mo) later without any migration.
6. Click **Create new project** and wait ~2 min for it to provision

### 1.2 Create the tables

1. In the Supabase dashboard, left sidebar → **SQL Editor** → **New query**
2. Open the file `supabase/schema.sql` from this project
3. Copy the entire contents, paste into the SQL editor
4. Click **Run**
5. You should see "Success. No rows returned" — this creates both tables with row-level-security policies

### 1.3 Configure authentication

1. Left sidebar → **Authentication** → **Providers**
2. Make sure **Email** is enabled (it is by default)
3. **Disable "Confirm email"** if you want one-tap login (recommended for internal tools) — or leave on if you want extra verification

### 1.4 Disable public sign-ups (important)

This stops strangers from signing up. Only users you manually invite can log in.

1. Left sidebar → **Authentication** → **Sign In / Providers** (or **URL Configuration** depending on dashboard version)
2. Look for **"Allow new users to sign up"** → turn it **OFF**

### 1.5 Invite your team

1. Left sidebar → **Authentication** → **Users** → **Add user** → **Send invitation**
2. Enter each team member's work email
3. They'll receive an email with a link — clicking it logs them in automatically

### 1.6 Grab your project credentials (you'll need them twice)

1. Left sidebar → **Project Settings** (gear icon) → **API**
2. Copy these two values and paste them somewhere temporarily:
   - **Project URL** → looks like `https://abcdefgh.supabase.co`
   - **anon public** key (under "Project API keys") → long string starting with `eyJ…`

---

## Part 2 — Push the code to GitHub (5 min)

### 2.1 Unzip this project and open a terminal in the folder

```bash
cd reports-hub
```

### 2.2 Create a new GitHub repo

1. Go to [github.com/new](https://github.com/new) → name it `reports-hub` → **Private** → **Create repository**
2. Don't initialize with a README — we already have one
3. Copy the commands GitHub shows you. They look like this:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/reports-hub.git
git push -u origin main
```

Run those commands in the project folder.

---

## Part 3 — Deploy to Vercel (10 min)

### 3.1 Import the project

1. Go to [vercel.com/new](https://vercel.com/new)
2. If you signed up with GitHub, your repos show up. Find `reports-hub` and click **Import**.
3. Framework preset should auto-detect as **Next.js**
4. Before clicking Deploy → expand **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase Project URL from step 1.6 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key from step 1.6 |

5. Click **Deploy**
6. Wait ~2 minutes. You'll get a URL like `https://reports-hub-xxx.vercel.app`.

### 3.2 Tell Supabase to accept logins from your Vercel URL

Supabase needs to know which domains to trust for auth redirects.

1. Supabase dashboard → **Authentication** → **URL Configuration**
2. **Site URL**: paste your Vercel URL (e.g., `https://reports-hub-xxx.vercel.app`)
3. **Redirect URLs**: add `https://reports-hub-xxx.vercel.app/auth/callback`
4. Click **Save**

### 3.3 Test it

1. Open your Vercel URL
2. You'll be redirected to `/login`
3. Enter a team member email (one you invited in step 1.5)
4. Check that inbox, click the magic link
5. You should land on the empty Reports Hub → click **New Client** and try adding one

If it works, you're live. 🎉

---

## Part 4 — Custom domain (optional, 5 min)

Nicer than a `.vercel.app` URL.

1. Vercel → your project → **Settings** → **Domains** → add `reports.yourcompany.com`
2. Vercel shows you the DNS record to add (usually a CNAME pointing to `cname.vercel-dns.com`)
3. Go to your domain registrar (GoDaddy, Namecheap, Cloudflare, etc.) → DNS settings → add that CNAME record
4. Wait 5–30 min for DNS to propagate
5. **Come back to Supabase** → Authentication → URL Configuration → update **Site URL** to `https://reports.yourcompany.com` and add `https://reports.yourcompany.com/auth/callback` to Redirect URLs

---

## Local development (optional)

If you want to run and tweak the code on your machine before pushing changes:

```bash
cd reports-hub
npm install
cp .env.local.example .env.local
# edit .env.local and paste your Supabase URL + anon key
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). For local logins to work, also add `http://localhost:3000/auth/callback` to the **Redirect URLs** list in Supabase.

Every `git push` to `main` auto-deploys to Vercel.

---

## Using the app

- **New Client** (sidebar) → enter name + optional notes
- Select the client → **Add Report** → paste the Looker Studio URL (either the regular view URL or the embed URL — the app converts automatically), pick the type (Meta Ads / Google Ads / GA4 / Custom), save
- Each report becomes a tab at the top of the client view
- The toolbar in the top-right of each embedded report has: refresh, copy URL, open in new tab, edit, delete, fullscreen
- **Search** the sidebar to find a client fast
- **Sign out** button is at the bottom of the sidebar

---

## Looker Studio setup checklist

For the iframe embed to actually render, each Looker Studio report needs:

1. **File → Share** → **"Anyone with the link — Viewer"**
2. **File → Embed report** → toggle **"Enable embedding"** on

If a report shows a blank frame or "sign in" prompt inside the iframe, one of those two settings is missing.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Magic link email never arrives | Check spam folder. Also verify the user exists in Supabase → Authentication → Users. |
| Click magic link → "Auth failed" | The Redirect URL in Supabase doesn't match your Vercel URL. Re-check step 3.2. |
| "Failed to save client" error in the app | Usually RLS. Re-run `supabase/schema.sql` — the policies didn't get created. |
| Looker Studio iframe is blank / shows login | Embedding isn't enabled on that Looker report, or it's not shared as "Anyone with the link". |
| Supabase project paused after inactivity | Free tier pauses after 7 days of no traffic. Go to Supabase dashboard → click **Restore**. Or upgrade to Pro ($25/mo) for no pausing. |
| Env var changes don't take effect | In Vercel, after editing env vars: **Deployments** → click the three dots on the latest → **Redeploy**. |

---

## Future enhancements you can ask Claude to add

- **Categories / tags** for clients (retainer vs project, by account manager)
- **Per-report notes** (e.g., "data refreshes Monday 6am")
- **Favorites / pinned clients**
- **Activity log** — who added/edited what
- **Real-time sync** — if a teammate adds a client, your view updates without refresh (Supabase Realtime, ~20 lines of code)
- **Role-based permissions** — viewers vs editors vs admins

---

## Project structure

```
reports-hub/
├── app/
│   ├── layout.js                  # Root HTML layout
│   ├── page.js                    # Home — server component, checks auth + loads data
│   ├── globals.css                # Tailwind
│   ├── login/page.js              # Magic link login UI
│   └── auth/
│       ├── callback/route.js      # Exchanges magic link code for session
│       └── signout/route.js       # Sign out
├── components/
│   └── ReportsHub.jsx             # Main UI (the whole client experience)
├── lib/supabase/
│   ├── client.js                  # Browser Supabase client
│   ├── server.js                  # Server Supabase client
│   └── middleware.js              # Session refresh helper
├── middleware.js                  # Guards all routes behind auth
├── supabase/schema.sql            # Database schema + RLS policies
├── package.json
├── next.config.mjs
├── tailwind.config.js
├── postcss.config.mjs
├── .env.local.example
├── .gitignore
└── README.md
```
