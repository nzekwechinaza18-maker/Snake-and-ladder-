# Royal Arena — independent mobile application

This is the ground-up, phone-first Android application in its own `mobile/` directory. It is not a stylesheet overlay on the previous website. The original Royal Arena logo is packaged into the new mobile shell.

## Implemented in this development phase
- Independent mobile shell, routing, responsive screens and navigation.
- Playable local Snake & Ladders engine and board, with 2–4 player practice setup.
- Playable local UNO rules engine, deck, cards and match interface, with 2–4 player practice setup.
- Chess interface backed by chess.js legal-move validation.
- Firebase email/password registration and sign-in, initial player profiles, player search, friend requests and shared friends list.
- Private friend challenge rooms and authenticated server-side multiplayer actions/state for Chess, UNO and Snake.
- Settings screen with saved light/dark theme preference.
- On-device music playlist: players can add audio files, play, pause, skip and remove tracks; the playlist is stored in IndexedDB on that device.
- Verified administrator overview, leaderboard and role-management interface backed by protected admin API endpoints.
- Automated mobile syntax, architecture and deterministic game-engine checks; CI also validates the Capacitor web packaging step.

## Still outstanding — do not release yet
- Apply the exact nine reference pictures as the artwork blueprint across every screen. Those original image files are not currently included in this branch's repository assets.
- Complete administrator chat/call workflows in the new mobile interface.
- Complete end-to-end real-device testing for sign-in, friend acceptance, challenge creation/acceptance, reconnects, online turns, rematches and all three games.
- Build and install the final Android APK and verify it on a real phone.

## Build and checks
- `npm run build` copies this mobile application and the original logo/assets into Capacitor's `www` web directory.
- `npm run check` runs ESM syntax checks, mobile architecture checks, local game-engine tests, packaging and shared smoke checks.
- Online match state is written by the authenticated multiplayer API; the client must not write protected match state directly to Firebase.
