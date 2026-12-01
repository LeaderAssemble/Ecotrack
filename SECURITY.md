# Security Policy

## Supported versions

EcoTrack is maintained on the latest `main` branch. Security fixes are generally applied to the newest release/deployment.

## Reporting a vulnerability

Please do not publicly disclose a vulnerability before it has been reviewed.

Report security issues privately through GitHub:

1. Open EcoTrack's **Security** tab.
2. Choose **Private vulnerability reporting** or **Report a vulnerability**.
3. Include a clear description, reproduction steps, affected component, impact, and suggested mitigation.

Please allow reasonable time for acknowledgement and remediation. Do not access, modify, or delete other users' data, disrupt the live service, or test beyond what is necessary to demonstrate the issue.

## Security guidance

- Never commit credentials, API keys, SMTP passwords, database URLs, session secrets, or `.env` files.
- Store secrets in GitHub Actions or deployment-provider secret managers.
- Keep dependencies and GitHub Actions pinned and current.
- Repository maintainers should enable branch protection, secret scanning, push protection, Dependabot alerts/updates, and two-factor authentication.
