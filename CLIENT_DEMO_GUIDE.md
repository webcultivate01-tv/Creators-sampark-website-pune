# Client walkthrough

## Persistent local accounts

1. Open [the local preview](http://127.0.0.1:3100). Use distinct browser profiles for each role, or log out and back in between steps. Leave the browser-only checkbox unchecked.
2. Register a creator with a fictional email, an avatar, a category, a price and a clip from public/r0.mp4. The new application is pending.
3. Open Login in another profile. Use the administrator email and initial password generated in .reelconnect/admin.txt. Open Creators and approve the profile. One-click Administrator operates only on the browser demo.
4. Register a business and search for the approved creator by name. Watch their uploaded reel, select a package and submit a request. Note its ID.
5. With the creator's account, refresh Booking requests, accept the request, start it and mark it completed. Return to the business account and refresh Bookings to see the history. Leave a review. The local administrator can see the same booking.
6. Restart the server with the same data directory. Sign in again if needed. The accounts, uploaded media and booking history remain. The browser demo reset control does not affect the server database.

## Browser-only walkthrough

Use one browser tab at [ReelConnect](http://127.0.0.1:3100). The marketplace, identities and transactions are fictional. Use the same origin for the whole session.

1. **Discover** — Choose Login → Business. Select Studio Bloom in the account menu. Return home via the logo. Search for Aarav Mehta in Pune. Open a reel. The phone and category tiles use silent photographic edits. Kabir Patel has a filmed training clip.
2. **Compare** — Save Aarav with the heart. Use the scales on his card, clear search, add Riya Sharma, and open the floating comparison. Compare packages and open Aarav's profile.
3. **Request** — Select Basic and a free future day. Book Creator → Continue. Use a fictional café, a short launch brief, a time and location, a demo email and a ten-digit dummy number. Review and submit. Note the ID. View booking shows Pending.
4. **Accept** — Use Switch role → Creator and select Aarav Mehta. Open Booking requests and the new project. Choose Accept. The date now appears on the calendar. Open Business → Bookings to show Accepted.
5. **Deliver** — Switch back to Creator → Booking requests. Open the same title and choose Start project, then Mark completed. Return to Business → Bookings and submit a demo review. The booking history lists each transition.
6. **Audit** — Switch role → Administrator → Bookings. Filter by Completed and open the same ID. Demonstrate user approval, verification and category visibility. No payment or message is sent.
7. **Optional onboarding** — Log out, select **Use browser-only demo account** on the creator registration form and join with a new dummy address and a profile photo. Choose at least one category. Use public/r0.mp4 and public/c0.webp for a food sample. Finish registration. Edit pricing in the creator dashboard, then approve the application under Administrator → Creators. Search for the new profile. Check **Use browser-only demo account** on Login and use the new creator’s email and dummy password to sign back in. Registered accounts are separate from the one-click sample users.
8. **Reports** — Open a business booking, report an issue and switch to Administrator → Reviews & reports. Enter a resolution and export booking values. Select Settings to adjust the reporting window or pause new requests.
9. **Reset** — Settings → Reset demo data erases demo changes and local uploads on this origin.

## Follow a conversation

Open Alerts on the dashboard and choose Messages. Select Open conversation to read the project history and reply on the booking. Opening the inbox preserves unread status. Open an individual alert or choose Mark all as read to clear the badge. Registered dashboards check for updates every 10 seconds while visible. The browser demo uses local data only. Older alerts created before this update appear under All and may lack booking links.

## Shoot length and booking drafts

Choose a creator and package, then choose a start time and one to eight hours in Project details. Shoots must end by midnight IST. Package prices stay the same. A confirmed shoot reserves the full interval. Another shoot can start exactly when it ends. Rescheduling keeps the duration.

Reload the form or return to the same creator's booking form in the same tab. Choose Resume draft or discard it. Each business has its own draft per creator. Drafts include contact information and do not reserve times. Submit or discard the draft to clear it.
