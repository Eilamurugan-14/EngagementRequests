# Release Notes Feature Handover

## Purpose

This document describes the release-notes feature as a standalone handover unit. Use it to review, test, or extract the feature without accidentally including unrelated request-audit work.

## Current repository state

- The current branch is `main`, and release-notes code is already present in its history.
- The feature has been changed across several commits; the latest `Improvements` commit also contains changes unrelated to release notes. Do not cherry-pick that whole commit if you need a release-notes-only delivery.
- The current uncommitted changes are unrelated to this feature:
  - `backend/controllers/requestController.js`
  - `backend/tests/requestAudit.test.js`
  - `frontend/src/components/RequestAuditHistory.jsx`

Keep those changes out of a release-notes handover or feature-only patch.

## Feature summary

Administrators can create, preview, edit, publish, and delete release notes. Employees can see the latest published note in a popup and browse published notes through the header notification menu.

The feature includes:

- An administration page and release-note grid.
- A shared preview used by the editor and employee-facing views.
- A latest-published-note popup and a header notification feed.
- Backend CRUD and publication endpoints.
- SQL Server storage in `XopsReleaseNotes`, with note content stored as JSON.

## Feature files

### Backend

- `backend/controllers/releaseNotesController.js` — query, create, update, delete, publish, and employee-facing retrieval logic.
- `backend/routes/releaseNotesRoutes.js` — release-notes API routes.
- `backend/server.js` — mounts the release-notes routes. This is a shared server entry point; preserve other route registrations.
- `backend/tests/releaseNotes.test.js` — focused tests for publication-content validation and date handling.

### Frontend

- `frontend/src/pages/ReleaseNotesAdmin.jsx` — administrator workflow.
- `frontend/src/pages/ReleaseNotesCenter.jsx` — release-notes center UI.
- `frontend/src/components/grids/ReleaseNotesGrid.jsx` — administration grid.
- `frontend/src/components/ReleaseNotePopup.jsx` — latest-note popup.
- `frontend/src/components/ReleaseNotePreview.jsx` — shared note renderer.
- `frontend/src/components/ReleaseNotePreviewDialog.jsx` — note preview dialog.
- `frontend/src/components/ReleaseNoteSection.jsx` — preview section rendering.
- `frontend/src/components/ReleaseNoteVideoDialog.jsx` and `ReleaseNoteDemoAction.jsx` — video/demo-related UI.
- `frontend/src/components/Header.jsx` — notification feed integration. Shared file; keep unrelated header changes.
- `frontend/src/components/Sidebar.jsx` — navigation integration. Shared file; keep unrelated navigation changes.
- `frontend/src/App.jsx` — route and popup integration. Shared file; keep unrelated application setup.
- `frontend/src/services/api.js` — API methods. Shared file; keep unrelated service changes.
- `frontend/src/utils/releaseNoteUtils.js` — release-note helpers.
- `frontend/src/styles/ReleaseNotesAdmin.css` — administration styling.

### Database and reference documentation

- `SQL Quries/ReleaseNotes.sql` — SQL Server table/setup script.
- `Release_Notes_Feature.md` — detailed behavior, API, storage format, and known limitations.

## API surface

Mounted under `/api/release-notes`:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/` | List notes for administration. |
| `POST` | `/` | Create a draft note. |
| `GET` | `/published` | List published notes newest publication first, with descending ID as a tie-breaker. |
| `GET` | `/latest-published` | Get the note with the newest `PublishedDate`, with descending ID as a tie-breaker. |
| `PUT` | `/:id` | Update a note. |
| `DELETE` | `/:id` | Delete a note. |
| `PATCH` | `/:id/publish` | Toggle publication status. |

## Segregating this feature for review or delivery

1. Agree with the lead on the target base branch/commit. The feature is already in `main`, so a new branch from current `main` will not produce a feature-only PR by itself.
2. Compare the target base with the release-notes implementation and select only release-notes changes.
3. Review shared files (`App.jsx`, `Header.jsx`, `Sidebar.jsx`, `api.js`, `server.js`, and broad test files) by diff hunk. Do not copy or stage unrelated changes just because they share a file.
4. Exclude the three uncommitted request-audit files listed above.
5. Do not cherry-pick the entire `Improvements` commit for a release-notes-only handover; it changes many unrelated areas. Confirm the final diff contains only the release-notes feature, its required integration points, and the agreed documentation/tests.
6. If the lead only needs ownership transfer rather than a separate PR, hand over this document and the existing implementation on `main`; no code extraction is required.

## Database caution

Review `SQL Quries/ReleaseNotes.sql` before running it in any shared or production database. It contains example insert/select statements and an `ALTER TABLE ... DROP COLUMN ContentJson` followed by re-adding that column. It is not safe to treat this script as a production migration without editing and approval.

## Known gaps to disclose

- The release-notes routes currently show no route-level authentication or administrator authorization.
- Delete retention uses the database `PublishedDate`. Published notes older than seven days cannot be deleted; missing, invalid, or future dates are blocked with an error until repaired.
- Audience choices are stored but do not currently filter which employees receive notes.
- “View Release History” does not navigate to a history page, and the Announcements tab is not implemented.
- Publishing updates both `PublishedDate` and the `publishedInfo` block in `ContentJson`; unpublishing leaves the previous dates in place. The grid and employee views currently display the JSON date, so confirm the intended source of truth and whether an unpublish should clear either date.
- Employee read/acknowledgement state is browser-local; it is not persisted per employee across devices.

See `Release_Notes_Feature.md` for the fuller behavior description and enhancement list.

## Verification before release

- Run the backend test suite from `backend` with `npm test`; confirm the release-notes tests pass.
- Run the frontend checks defined by the project and review any relevant accessibility coverage.
- Smoke-test the administrator flow: create draft, preview, edit, publish, and delete where allowed.
- Smoke-test the employee flow: latest-note popup, acknowledgement/dismissal, and published-note feed.
- Confirm the database schema is available in the target environment and use an approved, non-destructive migration.
- Report the exact checks run and any known gaps in the PR or handover message.
