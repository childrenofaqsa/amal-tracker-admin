# Amal Admin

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
