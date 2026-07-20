# Security notes

This file documents security-relevant decisions that aren't self-evident
from the code, so they read as documented tradeoffs in a future audit
rather than oversights.

## Accepted risk: nodemailer advisory (GHSA-p6gq-j5cr-w38f)

`npm audit` reports one remaining high-severity advisory against
`nodemailer`: the message-level `raw` option can bypass
`disableFileAccess`/`disableUrlAccess` and enable arbitrary file read or
SSRF in the delivered message.

**This is not exploitable in this codebase.** The only caller,
`server/src/services/email.service.js`, builds a fixed `mailOptions` object
(`from`, `to`, `subject`, `text`, `html`) itself — it never accepts or
forwards a `raw` field from any request body, and `to` is always the
authenticated account's own validated email address, not arbitrary user
input. There is no code path that reaches the vulnerable option.

The available fix (`npm audit fix --force`) is a major version bump of
`nodemailer` that we chose not to force through, because this sandboxed
environment has no way to send a real SMTP message and verify the new
major version's transporter API didn't change in a way that silently
breaks password-reset emails in production. Re-evaluate this the next
time `email.service.js` changes, or when there's a real SMTP environment
available to verify an upgrade against.

## Recruiter/admin role model (organization scoping)

Recruiter and admin roles **cannot be self-selected at signup** — every
account starts as `candidate`. The only ways to become anything else are:

1. **Admin bootstrap**: an email listed in the `BOOTSTRAP_ADMIN_EMAILS`
   env var is granted `admin` automatically at registration or next login.
   This is server-side config, never user input.
2. **Admin-granted promotion**: `PATCH /api/auth/users/:userId/role`,
   gated to existing admins, lets an admin promote/demote any account.

Recruiter access to interview data is scoped by organization, derived
automatically from email domain (`utils/organization.js`):

- `admin` accounts can view/override any interview.
- `recruiter` accounts can only view/override interviews owned by
  candidates whose email shares their domain.
- `candidate` accounts can never view or override anyone else's data.

**Known limitation**: organization is domain-derived, not a real
workspace/tenant model. Two accounts on a shared consumer domain
(`gmail.com`, `yahoo.com`, etc.) are treated as the same "organization."
This is acceptable for a single-company pilot using a real company
domain, but must be replaced with genuine workspace membership (invited
seats, not domain matching) before onboarding multiple unrelated
companies or recruiters on free email providers.

## Public share links

`GET /api/interviews/public/:id` intentionally omits resume highlights,
job description text, and the internal user ID from its response — only
the interview transcript and scoring the candidate chose to share is
public, and only for interviews already marked `completed`.
