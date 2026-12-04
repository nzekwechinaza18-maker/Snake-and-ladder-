# Royal Arena — independent mobile application

This is the ground-up, phone-first Android application. It is built in its own `mobile/` directory and is not a stylesheet overlay on the previous website.

## Implemented in this development phase
- Dedicated mobile shell, navigation and responsive screen composition.
- Local Snake & Ladders rules engine (2–4 players), board movement, snakes, ladders, power tiles and exact-finish win condition.
- Local UNO rules engine with shuffled deck, dealing, colours, action cards, wild cards, draw and pass handling.
- Chess match interface backed by chess.js legal-move validation.
- Firebase email/password sign-in and registration, initial player profiles, player search, friend requests and shared friend list.
- Private friend challenge rooms connected to the existing authenticated Render multiplayer API.
- Server-authoritative online Chess/UNO actions and Snake roll endpoints, with Firebase Realtime Database state subscriptions.
- Automated mobile syntax, architecture and gameplay-engine checks.

## Still outstanding — do not release yet
- Apply the exact nine reference pictures as the artwork blueprint across every screen. Those original image files are not currently included in this branch's repository assets.
- Finish the Settings, music player, and administration interfaces and connect their underlying services/assets.
- Add full device-level testing for sign-in, friend acceptance, challenge creation/acceptance, reconnects, online turns, rematches and all three games.
- Validate the Android build and final APK on a real phone before any production merge or distribution.

## Build and checks
- `npm run build` copies this mobile application into Capacitor's `www` web directory.
- `npm run check` runs ESM syntax checks, mobile architecture checks, local game-engine tests and the shared smoke checks.
- Online match state is written by the authenticated multiplayer API; the client must not write protected match state directly to Firebase.
