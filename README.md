# Elgendy Restaurant

Deployment configuration for the Elgendy Restaurant website.

## GitHub Pages

The Vite project is configured for the repository path `/elgendyrest/`, and the GitHub Actions workflow deploys the `dist` folder to GitHub Pages.

## Required setup

1. Add the application source files and `package.json` to the repository root.
2. In **Settings → Pages**, set the source to **GitHub Actions**.
3. In **Settings → Secrets and variables → Actions → Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

Use the corresponding values from your local `.env` file. Do not upload `.env` or any Supabase service-role key.

Expected site URL: https://mahmoudali96505.github.io/elgendyrest/

**Current status:** deployment workflow and Pages configuration are present. The application source itself has not yet been uploaded, so the deployment will not succeed until the source files are added.
