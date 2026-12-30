# Amal Admin

## Browsing and reading

- **ফোল্ডার** shows only the current folder's items and immediate subfolders.
  Use the breadcrumb to go up. The new-item button preselects the open folder;
  at the top level, items start uncategorized.
- Use **⋮** to create, reorder, or remove folders at this level. Only empty
  folders can be deleted. **ক্যাটাগরি ব্যবস্থাপনা** lists the whole section for
  opening, editing, and moving categories.
- **পড়ার মোড** starts with the whole section, including uncategorized items.
  Filter by one or more branches, or choose **সব ক্যাটাগরি দেখুন** to reset.
  Tap a category, subcategory, or item header to toggle it. Expand/collapse
  all affects only the filtered lists. Open/closed states are saved locally.

## GitHub Pages

In the repository's **Settings → Pages**, set the build and deployment source to
**GitHub Actions**. Pushes to `main` then build, test, and deploy the app. The
workflow can also be started manually from the Actions tab.

The workflow configures the app's base path from the Pages site URL. Its
`404.html` serves the app for direct links and refreshes on client-side routes;
GitHub Pages still returns HTTP 404 for those requests.

## Keeping local data across updates

Updates on the same origin (scheme, hostname, and port) in the same browser
profile reuse the existing IndexedDB records and localStorage preferences.
If the app looks empty after moving to a different origin, open the old URL
in the original browser profile. If the records are still there, export a
backup from Settings and import it at the new URL. Backups cover categories
and items, not UI preferences. Clearing site data is not an app update and
cannot be undone without a backup.

For releases, keep the production origin, IndexedDB name, and localStorage keys
stable. Add versioned migrations for storage format changes instead of clearing
data, and keep the tests that open data written by previous versions.

## Google Sheets (optional)

1. In a Google Cloud project, enable the **Google Sheets API**. Configure the
   [OAuth consent screen and web client](https://developers.google.com/workspace/sheets/api/quickstart/js)
   with the `https://www.googleapis.com/auth/drive.file` scope. Add test users
   if the app is in testing.
2. Add the exact **Authorized JavaScript origins**, for example
   `http://localhost:5173` and `https://childrenofaqsa.github.io` (no repository
   path or trailing slash). Use the actual host if deploying on a custom domain.
3. Set `VITE_GOOGLE_CLIENT_ID` to the **web client ID** in `.env.local` for
   development and restart Vite. For Pages, set the same repository Actions
   **variable** and rebuild. This value is public; never supply a client secret.
   Without it, the app still supports local JSON backups.

In **Settings → গুগল শিট**, export creates a new spreadsheet in the selected
Google account. Import its URL or ID with the same account and OAuth app.
This is an on-demand transfer, not background sync. The Google sign-in script
loads only when opening a Sheets action. Tokens are not persisted.

### Editing the exported template

Keep the tab names, headers, existing IDs, and column order. Sort whole rows,
not individual columns. For new rows, choose stable unique IDs using ASCII
letters, digits, `_` or `-`, and set a non-negative integer `order`. Keep
dates and comma-separated lists as plain text.

- **Categories:** `section` is `amal`, `azkar` or `attoshuddhi`. Use `root`
  for a top-level `parentId`, otherwise a category ID in the same section.
- **Items:** set `categoryId` to a category ID or `root`, and fill in `name`
  and `flag`. Only `azkar` requires `count` (1–999999). For `repeat` use
  `daily` (blank `days`), `weekly` (e.g. `0,5`, Sunday = 0) or `monthly`
  (e.g. `1,15,31`). Optional `startDate` uses `YYYY-MM-DD`.
- **References:** use the owning `itemId`, `kind` (`quranRefs` or
  `hadithRefs`), a `label` and optional `text`.
- **Links:** use the owning `itemId` and an HTTP(S) `url`. Leave `referenceId`
  blank for an item link; otherwise use a reference ID from the same item.

The browser stores the original rows per spreadsheet for comparison. One-sided
edits merge automatically. For conflicting fields, choose app or sheet values
per item/category, or choose for all and override individual decisions. Without
the original snapshot, differences on matching records require review. Confirm
to apply the preview in one transaction; invalid data or local changes during
review block the import. Missing rows do not delete records. Sheets omit
soft-deleted records and sync metadata; keep JSON backups for full restores.
Resetting local data clears comparison snapshots, not files in Google Drive.
