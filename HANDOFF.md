# Weather Starter: Handoff

## Project

Weather Starter is a TypeScript full-stack app for tracking weather for locations in Singapore. The backend is Express with Drizzle ORM on Node's built-in SQLite. The frontend is React with Vite and Tailwind. The remote is `https://github.com/AISG-AIAP/weather_starter.git`, branch `main`.

## Current state

The delete-location feature is implemented but has not been committed or pushed.

What it does: each location card in the sidebar has a cross button in its top right corner. Clicking it calls `DELETE /api/locations/:id`, removes the row, and refreshes the list. If the deleted location was selected, the selection falls to the first remaining location. The button is disabled and the card dims while the request runs.

Files changed for this feature:

- `backend/src/db.ts`: new `deleteLocation(id)` helper that returns `true` or `false`.
- `backend/src/routes/locations.ts`: `DELETE /locations/:locationId` route. It returns 204 on success and 404 for unknown or non-numeric ids.
- `backend/src/routes/locations.test.ts`: new test covering delete, the list after delete, and the 404 cases.
- `frontend/src/api.ts`: `deleteLocation` client call.
- `frontend/src/types.ts`: `remove` and `deletingId` added to `StoreValue`.
- `frontend/src/state/store.tsx`: `remove` action with its own pending state.
- `frontend/src/components/SidebarCard.tsx`: cross button in the top right, with `stopPropagation` so clicking it does not also select the card.

## Verification status

- Frontend and backend TypeScript both pass `tsc --noEmit`.
- The backend test suite has not been run. Vitest failed in the previous environment because `node_modules` was installed on Windows and is missing the Linux rollup binary. Run `npm test` on the new machine first.
- The delete button has not been checked in a browser. Run `npm run dev` and try deleting a card, including the selected one.

## Known issues before committing

1. `package-lock.json` has 42 lines removed, all `"libc": [...]` entries on optional native packages. This looks like an npm version or platform side effect, not an intentional change. Do not commit it as part of the feature. Restore it with `git checkout -- package-lock.json` unless you want that change.
2. Most of the 48 modified files differ only in line endings (CRLF from Windows). Run `git diff --ignore-cr-at-eol` to see the real changes. Consider adding `* text=auto` to `.gitattributes` or setting `core.autocrlf=true` on the new machine so this stops happening.
3. `frontend/tsconfig.tsbuildinfo` is an untracked build artifact. Add it to `.gitignore` or delete it before committing.
4. The sandbox left a `.git/index.lock` that it could not remove. If a git command reports the lock, delete `.git/index.lock` on the new machine after confirming no git process is running.

## Setting up on the new machine

Clone the repo, then install and run:

```
git clone https://github.com/AISG-AIAP/weather_starter.git
cd weather_starter
npm install
cp .env.example .env        # add WEATHER_API_KEY if you have one
npm test
npm run dev
```

The local database is `backend/weather.db`. It is ignored by git. `npm run reset` deletes it.

## Committing and pushing the delete feature

Once the feature is verified, commit only the feature files, not the lockfile or line-ending noise:

```
git checkout -- package-lock.json
git add backend/src/db.ts backend/src/routes/locations.ts backend/src/routes/locations.test.ts \
        frontend/src/api.ts frontend/src/types.ts frontend/src/state/store.tsx \
        frontend/src/components/SidebarCard.tsx HANDOFF.md
git commit -m "feat: delete locations from sidebar cards"
git push origin main
```

If you want the work in a separate repository rather than on `main`, create a new repo, add it as a remote, and push a branch there instead. Pushing to the AISG organisation repo needs access to that GitHub organisation.

## Suggested next steps

- Run the test suite and fix any failures.
- Check the delete button in the browser, including the last remaining location and a failed request.
- Consider a confirmation step before deleting, since deletion is permanent.
- Consider adding a frontend test for the delete flow.
