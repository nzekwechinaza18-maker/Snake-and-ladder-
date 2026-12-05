# Royal Arena — ground-up rebuild

This is a new application workspace, separate from the existing game and separate from the earlier `mobile/` experiment. The existing production application is not modified by this branch.

## Product direction
- Portrait-first, phone-native layout.
- Eight user-supplied reference images are the visual source of truth: Chess (three references), UNO (two), Snake & Ladders setup (one), Snake & Ladders gameplay (one), and Royal Arena lobby/rewards (one).
- All eight uploaded reference screenshots are now committed in `assets/references/` as JPG files and visually inspected. Their screen layouts have been translated into native mobile UI components; the screenshots themselves are not pasted over the game screens.
- Preserve the agreed game modes, shared friends/challenges, Firebase-backed accounts and online play, room chat, and low-lag adaptive graphics.

### Verified reference-file map
| Uploaded file | Screen design derived from it |
|---|---|
| `Screenshot_2026-12-03-15-20-17-459_com.android.vending.jpg` | Chess match: metallic pieces, wooden frame, board controls |
| `Screenshot_2026-12-03-15-20-27-086_com.android.vending.jpg` | Chess board showcase with decorative pieces |
| `Screenshot_2026-12-03-15-20-32-415_com.android.vending.jpg` | Chess Club feature artwork |
| `Screenshot_2026-12-03-15-21-10-346_com.android.vending.jpg` | UNO multiplayer table and Explore New Rules feature |
| `Screenshot_2026-12-03-15-21-18-288_com.android.vending.jpg` | UNO ocean boss-event feature |
| `Screenshot_2026-12-03-15-21-48-022_com.android.vending.jpg` | Snake player count, player setup and board/token/dice selection |
| `Screenshot_2026-12-03-15-21-56-387_com.android.vending.jpg` | Shop, showroom and daily treats |
| `Screenshot_2026-12-03-15-22-03-583_com.android.vending.jpg` | Pink Snake & Ladders race-to-100 match |

## Rebuild phases
1. Establish the isolated app shell and screen map.
2. Add the eight exact reference assets and implement their layouts across the corresponding screens.
3. Implement and test independent Snake & Ladders, Chess, and UNO engines.
4. Connect authentication, profiles, friends, challenges, rooms, presence, chat, and server-authoritative match state.
5. Implement music/settings/admin workflows.
6. Run automated checks, build the Android APK, and document real-device checks.

## Current state
The eight uploaded reference files are present in the rewrite branch. A reference-led visual pass now adds the green player setup selector, pink Snake match treatment, metallic Chess board treatment, UNO event cards, and a dedicated shop/rewards screen. The mobile shell and local practice foundation are in place. The isolated workspace now includes Capacitor configuration and a GitHub Actions workflow intended to produce a debug-test APK. A successful Android debug build has been verified by CI; installation on a physical phone has not been verified. This is not a finished game and no APK is being advertised as ready. The existing production branch remains untouched.

## Implemented in the first development pass
- A standalone local Snake & Ladders engine with overshoot handling, snake/ladder transitions, turn rotation and win detection.
- A standard 108-card UNO deck, hand setup, matching rules, wild-colour choice, draw pile recycling, action-card turn handling and win detection.
- A chess board engine with piece movement, check filtering, castling, en-passant capture and promotion.
- Mobile practice interfaces for all three games, kept local-only while online services are built.
- A Node-based engine regression test and a GitHub Actions syntax/test workflow.
- Practice buttons now open the practice area; actions requiring an unconnected online service clearly report that they are unavailable.
- Capacitor Android configuration and a separate debug-APK workflow (`royal-arena-android.yml`). The generated APK is a test artifact, not a publish-ready signed release.

## Not yet implemented or verified
- Firebase authentication and server-authoritative online multiplayer are not connected in this isolated rebuild.
- The reference-inspired UI is an implementation pass, not yet signed off against a full phone-device review.
- Chess promotion currently defaults to queen in the practice interface; a piece-choice dialog remains to be added.
- AI opponent strategy, full real-time room/chat/call workflows, account/admin permissions, signed release packaging and real-device verification remain future phases.
- The Android debug workflow has produced a successful debug-test artifact on commit `84c3139513990f6fa9f8c00187e45096d6d19fd9`. This confirms compilation and artifact upload, not installation or release readiness.


### Additional local functionality
- Snake & Ladders board now defines 15 snake routes, 15 ladder routes and five one-use power-ups. The serpentine board marks route starts; collected power-ups disappear and move the player forward three squares.
- Snake player-count selection now creates a 2-, 3-, or 4-player local practice match with CPU opponents taking consecutive turns.
- Sound, music, graphics-profile and light/dark preferences are saved locally on the device. Music playback and sound effects remain unimplemented and are clearly labelled as such.
- The light theme and lightweight graphics preference are available in Settings.\n