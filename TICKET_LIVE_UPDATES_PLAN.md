# Plan: Automatic ticket updates

## Goal and scope

- [ ] Show new tickets to supporters and admins without a manual page refresh.
- [ ] Show ticket status changes, including resolutions, to the reporter without a manual page refresh.
- [ ] Update other visible ticket changes, including assignment and reopening, using the same mechanism.
- [ ] Keep existing authorization, filters, pagination, language, and in-progress edits intact.
- [ ] Aim to stay within free-tier allowances; do not promise $0 or uninterrupted service.

Updates are near-real-time, not instantaneous. While the relevant page is visible and the connection is healthy, check every **15 seconds for staff** and **60 seconds for reporters**. A change can take longer to appear during a failed request, network delay, background tab, or service outage.

## 1. Confirm deployment constraints

- [ ] Confirm the actual Vercel and Neon plans, current usage, deployment configuration, and remaining allowances without exposing credentials.
- [ ] Confirm that the intended workplace use is eligible for the selected Vercel plan. Its [Hobby terms](https://vercel.com/legal/terms#hobby-plan) restrict use to personal or non-commercial purposes.
- [ ] Record an operational baseline for function invocations, CPU, bandwidth, and Neon compute hours. Check the current [Vercel Hobby limits](https://vercel.com/docs/plans/hobby) and [Neon plan limits](https://neon.com/docs/introduction/plans).
- [ ] Confirm an owner will monitor usage and decide what to do if a limit is approached. Free-tier limits can result in service interruption; paid plans may incur charges.

## 2. Implement reliable change detection

- [ ] Read the installed Next.js documentation for route handlers, caching, and client refresh before writing code.
- [ ] Add an authenticated, non-cacheable, lightweight change-check endpoint. Derive the user and role from the existing server-side authorization helpers; never trust a client-supplied user ID or role.
- [ ] Return only an opaque revision for the authorized scope: all tickets for staff, only the signed-in reporter's tickets for reporters. Do not return ticket data or another reporter's activity.
- [ ] Use durable, monotonic revisions updated **in the same database transaction** as the relevant ticket change. A staff-wide revision and per-reporter revisions are one suitable design. Handle concurrent updates, rollbacks, initial values, and serialization safely; do not rely solely on maximum timestamps or ticket counts.
- [ ] Cover creation, assignment/takeover, start, resolution, closure, reopening, reporter edits, and attachment changes. Audit all mutation paths in `src/server/tickets.ts` and `src/server/ticket-reporter.ts`, including updates that currently run outside a transaction. Identify any supported imports or administrative writes that also need to update the revision.
- [ ] Establish the page's initial revision before reading the displayed data, or use an equally race-safe approach, so a change during initial rendering or refresh is not missed. A failed refresh must not acknowledge an unseen revision.
- [ ] Add any required Prisma migration and indexes; document deployment and rollback considerations.

## 3. Add visibility-aware polling

- [ ] Add a small client component to the staff dashboard and ticket list, and to the reporter dashboard and ticket detail page. Do not poll from unrelated pages, ticket creation, or resolution forms.
- [ ] Check on the agreed 15-second staff and 60-second reporter intervals only while the page is visible. Stop timers and abort or ignore stale requests on navigation or unmount.
- [ ] Check promptly when the tab becomes visible again or connectivity returns. Avoid overlapping requests, timer duplication, and unnecessary immediate checks on initial render.
- [ ] Refresh the displayed server data only after detecting a change. Preserve the current URL, filters, sort order, pagination, scroll position, and client state.
- [ ] Protect unsaved edits and submissions on the ticket detail page: defer disruptive refreshes while editing or submitting, then apply pending changes safely. Do not overwrite or discard user input.
- [ ] Handle expired sessions, authorization failures, offline conditions, and server errors explicitly. Retry transient failures with bounded backoff; do not treat failures as successful checks. Use existing German and English conventions for any user-facing status.
- [ ] Verify whether the staff new-ticket bell updates with the refreshed page; make it consistent on the covered pages without adding polling throughout the app.

## 4. Verify behavior and security

- [ ] Add focused automated tests for scoped revisions, all relevant committed mutations, rollbacks, concurrent changes, and changes occurring during page rendering or refresh.
- [ ] Test the polling lifecycle: intervals by role, visibility, navigation, reconnect, failed requests, no overlap, cleanup, and refresh only on changes.
- [ ] Test that reporters cannot observe another reporter's ticket or activity, and that disabled or signed-out users cannot use the endpoint.
- [ ] Test that filters, pagination, scroll, and unsaved edits survive updates; verify that failed refreshes do not silently lose a change.
- [ ] With separate reporter and staff sessions, create, take over, resolve, close, and reopen tickets. Verify the list and reporter detail update within the applicable interval under normal conditions, without manual refresh.
- [ ] Run the relevant focused tests, `npm run lint`, `npm run typecheck`, and `npm run build`; investigate failures and document any environment blockers.

## 5. Roll out and monitor

- [ ] Update `README.md` with the behavior, intervals, limitations, and deployment/migration instructions.
- [ ] Deploy the migration and application in the correct order, then repeat the cross-account smoke test against the deployed environment.
- [ ] Monitor function invocations, CPU, bandwidth, database compute, and errors over representative working days. Compare against all application usage, not polling alone.
- [ ] Revisit intervals or disable the feature if usage approaches the allowance; investigate errors before increasing polling frequency.

### Capacity example

With 50 reporters polling every 60 seconds and 3 staff polling every 15 seconds, all on relevant visible pages for 8 hours per day over 22 working days:

- Reporter checks: 50 × 60 × 8 × 22 = **528,000**.
- Staff checks: 3 × 4 × 60 × 8 × 22 = **126,720**.
- Total: **654,720 checks per month**, plus page refreshes and all other application traffic.

This is an illustrative upper-concurrency scenario, not a forecast or a cost guarantee. Database requests, authentication, retries, extra tabs, and other features also consume resources. Polling can keep Neon compute active and prevent scale-to-zero while requests continue.
