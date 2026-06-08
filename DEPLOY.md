# Deployment Guide — Wanna Zonke

## Prerequisites
1. A Supabase project (free tier works): https://supabase.com
2. Copy your Supabase project URL, anon key, and service role key

## Step 1 — Set up Supabase
1. Create project at supabase.com
2. Go to Settings → Database → Connection string (copy the URI)
3. Go to Settings → API → copy URL, anon key, service role key

## Step 2 — Run database migrations
```bash
# In the project root, after setting DATABASE_URL:
npx prisma db push
npx prisma db seed
```

## Step 3 — Deploy to Vercel (easiest)
```bash
npm install -g vercel
vercel login
vercel --prod
# Follow prompts, add env vars when asked
```

Or use the Vercel dashboard → New Project → Import Git Repository.

Required env vars:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
- DATABASE_URL
- DIRECT_URL
- NEXTAUTH_SECRET (run: openssl rand -base64 32)
- NEXTAUTH_URL (your Vercel URL e.g. https://wanna-zonke.vercel.app)

## Step 3 (alt) — Deploy to Railway
1. Push code to GitHub
2. railway.app → New Project → Deploy from GitHub repo
3. Add env vars in Railway dashboard
4. Railway auto-detects and deploys

## Step 3 (alt) — Deploy to Render
1. Push to GitHub
2. render.com → New → Web Service → connect repo
3. Render reads render.yaml automatically
4. Add secret env vars in Render dashboard

## Paynow Zimbabwe (production payments)
1. Register at paynow.co.zw
2. Create integration → copy Integration ID and Key
3. Add to env: PAYNOW_INTEGRATION_ID, PAYNOW_INTEGRATION_KEY
4. Set return/result URLs to your production domain
5. In production, uncomment Paynow SDK calls in api/wallet/deposit/route.ts

## Cron job (deadline resolution)
Vercel: already configured in vercel.json (runs hourly)
Railway/Render: set up an external cron (cron-job.org) hitting:
  POST https://your-domain.com/api/inquiries/resolve-deadlines
  Header: Authorization: Bearer YOUR_CRON_SECRET
