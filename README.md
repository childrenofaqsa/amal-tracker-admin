# Amal Admin

## GitHub Pages

In the repository's **Settings → Pages**, set the build and deployment source to
**GitHub Actions**. Pushes to `main` then build, test, and deploy the app. The
workflow can also be started manually from the Actions tab.

The workflow configures the app's base path from the Pages site URL. Its
`404.html` serves the app for direct links and refreshes on client-side routes;
GitHub Pages still returns HTTP 404 for those requests.

Data is stored locally in the browser and is specific to the site's origin.
Deploying to a new Pages origin does not automatically transfer existing data.
