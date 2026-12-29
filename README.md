# ReelConnect

A local creator marketplace built with Next.js App Router, TypeScript and SQLite. Registration saves accounts to a server database by default. One-click demo roles have a separate browser-only data set.

## Start

Use Node.js 24 or 26 with built-in node:sqlite support. The tested version is 26.15.1. From E:\ReelCreater run

```powershell
npm ci
npm run dev
```

Visit [the development server](http://127.0.0.1:3000). For the optimized preview, stop any existing production preview before building.

```powershell
npm run build
npm run start -- --port 3100
```

Open [the local preview](http://127.0.0.1:3100). No separate database service or API key is needed. The scripts bind to loopback. Run one server at a time for normal use. Cookies are shared between ports on the same hostname. Use separate browser profiles to demonstrate multiple signed-in users.

## Accounts and persistence

1. Open the site once to initialize the database. Register a creator with a sample profile photo and MP4. Leave **Use browser-only demo account** unchecked.
2. Sign in from a separate browser profile with the email and generated initial password in **.reelconnect/admin.txt**. The one-click Administrator button is for demonstrations only. Open Creators and approve the registration.
3. Register a business, find the approved creator and request a future shoot. Sign back in as the creator and accept, start and complete it. Refresh an open dashboard after changes made by another user.
4. To recover an account, the machine operator runs the command below with that account's address. Use its single-use code within ten minutes on Forgot password. Resetting revokes existing sessions.

```powershell
npm run reset-code -- user@example.test
```

Keep the administrator file private. After changing the initial password, the generated file no longer contains the current password. The database stores salted scrypt verifiers. Session cookies are HTTP-only and expire after 12 hours or 30 days with Remember me. The sample accounts and local registrations from the previous prototype remain available in browser-only mode on the same origin. No existing browser data is imported into the database.

## Data and code

- **.reelconnect/market.sqlite** holds local users, sessions, reset codes, profiles, categories and bookings. **.reelconnect/media** holds uploaded video files. The folder is ignored by Git. Stop the app and copy the entire folder for backups. Set RC_HOME to use a separate directory for both the server and reset script.
- **app/api/workspace/route.ts** handles authenticated reads, local password registration, login, logout, recovery and role-scoped actions. **server/storage.ts** initializes SQLite. **server/market.ts** validates requests, filters private data and enforces booking transitions. Active bookings have a unique creator, date and hour index. Shoot times use IST. The server verifies package details and keeps a snapshot with the estimated delivery date in calendar days. Retrying an unchanged submission in the open form reuses its request ID. After reloading, check the dashboard before submitting again.
- **app/api/media/route.ts** serves local MP4 and WebM clips with byte ranges. **components/api.ts** connects the UI. **components/seed.ts** provides the sample marketplace. Browser demo reset does not remove server records.
- See [client walkthrough](CLIENT_DEMO_GUIDE.md), [limitations](KNOWN_LIMITATIONS.md), [test report](TEST_REPORT.md), [design system](DESIGN_SYSTEM.md) and [asset sources](ASSETS.md).

## Checks

After building, npm run test:backend starts a separate loopback process on port 3197 with a fresh temporary database. It restarts the isolated server while a booking is pending. For browser tests leave the main preview running on port 3100 and run npm test, node mobile.cjs, node audit.cjs and node measure.mjs separately. The tests require Chrome. The latest mobile Lighthouse metrics are written to lighthouse.json.

## Before hosting publicly

Use a managed database with schema migrations, private object storage with media validation and lifecycle cleanup, verified email recovery, operational logging and backups. Review authentication and permissions under load, and establish cancellation and refund policies before connecting payments.

## Marketplace updates

Search filters, sort order and list view are stored in the URL. Booking sign-in links carry the creator, package index and date. Project notes and contact fields are not stored in the URL. Rescheduling a pending or accepted booking returns it to Pending. Changing an accepted booking releases its original slot immediately.

Contact submissions are stored in SQLite, including submissions made in demo mode. Sign in with the local administrator account and open Reviews & reports to see the latest 100 messages. No email is sent.

With the production preview running on port 3100, run node phase-check.cjs to verify saved searches, sign-in continuity and information pages. Set BASE_URL to http://127.0.0.1:3100/ when running node sections.cjs against production.

## Project updates

Open a booking in either dashboard to see Project updates. Registered users share a thread through SQLite. Browser demo roles share it in one browser. Open registered project panels refresh every five seconds while visible. Other dashboard data and browser-only demos still need manual refresh. Administrators can read the thread. Each booking supports up to 500 updates.

For a pending custom request the creator can propose a price, delivery time and revision count. Accepting the quote updates the price and estimated delivery. The creator separately accepts the shoot. During work, use Submit delivery with an HTTPS link from your file host. Set the file permissions yourself. The customer can request changes up to the agreed limit or approve the delivery to complete the booking. Every version remains in the thread. For handoffs outside the site the original Mark completed action remains available before the first delivery link is submitted.

No payments or email notifications are sent. Links are stored as supplied. Only open files from people you trust.


Registered creators can choose Upload a video in Project updates during work. Each MP4 or WebM file (up to 50 MB) is stored in local SQLite. Downloads require a current session belonging to the assigned creator, booking business or administrator. Links to external hosts follow their own permissions. Browser-only demos use links. Each version consumes disk space and is retained with the booking. No automatic cleanup or malware scanning is provided.

## Optional booking emails

Registered businesses and creators can opt in under Settings. The latest 15 summaries are visible only to their recipient in the app. Preview is the default. Preview records never become outgoing mail. No configured relay or scheduler is included.

Run npm run mail:worker to inspect queue counts without sending. Run node scripts/mail-test.mjs to test against an isolated local receiver. For a future live installation, verify account email ownership first. Set RC_MAIL_QUEUE=enabled in the server and worker environments. The worker also requires RC_MAIL_RELAY (HTTPS URL) and RC_MAIL_TOKEN (bearer token). Use the same RC_HOME for both processes. Do not commit credentials.

An operator must explicitly run npm run mail:worker -- --send to process up to 50 due records. The relay must accept JSON with to, subject and text fields, honor the Idempotency-Key header and handle the sender address. A 2xx response means accepted by the relay. Failed requests back off for up to five attempts. Run the worker periodically for automatic dispatch. Opting out cancels queued records. Local previews and history remain in SQLite.
For a simulated checkout, open a completed booking as the business, select Review demo checkout, then Confirm demo checkout. This locks the booking status and creates one printable demo receipt. The receipt is visible to the project participants and administrator. The CSV ledger includes its ID. No payment details are collected and no transaction takes place.
For self-hosting, see SELF_HOST.md. Run node scripts/package-server.mjs to regenerate the source archive and checksum in release/. The archive excludes the live workspace.
