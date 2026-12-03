# Elgendy Restaurant

Source code for the Elgendy Restaurant website.

## GitHub Pages

This project is configured to deploy from the `main` branch using GitHub Actions.

Before the first deployment:
1. Open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
2. Under **Settings → Secrets and variables → Actions → Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

The values should come from the project's local `.env` file. Never commit `.env` or service-role keys.

The expected public URL is https://mahmoudali96505.github.io/elgendyrest/.
