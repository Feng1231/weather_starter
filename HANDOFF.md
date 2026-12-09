# Weather Starter: Handoff

## Project

Weather Starter is a TypeScript full-stack app for tracking weather for locations in Singapore. The backend is Express with Drizzle ORM on Node's built-in SQLite. The frontend is React with Vite and Tailwind.

Remotes:

- `origin`: `https://github.com/AISG-AIAP/weather_starter.git`, branch `main`. The account `Feng1231` has read-only access here, so pushes are refused.
- `fork`: `https://github.com/Feng1231/weather_starter.git`, branch `main`. This is the push target for work from this machine.

## Current state

The delete-location feature is committed and pushed to the fork.

- Commit: `d236835` "feat: delete locations from sidebar cards", on `main`.
- Pushed to `fork/main`. Not on `origin`.

What it does: each location card in the sidebar has a cross button in its top right corner. Clicking it calls `DELETE /api/locations/:id`, removes the row, and refreshes the list. If the deleted location was selected, the selection falls to the first remaining location. The button is disabled and the card dims while the request runs.

Files in the commit:

- `backend/src/db.ts`: new `deleteLocation(id)` helper that returns `true` or `false`.
- `backend/src/routes/locations.ts`: `DELETE /locations/:locationId` route. It returns 204 on success and 404 for unknown or non-numeric ids.
- `backend/src/routes/locations.test.ts`: new test covering delete, the list after delete, and the 404 cases.
- `frontend/src/api.ts`: `deleteLocation` client call.
- `frontend/src/types.ts`: `remove` and `deletingId` added to `StoreValue`.
- `frontend/src/state/store.tsx`: `remove` action with its own pending state.
- `frontend/src/components/SidebarCard.tsx`: cross button in the top right, with `stopPropagation` so clicking it does not also select the card.
- `HANDOFF.md`: this file.

## Verification status

- `npm test` passes: 2 of 2 backend tests, including the delete case.
- `tsc --noEmit` passes for both the backend and the frontend.
- The delete button has not been checked in a browser. Run `npm run dev` and try deleting a card, including the selected one.

## Known issues

1. `frontend/tsconfig.tsbuildinfo` is an untracked build artifact. Do not commit it. Add it to `.gitignore` or delete it.
2. `package-lock.json` gets `"libc": [...]` lines removed by npm on Windows. This is a platform side effect. Do not commit it. Restore it with `git checkout -- package-lock.json` before committing.
3. Line endings: git is configured with `core.autocrlf=true` on this machine, and there is no `.gitattributes`. Running `git diff` may show every file as changed. Use `git diff --ignore-cr-at-eol` to see the real changes.

## Setting up on a new machine

Clone the fork (or `origin` for read access), then install and run:

```
git clone https://github.com/Feng1231/weather_starter.git
cd weather_starter
npm install
cp .env.example .env        # add WEATHER_API_KEY if you have one
npm test
npm run dev
```

The local database is `backend/weather.db`. It is ignored by git. `npm run reset` deletes it.

## Pushing future changes

Commit only the files you changed, not the lockfile or the build artifact. Then push to the fork:

```
git push fork main
```

Pushing to the AISG organisation repo needs write access to `AISG-AIAP/weather_starter`.

## Suggested next steps

- Check the delete button in the browser, including the last remaining location and a failed request.
- Consider a confirmation step before deleting, since deletion is permanent.
- Consider adding a frontend test for the delete flow.
