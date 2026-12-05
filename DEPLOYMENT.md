# Deployment Notes

## Render-ready setup

This repository is now prepared for Render using the same production patterns described in Render's official Django deployment guide:

- `render.yaml` for one-click blueprint deployment
- `build.sh` for install, static collection, and migrations
- `requirements.txt` with PostgreSQL and WhiteNoise dependencies
- `.python-version` to pin the Python runtime

## Fastest deploy path

1. Push this repo to GitHub.
2. In Render, open `Blueprints`.
3. Create a new blueprint from this repository.
4. Render will provision:
   - one Python web service
   - one PostgreSQL database
5. After the first deploy, open the Render Shell and run:
   - `python manage.py createsuperuser`

## Environment behavior

The project now:

- turns `DEBUG` off automatically on Render unless you explicitly override it
- adds `RENDER_EXTERNAL_HOSTNAME` to `ALLOWED_HOSTS`
- adds `https://RENDER_EXTERNAL_HOSTNAME` to `CSRF_TRUSTED_ORIGINS`
- accepts `DATABASE_URL` for PostgreSQL, MySQL, or SQLite
- serves collected static files with WhiteNoise

## Important media note

User-uploaded car images are stored in `MEDIA_ROOT`.

Default:

- `MEDIA_ROOT=media`

On Render, the app filesystem is ephemeral by default. That means uploaded images can be lost on restart or redeploy unless you:

1. mount a persistent disk and set `MEDIA_ROOT` to that mounted path, or
2. move uploads to object storage such as S3 or Cloudinary

For a marketplace app, option 2 is the best long-term production setup.

## Local example env

See `.env.example`.

Typical production variables:

- `DJANGO_SECRET_KEY`
- `DJANGO_DEBUG=False`
- `DATABASE_URL`
- `SECURE_SSL_REDIRECT=True`
- `ENABLE_HSTS=True`
- `DB_CONN_MAX_AGE=600`

## Netlify note

This remains a Django server-rendered app, so Netlify is still not the right home for the full stack. Use Render for the backend deployment, or split the architecture so Netlify only hosts a separate frontend.
