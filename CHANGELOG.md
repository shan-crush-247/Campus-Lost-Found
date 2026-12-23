# Changelog

## 0.8.1 - 2026-12-23
- Made the profile ID card compact: details are grouped (Academic / Contact & residence for students, Role / Office & contact for staff) into label-and-value rows with dividers instead of boxes. Year and section, and residence and hostel room, share a row. The photo and header are smaller on phones, and the groups sit side by side on wide screens.

## 0.8.0 - 2026-12-23
- Replaced every native dropdown (admin status updates and filters, Browse filters, report category, profile department/programme/year) with a custom styled Select. It has coloured status dots, one-line meanings, a check on the selected option and keyboard support (arrows, Home/End, Enter, Esc, type-to-jump). It opens upward when there's no room below and isn't clipped by scrolling panels.
- My profile is now a digital ID card that shows every detail: a Student ID with register number, department, programme, year, batch, section, residence, hostel room, mobile and email, or a Staff ID with staff ID, designation, department, staff type, office location, office hours, extension, year joined, mobile and email.
- Staff now edit staff-specific details (designation, department, staff type, year joined, office location, office hours, extension), grouped into sections. Students can add a hostel room when they choose Hostel.
- New User columns: staffType, officeLocation, officeHours, extension, joinedYear, hostelRoom (run `npm run prisma:migrate`).
- Admin report rows no longer show the status twice. Initials skip symbols ("Lost & Found Office" shows LF).

## 0.7.0 - 2026-12-23
- Added student and staff profiles: photo, register / staff number, mobile, department, programme, year, batch, section and residence (designation for staff). They're shown on a redesigned My profile page with a completion meter, and edited in an Edit profile form with photo upload (cropped and resized before upload).
- Added the PATCH /api/me endpoint and new User columns (run `npm run prisma:migrate` to add them to an existing database). Validation is shared by the server and demo mode: Indian mobile numbers, batch years, unique register numbers.
- Staff now see the claimant's photo, register number, course, year, section and mobile when reviewing ownership claims.
- Replaced the admin All reports table, which scrolled sideways on phones, with compact rows that keep a preview and a status selector and wrap on small screens. The admin tabs now fit on phone screens too.

## 0.6.0 - 2026-12-23
- Admin stat tiles are now buttons: Lost reports, Found reports and Returned open the All reports list filtered to match, Claims to review opens the claims queue, and the selected tile is highlighted. The All reports table gained type/status filters plus Reported by and Submitted columns.
- Item cards are now compact rows (small coloured icon, type, category, title, place, date, status), so far more fit on screen.
- Redesigned the item detail page: a compact header with a reference number, a Report information panel (submitted by, submitted on, date lost/found, location, category, type, last updated, reference no.), matches, and a dated history.
- The person who submitted a report can now cancel it (closes it and keeps the history) or delete it permanently, with a confirmation dialog. Pending claims are withdrawn and claimants notified. Items awaiting collection by a verified owner can't be deleted.
- Fixed stat tiles all showing the same colour.

## 0.5.1 - 2026-12-23
- Published the app on GitHub Pages: https://shan-crush-247.github.io/Campus-Lost-Found/
- Added the `build:pages` and `deploy:pages` scripts. The router and PWA manifest now work under a sub-path, and a 404.html fallback makes deep links work.

## 0.5.0 - 2026-12-23
- Replaced the top pill menu and bottom dock with a fixed sidebar on desktop (Dashboard, Browse items, My activity, Administration, user card with sign out) and a 4-tab bottom bar on mobile.
- Moved "Report item" out of the menus into a floating action button: a labelled pill on desktop and a round "+" above the tab bar on mobile. It pops in on every screen, then bobs and pulses, and is hidden on the report page itself.
- Replaced the Home hero with a dashboard: greeting with date and search, 4 personal stat tiles (open reports, possible matches, claims in review, unread alerts), a "ready to collect" alert, "Matches for you", recent reports, a campus overview (total plus a status bar with legend), and category shortcuts.
- Status bar colours were checked with the palette validator for both themes.

## 0.4.0 - 2026-12-23
- The app now opens on a full-screen sign-in page. Home, Browse, the top menu bar and the bottom dock appear only after login.
- Used the campus photo from Reference as the app background: sharp on the sign-in screen, blurred and tinted behind the signed-in pages.
- Redesigned sign-in and registration as a split screen with a feature list and Sign in/Register tabs.
- The bottom dock now shows on every screen size. Its Report button pops in on each new screen, then floats and pulses.
- Added an entrance animation and a repeating shine to the "Report" buttons on Home and Browse.
- Added a time-based greeting and personal activity chips (open reports, claims in review, ready to collect) on Home.
- Added fade-up page transitions and staggered card entrances, with reduced motion respected.
- Added a Sign out option to the mobile menu.

## 0.3.0 - 2026-12-23
- Redesigned the UI with a dark theme by default and a light/dark toggle. The light theme uses a tinted background instead of plain white.
- Added glass-effect cards over a gradient background, new fonts (Plus Jakarta Sans and Space Grotesk) and glowing gradient buttons.
- Added a colour gradient and icon for each category on item cards, category tiles and the item detail page.
- Rebuilt the home page with a hero search bar, a framed campus banner with floating chips, coloured stat cards, category quick-filter tiles and a "how it works" section.
- Added a floating bottom navigation bar on mobile and pill-style desktop navigation.

## 0.2.0 - 2026-12-23
- Added sign-in and registration screens restricted to @valluvar.ac.in addresses, with a staff (admin) role set through ADMIN_EMAILS.
- Added smart matching that compares category, description keywords, location and date, and shows scored suggestions on each item.
- Added automatic notifications for possible matches, new claims, claim decisions and status changes, with an unread badge and mark-as-read.
- Added the ownership claim flow: owners submit proof, and staff approve or reject it.
- Added the admin dashboard to review claims, verify found reports and update any item's status.
- Added a recovery history timeline for every item.
- Added real image uploads on the server and category/status filters on Browse.
- Added a browser demo mode that runs the full workflow when the API server is unavailable.
- Extended the database schema with claim statuses, item history and notification links.

## 0.1.0 - 2026-12-23
- Created the React PWA for Valluvar College Lost & Found.
- Added responsive campus-themed home, search, item reporting, item details, and profile screens.
- Added local report creation and browser image previews.
- Added PWA manifest and offline service worker configuration.
- Added Express and Prisma/PostgreSQL server foundation with college-email registration and JWT authentication.
- Added notification and claim workflow foundations.
