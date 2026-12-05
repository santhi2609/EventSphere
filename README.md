# EventSphere – Smart Event Planning Platform

Infosys Virtual Internship project. This package is based on the existing Milestone 3 application and the updated Milestone 4 Day 1 project. It preserves the existing management, registration/QR, budget, sponsorship, expense, vendor, notification and report modules.

## Milestone 4 additions in this package
- Live dashboard KPIs and existing event/registration/budget/category charts.
- Event performance reports with event/date filters, CSV export and browser PDF printing.
- Financial reports with CSV export and browser PDF printing.
- Resource utilization analytics: unused resources, utilization percentages and over-allocation warnings.
- Operational forecasting: upcoming event attendee estimates and venue capacity suggestions based on historical registration counts by category.
- Vendor performance statistics.
- Dockerfiles, Docker Compose, Nginx configuration and GitHub Actions build workflow.
- API documentation, architecture/database relationship diagrams, organizer guide and test plan.

## Run locally

Requirements: Node.js 20.19+ (Node 24 recommended), npm and PostgreSQL/Neon.

1. Keep your existing `.env` file in the project root. It must define `DATABASE_URL` and `JWT_SECRET`. If needed, copy `.env.example` to `.env` and fill in your own values. Never commit `.env`.
2. Install dependencies: `npm install`
3. Start backend in terminal 1: `npm run server`
4. Start frontend in terminal 2: `npm run dev`
5. Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## Build verification

```bash
npm ci
npm run build
```

## API response-time benchmark

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optionally `API_BASE_URL` and `BENCHMARK_RUNS` in your terminal environment, then run `npm run benchmark`. The script reports average and p95 response times for dashboard, reports and Milestone 4 analytics APIs. Credentials are read from environment variables and are not saved in the project.

## Docker

Set `DATABASE_URL` and `JWT_SECRET` in `.env`, then run:

```bash
docker compose up --build
```

Open `http://localhost:8080`. The frontend container proxies `/api` requests to the backend container. The Docker setup expects an externally reachable PostgreSQL/Neon database.

## Deployment

The GitHub Actions workflow builds the project on pushes and pull requests. To trigger Render deployments automatically after a push to `main`, add repository secrets named `RENDER_BACKEND_DEPLOY_HOOK` and `RENDER_FRONTEND_DEPLOY_HOOK` using the deploy-hook URLs from the respective Render services. The existing Render deployment URLs can continue to be used. For Render, configure the backend environment variables (`DATABASE_URL`, `JWT_SECRET`, `PORT`) and set the frontend `VITE_API_URL` to the backend API base URL ending in `/api`. Redeploy both services after pushing the updated source. Do not place database credentials or JWT secrets in frontend variables.

## Notes

- This package does not contain your `.env` file or any database credentials.
- PDF export uses the browser print dialog. Choose **Save as PDF**.
- Forecasts are estimates based on stored event and registration history. They are not machine-learning predictions.
- See `docs/TEST_PLAN.md`; fill in actual results after executing tests. The test plan intentionally does not claim tests were passed automatically.
