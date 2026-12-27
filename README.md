# Study Planner

Plan, do and review your studying in one place. React, TypeScript, Zustand and Tailwind on the front end; Express and MongoDB on the back end.

## What it does

- **Dashboard:** what's due, today's tasks, study time, streak and schedule
- **Tasks:** due dates, subtasks, subjects, projects, tags, reminders, repeats, search and filters
- **Board:** drag tasks between To do, In progress and Done
- **Calendar:** plan by day, week or month, and drag tasks onto it
- **Focus:** a Pomodoro timer, logged study time, weekly goals and streaks
- **Notes:** notes with links to learning resources
- **Statistics:** study time, finished tasks and progress, week by week
- **Settings:** profile, subjects and goals, projects, timer lengths, notifications, theme and password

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

## Good to know

- Finishing a repeating task adds the next one. Reopening it takes that one away again.
- Reminders show while the app is open in a browser tab. There are no emails.
- The focus timer keeps going across pages and reloads.

## Checks

| Where | Command | What it does |
| --- | --- | --- |
| `server` | `npm test` | API tests, in a separate `study-planner-test` database |
| `server` | `npm run typecheck` | Type checks |
| `client` | `npm run build` | Type checks and builds |
| `client` | `npm run lint` | ESLint |
