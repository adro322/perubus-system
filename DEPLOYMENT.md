# Deployment

## Local Docker Compose

From the repository root, in PowerShell:

```powershell
$env:COMPOSE_BAKE='false'
$env:DOCKER_BUILDKIT='0'
docker compose up --build
```

The two environment variables work around the BuildKit `exit code 135` seen on this Windows workstation. They apply only to that PowerShell session. Open `http://localhost:3000` and use `docker compose ps` to verify the services.

## Vercel frontend and Railway backend

Deploy the Vite frontend as a Vercel project with the project root set to `frontend`, build command `npm run build`, and output directory `dist`. The `frontend/vercel.json` rewrite supports client-side routes.

Deploy the Spring Boot backend on Railway from the same repository with the service root set to `backend` and its Dockerfile. Configure these Railway variables; do not commit their values:

- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`: production PostgreSQL/Supabase connection.
- `DECOLECTA_TOKEN`: provider token, if used.
- `FRONTEND_ORIGIN`: exact deployed Vercel origin, without a trailing slash.
- `PORT`: Railway-provided port; the application falls back to `8080`.
- `JPA_DDL_AUTO=validate`: use after confirming the production schema is prepared. Do not use Hibernate `update` as a production migration strategy.
- `SESSION_COOKIE_SECURE=true`.
- `SESSION_COOKIE_SAME_SITE=none` when the frontend and API use different Vercel/Railway hostnames. Cross-site cookies can be blocked by some browsers; test login in the target browsers. Custom frontend and API subdomains under the same registered domain are preferable when available.

In Vercel, set `VITE_API_URL` to the Railway backend origin (for example, `https://your-service.up.railway.app`, without `/api`), then redeploy the frontend. The frontend defaults to `http://localhost:8080` for local development.

The backend defaults to validating the schema outside Compose. Local Compose explicitly keeps Hibernate `update` for development; production must use reviewed SQL migrations and `validate`.

Never put database credentials or API tokens in Vite variables; Vite variables are included in browser assets.
