# Study Planner

Plan, do and review your studying in one place. React, TypeScript, Zustand and Tailwind on the front end; Express and MongoDB on the back end.

## What it does

- **Dashboard:** what's due, today's tasks, study time, streak and schedule
- **Tasks:** due dates, subtasks, subjects, projects, tags, reminders, repeats, search and filters
- **Board:** drag tasks between To do, In progress and Done
- **Calendar:** plan by day, week or month, drag tasks onto it, and add classes that repeat every week or two
- **Exams:** a countdown, the chapters to study and how ready you are
- **Focus:** a Pomodoro timer, a stopwatch and a countdown, logged study time, weekly goals and streaks
- **Notes:** notes with links to learning resources
- **Statistics:** study time, finished tasks and progress, week by week
- **Settings:** profile, subjects and goals, classes, projects, timer lengths, notifications, theme, keyboard shortcuts, password and a backup to download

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

- Deleting offers Undo for 15 seconds. The server keeps a copy for a day, and MongoDB then removes it.
- On a touch screen, hold a card still for a moment to drag it.
- Press `?` to see the keyboard shortcuts. Settings can turn them off.
- Finishing a repeating task adds the next one. Reopening it takes that one away again.
- Reminders show while the app is open in a browser tab. There are no emails.
- The focus timer keeps going across pages and reloads. A forgotten stopwatch pauses after 12 hours.
- To leave out one class, such as on a holiday, click it in the calendar and skip that day.

## Checks

| Where | Command | What it does |
| --- | --- | --- |
| `server` | `npm test` | API tests, in a separate `study-planner-test` database |
| `server` | `npm run typecheck` | Type checks |
| `client` | `npm run build` | Type checks and builds |
| `client` | `npm run lint` | ESLint |
| `client` | `npm run test:browser` | Uses the app in a real browser, in a separate `study-planner-browser-test` database |

Both kinds of tests need MongoDB running. Before the first browser test, run `npx playwright install chromium` in `client`.

GitHub runs all of these on every push (`.github/workflows/checks.yml`).
