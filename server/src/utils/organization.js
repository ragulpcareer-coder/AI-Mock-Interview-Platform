// Basic organization scoping, derived automatically from email domain.
//
// This is NOT a full multi-tenant org model — it's a lightweight guardrail
// so a recruiter account can only see/override candidates who share their
// email domain, instead of any stranger's interview data. Real production
// use (companies with their own workspace, invited seats, etc.) needs a
// proper org/workspace model; this is the minimum viable version of "a
// recruiter can't see everyone's data."
//
// Known limitation: candidates and recruiters who both use a shared
// consumer domain (gmail.com, yahoo.com, outlook.com, etc.) will all be
// treated as the same "organization." This is acceptable for a demo/small
// pilot but should be replaced by real workspace membership before this
// is used with recruiters at scale.

const SHARED_CONSUMER_DOMAINS = new Set([
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
]);

export function deriveOrganization(email) {
  const domain = (email || "").split("@")[1]?.toLowerCase().trim();
  return domain || "unknown";
}

export function isSharedConsumerDomain(organization) {
  return SHARED_CONSUMER_DOMAINS.has(organization);
}
