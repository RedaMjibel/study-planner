# Study Planner

Plan study tasks in one place. React, TypeScript, Zustand and Tailwind on the front end; Express and MongoDB on the back end.

## Run it on your computer

You need Node.js 22 or newer, and MongoDB running locally.

In one terminal:

```
cd server
npm install
npm run dev
```

In a second terminal:

```
cd client
npm install
npm run dev
```

Then open http://localhost:5173.

The first `npm run dev` in `server` creates `server/.env` with a random `JWT_SECRET`. That file stays on your computer and is not committed. `server/.env.example` lists the settings.

## Accounts

- The first account registered receives any tasks created before accounts existed.
- Sessions last 7 days, in an httpOnly cookie. Changing the password signs out other devices.

## Checks

| Where | Command | What it does |
| --- | --- | --- |
| `server` | `npm test` | API tests, in a separate `study-planner-test` database |
| `server` | `npm run typecheck` | Type checks |
| `client` | `npm run build` | Type checks and builds |
| `client` | `npm run lint` | ESLint |
