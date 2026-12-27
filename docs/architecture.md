# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Implementation order: **Data -> Logic -> Presentation**. Each tier keeps its responsibility and communicates through the existing API contracts.

- Presentation tier decision: Use React and Vite in `octofit-tracker/frontend/src` to display activities, teams, the leaderboard, and workout suggestions. Use the shared API client to call relative `/api` endpoints, which Vite proxies to the Express API on port `8000` (with `VITE_API_BASE_URL` available as an override). Each page will announce loading, show a meaningful empty state, and expose API failures as accessible errors. Verify the frontend with `npm test --prefix octofit-tracker/frontend` (including `tests/app.contract.test.tsx`) and `npm run build --prefix octofit-tracker/frontend`.
- Logic tier decision: Keep request handling in the Express routes and business rules in backend services. Validate requests and references before persistence, and return deliberate 4xx responses for invalid input.
- Data tier decision: Enforce required fields and model constraints in the Mongoose models. Preserve MongoDB on port `27017`, the API on port `8000`, and Vite on port `5173`.
- Activity tracking approach: Validate the submitted user and team IDs and confirm both records exist; store the submitted activity fields with computed points and an occurrence date.
- Team management approach: Require a name, retain the submitted name and mascot, and preserve the members array when creating and listing teams.
- Leaderboard approach: Aggregate activity points by team, order highest first, and return each team's name, total, and 1-based rank.
- Workout suggestions approach: Match the requested email to a user and recommend workouts based on their goal or recent activity, with an explanatory reason; return a 4xx for an unknown user.

### Baseline failures

- **Data tier:** `tests/data.contract.test.ts` has 4 failing validation tests (User, Team, Activity, and Workout required fields). The seed/idempotency test passes; keep that behavior intact.
- **Logic tier:** `tests/api.contract.test.ts` has 4 failing tests: activity and team validation return `501`, the leaderboard is empty, and workout suggestions do not follow the requested user's activity/goal.
- **Presentation tier:** `tests/app.contract.test.tsx` has 15 failing tests: API-backed content and per-page loading, empty, and accessible error states are missing.
- **Builds:** Both backend and frontend builds pass at baseline.

## Test plan

Run checks in implementation order; a failing contract test identifies behavior still missing in that tier, while a build failure indicates a type-check or production-build problem.

1. **After the Data stage:** Run `npm run test:data --prefix octofit-tracker/backend` and `npm run build --prefix octofit-tracker/backend`. The data tests must pass, including the existing seed/idempotency test.
2. **After the Logic stage:** Run `npm run test:data --prefix octofit-tracker/backend`, `npm run test:api --prefix octofit-tracker/backend`, and `npm run build --prefix octofit-tracker/backend`. This rechecks the data-tier behavior while verifying API contracts and backend compilation.
3. **After the Presentation stage:** Run `npm test --prefix octofit-tracker/frontend` and `npm run build --prefix octofit-tracker/frontend` to verify page behavior, accessibility states, types, and the production bundle.
4. **Final regression check:** Rerun all five commands above (data tests, API tests, frontend tests, backend build, and frontend build) after the complete implementation.
