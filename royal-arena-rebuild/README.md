# Royal Arena — ground-up rebuild

This is a new application workspace, separate from the existing game and separate from the earlier `mobile/` experiment. The existing production application is not modified by this branch.

## Product direction
- Portrait-first, phone-native layout.
- Eight user-supplied reference images are the visual source of truth: Chess (three references), UNO (two), Snake & Ladders setup (one), Snake & Ladders gameplay (one), and Royal Arena lobby/rewards (one).
- No substitute artwork is to be presented as the supplied references. The original image files must be placed in `assets/references/` and mapped to screens before visual sign-off.
- Preserve the agreed game modes, shared friends/challenges, Firebase-backed accounts and online play, room chat, and low-lag adaptive graphics.

## Rebuild phases
1. Establish the isolated app shell and screen map.
2. Add the eight exact reference assets and implement their layouts across the corresponding screens.
3. Implement and test independent Snake & Ladders, Chess, and UNO engines.
4. Connect authentication, profiles, friends, challenges, rooms, presence, chat, and server-authoritative match state.
5. Implement music/settings/admin workflows.
6. Run automated checks, build the Android APK, and document real-device checks.

## Current state
The mobile shell and local practice foundation are in place. The isolated workspace now includes Capacitor configuration and a GitHub Actions workflow intended to produce a debug-test APK. No successful Android build or device installation has been verified yet. This is not a finished game and no APK is being advertised as ready. The existing production branch remains untouched.

## Implemented in the first development pass
- A standalone local Snake & Ladders engine with overshoot handling, snake/ladder transitions, turn rotation and win detection.
- A standard 108-card UNO deck, hand setup, matching rules, wild-colour choice, draw pile recycling, action-card turn handling and win detection.
- A chess board engine with piece movement, check filtering, castling, en-passant capture and promotion.
- Mobile practice interfaces for all three games, kept local-only while online services are built.
- A Node-based engine regression test and a GitHub Actions syntax/test workflow.
- Practice buttons now open the practice area; actions requiring an unconnected online service clearly report that they are unavailable.
- Capacitor Android configuration and a separate debug-APK workflow (`royal-arena-android.yml`). The generated APK is a test artifact, not a publish-ready signed release.

## Not yet implemented or verified
- Exact reference image binaries are not embedded yet; each must be added and mapped from the user's eight supplied pictures.
- Firebase authentication and server-authoritative online multiplayer are not connected in this isolated rebuild.
- Chess promotion currently defaults to queen in the practice interface; a piece-choice dialog remains to be added.
- AI opponent strategy, full real-time room/chat/call workflows, account/admin permissions, signed release packaging and real-device verification remain future phases.
- The Android debug workflow has not yet produced a verified artifact; do not treat its existence as proof of a working APK.
