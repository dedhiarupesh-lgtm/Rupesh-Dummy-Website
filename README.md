# Rupesh Dummy Website

Full-stack tourism agency storefront, day-by-day itinerary explorer, booking engine, and authenticated admin portal powered by Node.js, Express, and built-in SQLite (`node:sqlite`).

## Local Development

```bash
npm install
npm start
```

- Storefront: http://localhost:3000
- Admin Dashboard: http://localhost:3000/admin
- Default Admin Credentials: `admin@promenadetales.com` / `Promenade2026!` (override before first boot with `ADMIN_SEED_PASSWORD`)

## Deploy to Render (Free / Blueprint)

1. Create a GitHub repository and push this folder (`Promenade Tales`).
2. In the [Render Dashboard](https://dashboard.render.com), click **New +** -> **Blueprint** (or **Web Service** -> **Docker**).
3. Connect your GitHub repository. Render will automatically detect `render.yaml` and `Dockerfile`.
4. Before deploying (recommended), change `ADMIN_SEED_PASSWORD` in Render's Environment Variables to a strong password of your choice.
5. *(Optional for permanent booking storage across redeploys)* Attach a Render **Persistent Disk** mounted at `/app/data` (requires a paid Render plan; on the Free plan, SQLite resets when the container restarts/redeploys).

## Deploy to Railway

1. Push this folder to GitHub (or use the Railway CLI).
2. In [Railway](https://railway.com), click **New Project** -> **Deploy from GitHub repo**.
3. Railway automatically detects `Dockerfile` and `railway.json`.
4. Set environment variables:
   - `ADMIN_SEED_PASSWORD` = your chosen admin password
   - `DB_PATH` = `/app/data/promenade.db`
5. Attach a Railway **Volume** mounted at `/app/data` so your bookings and packages persist across redeploys.
6. Generate a public domain under **Settings -> Networking -> Generate Domain**.
