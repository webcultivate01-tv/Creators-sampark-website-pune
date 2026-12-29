# Client demo checks

Windows, Node 26.15.1, Next.js 16.5.3, headless Google Chrome, local production server on port 3100. Each workflow script opens a fresh browser context.

## Persistent booking tests

The isolated production server on port 3197 passed backend.cjs. It retained the pending booking through a restart, protected account boundaries and verified prices, creator approval and media access. Retrying a request returned the original booking. A changed package at the same price and a past shoot date were rejected. Cancellation and rejection released their slots. The suite also covered custom requests, conflicting hours, completion, saved quotes, estimated delivery, duplicate reviews, login, logout and one-time recovery.

Separate date checks passed for IST midnight, leap day and the December to January rollover.

## Browser workflows

- qa.cjs full loaded the requested routes with the corresponding demo roles. The desktop phone produced a WebGL canvas and video playback. The deferred reel carousel opened a playing clip, closed and advanced. A ₹2,500 request went from confirmation to acceptance, work in progress and completion. Both the administrator and customer saw Completed after fresh navigations.
- journeys.cjs exercised mobile navigation, search, sort control, favourite toggle, two-creator comparison, creator registration with photo and video, local video retrieval after navigation, pricing edit and admin approval. It ran at 390 px with reduced motion and WebGL disabled.
- business.cjs registered a business, checked that the dummy password was absent from localStorage, verified rejection of an incorrect password and signed in after a local password reset. It toggled a full calendar day and blocked the noon hour. 12:30 was unavailable and 13:30 remained available. Category, budget and modal playback checks passed.
- audit.cjs confirmed dashboard gating, invalid confirmation handling, favourites after customer switching and reload, reporting and resolving an issue, and CSV download. It uses a fresh browser with reduced motion and WebGL disabled.

## Layout and accessibility

Checked horizontal overflow in Chrome at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 CSS pixels on 11 pages. These included home, search, creator profile, booking, login, business registration, the three dashboards, creator calendar and admin reports. No horizontal overflow was observed. This is a document-width check. The axe checks use the WCAG 2.0 and 2.1 A and AA rule tags at 1280 px. All 11 pages passed with zero reported violations or page exceptions in the full sweep.

## Reproduce

Start the production preview per README.md and run npm run test:backend, npm test, node mobile.cjs, node audit.cjs and node measure.mjs separately. The Lighthouse output is saved to lighthouse.json. Scores vary with system load. The UI was tested using local Chrome rather than physical devices.

## Outstanding QA

Physical iOS and Android devices, Safari, Firefox, screen-reader use, complete keyboard traversal, every booking cancellation and review permutation, upload quota exhaustion, concurrency and sustained frame-rate testing remain unverified. Automated accessibility checks do not establish full WCAG conformance.

## Earlier production checks

The production build passed TypeScript and compilation. The mobile Lighthouse run before the scroll fix scored 65/100 for performance and 100/100 for accessibility. First contentful paint was 1.24 s, largest contentful paint was 1.54 s and cumulative layout shift was 0.005. The performance goal of 85 remains unmet. Total blocking time was 6.74 s, including a long task that Lighthouse could not attribute to a script. Repeat the measurement on target devices before drawing conclusions about responsiveness.
After the scroll fix, fresh touch-enabled Chrome sessions at 320, 390 and 740 px reached the featured creators and opened the directory. The homepage axe and overflow rerun passed. The final mobile Lighthouse run scored 63/100 for performance and 100/100 for accessibility. First and largest contentful paints were 1.29 s and 1.58 s, with zero layout shift. Blocking time rose to 11.04 s. The variation between runs warrants further profiling.

## Phase 1 verification

The isolated SQLite suite passed registration, admin-only contact visibility, booking rescheduling, new slot conflicts, stale approvals, reapproval, cancellation, lifecycle and review checks. The mobile Chrome flow checked filters and sorting after reload, returning to booking after demo sign-in, the selected date and four information pages. The handoff carries a creator ID, package index and date only. Unsaved form fields are not restored.

The production mobile Lighthouse sample before the final label and FAQ padding changes scored 99 for performance and 100 for accessibility. First contentful paint was 770 ms, largest contentful paint was 1445 ms and total blocking time was 120 ms. This is one local run. Previous measurements varied considerably. On phones the hero now shows a poster until tapped. Desktop playback remains automatic when motion is allowed.
The project suite verified automatic updates across accounts, preservation of an unsent message, a byte-for-byte MP4 download, access by the creator and administrator, denial to another business, revision limits and approval.
Registered email preferences, private previews and booking notifications passed in the isolated backend suite. The loopback mail receiver verified dry run, preview exclusion, retries and repeat runs. Live delivery was not tested.
The checkout suite passed early submission rejection, amount validation, ownership checks, repeat submission, receipt visibility, 375 px layout and print preview content checks.
The extracted self-hosting archive built and started under Node 26 with the existing Windows dependencies. An isolated restore retained messages, uploaded media and private delivery bytes, cleared sessions and rejected a second restore into the same directory. Docker, Linux installation and nginx were not tested.

## Public creator directory

The isolated backend test passed. Pending profiles stayed hidden, approved profiles appeared in public search, and the directory excluded private account and booking details. Business sign-in restored the selected package and date. The full booking lifecycle and account recovery checks also passed.

## Dashboard notifications

The isolated Chrome test passed for incoming messages without reloading, account isolation, opening the matching conversation and retaining read status after reload. The production build and the remaining backend lifecycle suite passed.

## Multi-hour bookings and drafts

The production build and isolated Chrome backend suite passed. Tests covered restoring a three-hour draft after reload, clearing it after submission, adjacent bookings, one-minute overlaps, invalid durations, overnight rejection, rescheduling and cancellation. An independent interval comparison passed 61,504 combinations of start times and durations. Existing bookings without a duration default to one hour.
