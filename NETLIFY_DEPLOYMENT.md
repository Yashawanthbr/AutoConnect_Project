# Netlify Deployment

This repo now contains a direct-to-Netlify static app in `web/`.

## What deploys

- Netlify publish directory: `web`
- Config file: `netlify.toml`
- Static pages:
  - `/`
  - `/car/`
  - `/compare/`
  - `/wishlist/`
  - `/sell/`
  - `/dashboard/`
  - `/login/`
  - `/success/`
- Static assets:
  - `/assets/css/site.css`
  - `/assets/js/app.js`
  - `/assets/js/store.js`
  - `/assets/js/data.js`

## Current behavior

- Buyer profile is stored in browser `localStorage`
- Shortlist and compare selections are stored in browser `localStorage`
- Seller listing drafts are stored in browser `localStorage`
- Buyer inquiries are stored locally and also submitted through Netlify Forms
- Seller submissions are captured through Netlify Forms

## Netlify Forms used

- `lead-request`
- `seller-listing`

## Deploy steps

1. Push the repo to GitHub.
2. In Netlify, choose `Add new site` and import the repo.
3. Netlify will read `netlify.toml` automatically.
4. Confirm the publish directory is `web`.
5. Deploy the site.

## After first deploy

1. Open `Forms` in Netlify and make sure automatic form detection is enabled.
2. Confirm both forms are detected.
3. Test one submission from `/car/` and one from `/sell/`.
4. Update the site name or custom domain.
5. If you want analytics or real user auth later, add them as separate services instead of converting back to a server runtime.

## Important limitation

This version is Netlify-native because it is static-first. It does not run the Django backend in production on Netlify. If you need multi-user accounts, database-backed listings, moderation workflows, or persistent chat, the next clean upgrade is:

- Netlify frontend + Supabase backend, or
- keep Django and deploy it on a Python host such as Render
