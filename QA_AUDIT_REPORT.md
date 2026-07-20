# SignalHire QA, Security, Performance, Accessibility, and Production Audit

Audit date: 2026-05-23

## Architecture

- Frontend: React 18, Vite, React Router, Recharts, Framer Motion, Tailwind/CSS.
- Backend: Express 4, Mongoose, JWT authentication, httpOnly cookie session transport.
- Database: MongoDB via `MONGO_URI` or `MONGODB_URI`; memory fallback for local/test mode.
- AI: Gemini/OpenAI service selection with fallback interview generation.
- Auth: email/password, Google OAuth, GitHub OAuth, reset-password flow, protected API middleware.
- Uploads: multer resume upload path with text/PDF parsing.
- Payments: none found.
- Realtime: no app WebSocket server found; OpenAI realtime token endpoint exists for future voice support.
- Deployment: npm workspaces; production client build; CI workflow added in `.github/workflows/ci.yml`.

## Verification Evidence

- `npm install`: completed.
- `npm audit --json`: 0 total vulnerabilities.
- `npm run lint`: passed.
- `npm run test`: passed 3/3 API tests.
- `npm run build`: passed with Vite production output.
- Runtime health: `/api/health` returned 200 with MongoDB connected and Gemini configured.
- Browser route audit: 12 public route checks and 16 authenticated route checks passed at mobile/desktop widths.
- Responsive sweep: `/auth` passed 320, 375, 425, 768, 1024, 1440, and 1920 px. Dashboard/history screenshots were captured at the same widths; authenticated route matrix passed at 375 and 1440 px after fixes.

## Fixed Critical Issues

| Severity | Issue | Root cause | Fix | Impact after fix |
| --- | --- | --- | --- | --- |
| Critical | Cookie/JWT auth mismatch and fragile session verification | JWT secret was captured before dotenv was reliably available | Middleware now resolves JWT secret at verification time and validates issuer | Protected routes/API sessions verify consistently |
| Critical | Token exposure risk | Client-side auth flow used local token storage and OAuth URL session handling | Moved auth to httpOnly cookies; removed token-in-URL flow | Reduces XSS/session leakage blast radius |
| Critical | NoSQL/prototype pollution payloads accepted | Request bodies were not recursively screened for `$`, `.`, `__proto__`, `constructor`, `prototype` keys | Added unsafe payload rejection middleware and API tests | Reduces injection and object-pollution risk |
| High | Arbitrary profile-field update | Profile update accepted broad request body fields | Whitelisted `name`, `preferredRole`, and `experienceLevel` | Reduces privilege/data tampering risk |

## Fixed High/Medium Issues

| Severity | Issue | Root cause | Fix | Impact after fix |
| --- | --- | --- | --- | --- |
| High | Dependency vulnerabilities | Vulnerable Vite/Monaco/DOMPurify dependency chain | Upgraded dependencies; removed Monaco editor usage | `npm audit` is clean |
| High | Interview page crash | Hook ordering/route-blocking usage caused runtime crash | Reordered hook usage and replaced blocker with beforeunload draft protection | Interview route loads without runtime errors |
| High | Mobile horizontal overflow | Shared buttons forced nowrap with dynamic text | Buttons/history rows now wrap and constrain width | 375px dashboard/history overflow fixed |
| Medium | Raw server errors could leak internals | Error handler returned raw 500 messages | Generic 500 responses and mapped upload errors | Lower sensitive-error exposure |
| Medium | Form accessibility gaps | Some fields lacked stable ids; tooltip button was nested inside labels | Added ids/names/htmlFor and separated interactive tooltip controls | Scanner found no unlabeled controls or nested interactive labels |
| Medium | Missing SEO/static basics | No local favicon/robots/sitemap/OG baseline | Added favicon, robots, sitemap, canonical, and social metadata | Better production crawl/share behavior |
| Medium | Missing automated coverage | No root test/lint CI gate | Added ESLint config, API tests, and CI workflow | Regression guardrails now exist |

## Security Report

Passed locally: auth validation, protected API rejection, unsafe payload rejection, httpOnly cookie usage, OAuth redirect origin allowlist, CORS allowlist, rate limiting presence, helmet security headers, upload file type/size enforcement, no exposed hardcoded production secrets found by source scan, no known npm vulnerabilities.

Residual risks: production must set strong `JWT_SECRET`, correct `CLIENT_ORIGIN`, HTTPS, secure cookies, SMTP/OAuth secrets, real Mongo backups, monitoring, and log retention. Browser-stored personal API key preference remains local-only and should not be used for regulated secrets.

## Performance Report

Production build passed. Largest chunks: app index about 386 kB raw / 128 kB gzip; Recharts categorical chart chunk about 366 kB raw / 98 kB gzip. Monaco removal reduced avoidable editor weight and removed the vulnerable transitive chain. API local health responded quickly; authenticated list calls in logs were generally sub-500 ms.

Residual risks: no production-scale load/stress run, CDN/compression verification, or Lighthouse lab score was possible in this local-only session. Chart library chunk remains the largest optimization target.

## Accessibility Report

Passed scanner checks: no missing image alt text, no unlabeled visible controls, no nested interactive labels, no route-level overflow, no browser runtime errors on audited routes. Labels and IDs were tightened on signup, setup, and profile forms.

Residual risks: full WCAG certification still needs a real screen-reader pass, keyboard-only walkthrough across all interactive flows, and color-contrast tooling such as axe/Lighthouse in a staging browser matrix.

## Production Readiness

Local critical/high issues found during this audit were fixed and re-tested. The app is substantially more production-ready for the locally verifiable scope.

Not yet fully certifiable for enterprise production: Safari/iOS testing, real email delivery, OAuth provider live callback verification, staging-domain HTTPS/cookie behavior, CDN/cache configuration, database backup/restore drills, monitoring/alerting, production load testing, and disaster recovery were not available in this local workspace.
