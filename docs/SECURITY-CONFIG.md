# EcoTrack Security Configuration

## Secret handling

- Never commit credentials, API keys, SMTP passwords, database URLs, session secrets, or `.env` files.
- Store runtime secrets in the deployment provider's secret manager and GitHub Actions secrets.
- Rotate any credential immediately if it has ever appeared in source, logs, screenshots, issues, or pull requests.

## Repository recommendations

- Enable Dependabot alerts and security updates.
- Enable secret scanning and push protection.
- Require pull-request reviews and status checks on `main`.
- Disallow force-pushes and branch deletion for `main`.
- Protect releases and restrict repository write access.
- Enable two-factor authentication for every maintainer account.
