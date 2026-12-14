# Secret storage

The standard for storing secrets, and how to check this project against it. Read it when asked to evaluate, review or audit the project. It sums up OWASP, the IETF, 12-Factor and the platforms' own guidance (sources at the end).

## What is a secret

- **A secret** lets whoever holds a copy act without signing in, read private data or spend money. Examples:
  - passwords, and database URLs that contain credentials;
  - private API keys and OAuth client secrets;
  - signing and encryption keys (JWT, session and app keys);
  - service-account files, SSH and deploy keys;
  - FTP and SMTP logins, and tokens inside webhook URLs.
- **Public by design:**
  - site and API URLs, OAuth client IDs and redirect URIs;
  - publishable keys: Stripe `pk_`, Supabase publishable/anon, Firebase web config, a Maps key restricted to the site's domain.

  A publishable key is safe only while the server enforces access: user tokens, row-level security, security rules, referrer and API restrictions. Check that it does.
- A key that identifies an app to its own API is public, because a browser can't prove which app it is. What protects the API is each user's sign-in.

## The rules

1. **Never in code, git history, or anything shipped to users.** Whoever gets one of these can read it: browser bundles, mobile and desktop apps, Docker images (`ENV`, `ARG`) and logs. A prefix, obfuscation or encryption in the client doesn't change that.
   - These reach the client: `VITE_`, `NEXT_PUBLIC_`, `REACT_APP_`, `EXPO_PUBLIC_`, `GATSBY_`, `PUBLIC_` (SvelteKit, Astro), Nuxt's `runtimeConfig.public`, Angular's `environment.ts`, and whatever a bundler's `define` inlines.
2. **Injected at deploy or run time, from one source of truth,** not copied by hand between machines.
3. **One secret per environment and per service.** Development never uses production values.
4. **Least privilege.** A database user has only the rights the app uses, and an API key only the scopes it calls.
5. **Rotatable.** Replacing a secret is a documented step. A leaked or scanner-found secret counts as compromised: revoke it and issue a new one.
6. **Scanned** at four points:
   - before commit, with a pre-commit hook;
   - on push, with push protection;
   - in CI;
   - in the build output, because a repository scan misses what exists only in a bundle.
7. **Never logged,** and access is audited where the platform allows.

## Where secrets live

From the minimum to the best. A project climbs the levels as it grows.

| Level | Where | Enough for |
|---|---|---|
| Local development | A gitignored `.env`, plus a committed `.env.example` that lists every variable with placeholders. Development credentials only | Every project, on laptops |
| Baseline production | CI secured (masked) variables, scoped to deployments and written to the server at deploy. Or the server's environment, or a `.env` outside the web root that only the app's user can read (`chmod 600`) | A small team, a few servers |
| Secrets manager | Vault, AWS Secrets Manager, Azure Key Vault, GCP Secret Manager, Doppler or Infisical. The app fetches secrets at start-up or the platform injects them, with access per service and an audit log | Several services or servers, a larger team, audits, automatic rotation |
| No long-lived secrets | The platform's workload identity (cloud IAM roles, managed identities), OIDC from CI to the cloud, short-lived database credentials | Best practice: no secret is created where the platform can vouch for the machine |

- **Encrypted in git** is the frameworks' alternative: Rails credentials, Laravel `env:encrypt`, dotenvx, SOPS, Sealed Secrets. The encrypted file is committed, and only its one key lives in CI or on the server.
- **Environment variables** are the accepted baseline, but they leak through process listings, child processes, crash dumps and logs.
  - Prefer mounted secret files (Docker and Kubernetes secrets) or fetching from a manager.
  - Kubernetes Secrets are stored unencrypted until encryption at rest is turned on.
- **The first secret.** Every chain ends at one of three things: a person signing in, the machine's identity, or one key guarded by the platform (CI secured variables, file permissions). Shrink it to one secret that is easy to replace, or to none.

## Browsers and apps

- The hop from the browser to the project's own backend is proven by the user signing in (a session cookie or a user token), or it is public. It is never proven by an app secret.
- A secret the client seems to need belongs on a server: the project's API, a backend-for-frontend, or a serverless function. For OAuth sign-in, the browser is a public client that uses PKCE and no client secret (RFC 10017, RFC 9700).
- A proxy that adds a key to every request becomes the key itself. It offers specific operations, checks the user and rate-limits.

## Evaluating the project

Report names, never values (see "Never"). To search for a value, read it from its file into a shell variable, so it never appears in a command or its output.

1. **Inventory.** List every env variable and config value, where the code reads it, and whether it is secret or public. Flag every secret that sits behind a client prefix or a `define`.
2. **Git.**
   - `.env*` and other secret files are ignored, and only templates are committed. The templates hold placeholders, not real values.
   - No secret file was ever committed: `git log --all --diff-filter=A --name-only -- '*.env*'`.
   - No secret value is in the history: `git log --all -S"$value" --oneline`.
   - Run Gitleaks or TruffleHog if one is installed. Don't install one without asking.
3. **Code and config.** Look for hard-coded keys, passwords and connection strings, with patterns such as `-----BEGIN`, `sk_live_`, `AKIA`, `password=`, `secret`, `token` and `://user:pass@`.
4. **Build output.** For anything shipped to a client, build it and search the output for each secret's value. That proves whether a secret ships.
5. **CI/CD.**
   - Secrets are secured or masked variables, scoped to deployments.
   - No secret is echoed (`set -x`, debug flags).
   - Deploys upload only the build output, never a `.env`.
6. **Runtime.**
   - A `.env` sits outside the web root.
   - Docker images carry no secret in `ENV` or `ARG`.
   - Production runs without debug mode, whose error pages print the environment.
   - Logs hold no secrets.
7. **Live, only with the user's agreement.** `/.env`, `/.git/config` and source maps aren't served.
8. **Report.** For each finding give its location (file and line, or URL), what an attacker could do with it, its severity and the fix.
   - A live secret the public can read is critical.
   - A secret in private git history needs rotating.
   - A missing scan or ignore rule is a gap to close.

## Never

- Print, log, write down or commit a secret value: not in a reply, a note, a memory file or a ticket. Say "found" or "not found", or give its length or a short hash.
- Use a found secret against a live service to see whether it works.
- Rotate or revoke a secret, or change CI variables or a server, yourself. Propose it; the user does it.

## Sources

- OWASP Secrets Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
- OWASP ASVS 5.0, V13.3.1 (a secrets manager; no secrets in source code or build artifacts): https://github.com/OWASP/ASVS
- The Twelve-Factor App, Config: https://12factor.net/config
- RFC 10017, OAuth 2.0 for Browser-Based Applications: https://datatracker.ietf.org/doc/rfc10017/
- RFC 9700, OAuth 2.0 Security Best Current Practice: https://datatracker.ietf.org/doc/html/rfc9700
- Microsoft Azure Well-Architected, application secrets: https://learn.microsoft.com/azure/well-architected/security/application-secrets
- UK HMRC, Handling secrets: https://engineering.hmrc.gov.uk/standards/handling-secrets
- Kubernetes, Good practices for Secrets: https://kubernetes.io/docs/concepts/security/secrets-good-practices/
- Vite, Env Variables and Modes: https://vite.dev/guide/env-and-mode
