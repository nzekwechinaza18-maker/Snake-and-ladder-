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
Phase 1 has started on this branch. This is not a finished game and no APK is being advertised as ready. The existing production branch remains untouched.

## Implemented in the first development pass
- A standalone local Snake & Ladders engine with overshoot handling, snake/ladder transitions, turn rotation and win detection.
- A standard 108-card UNO deck, hand setup, matching rules, wild-colour choice, draw pile recycling, action-card turn handling and win detection.
- A chess board engine with piece movement, check filtering, castling, en-passant capture and promotion.
- Mobile practice interfaces for all three games, kept local-only while online services are built.
- A Node-based engine smoke test and a GitHub Actions syntax/test workflow.

## Not yet implemented or verified
- Exact reference image binaries are not embedded yet; each must be added and mapped from the user's eight supplied pictures.
- Firebase authentication and server-authoritative online multiplayer are not connected in this isolated rebuild.
- Chess promotion currently defaults to queen in the practice interface; a piece-choice dialog remains to be added.
- AI opponent strategy, full real-time room/chat/call workflows, account/admin permissions, Android packaging and real-device verification remain future phases.
