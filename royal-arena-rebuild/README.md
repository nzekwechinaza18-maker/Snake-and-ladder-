# Royal Arena — ground-up rebuild

This is a new application workspace, separate from the existing game and separate from the earlier `mobile/` experiment. The existing production application is not modified by this branch.

## Product direction
- Portrait-first, phone-native layout.
- Nine user-supplied reference images are the visual source of truth: Chess (three references), UNO (two), Snake & Ladders setup (one), Snake & Ladders gameplay (one), shop/rewards (one), and the main social lobby (one).
- The first eight uploaded reference screenshots are committed in `assets/references/` as JPG files and visually inspected. Their screen layouts have been translated into mobile UI components; screenshots must not be pasted over the game screens.
- The ninth reference image is now committed in `assets/references/Screenshot_2026-12-07-07-21-26-289_com.roylithia.campus.jpg`. All nine reference image files are present on this rewrite branch.
- Preserve the agreed game modes, shared friends/challenges, Firebase-backed accounts and online play, room chat, and low-lag adaptive graphics.

### Verified first-eight reference-file map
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

### Ninth reference — social home and progression
The ninth screenshot defines the overall Royal Arena home experience:
- Top navigation: **For You**, **Friends**, **Chats**, **Call**. Replace the reference app's **Classes** tab with **Call**.
- Bottom navigation: **Home**, **Progress**, **Arena**, **Ranks**, **Profile**. Replace **Study** with **Progress**.
- Home feed: polished activity/result cards, rewards and streak panels, friend posts with add-friend actions, reactions/comments/share/save controls, class/event-style discovery cards adapted to Royal Arena games, and a prominent create-post action where supported.
- Visual language: near-black warm background, deep red and burgundy surfaces, gold outlines/highlights, refined iconography, rounded cards, clear typography and carefully spaced portrait-first layout. Recreate the visual system with native components; do not use the screenshot as a flat background.
- The navigation labels and order above are requirements, not suggestions.

### Player progression and ranks
Every newly registered player starts as **Fresher**. Players earn moderate XP from completed match placements so rank progression feels rewarding but cannot be rushed. Initial suggested awards: **1st place +25 XP, 2nd place +18 XP, 3rd place +12 XP**. A small completion award may be added only for verified completed matches; no XP for abandoned matches, AFK farming, or duplicate result submissions. Award XP once per finalized match, validate results on the trusted game/server side for online play, and keep award values configurable and consistent across all three games. Rank progression is:
**Fresher → Beta → Alpha → Elite → Grandmaster → Legend**.
Show current rank, total XP, progress toward the next rank, and match-placement history in the **Progress** area. The **Ranks** area should explain the rank ladder and show the player's current standing. Agreed progression thresholds: **Fresher: 0–199 XP; Beta: 200–499; Alpha: 500–999; Elite: 1,000–1,999; Grandmaster: 2,000–2,999; Legend: 3,000+ XP.** Reaching exactly 2,000 total XP unlocks Grandmaster. These thresholds must be configuration values, not hard-coded throughout the UI.

## Rebuild phases
1. Establish the isolated app shell and screen map.
2. Add all nine exact reference assets and implement their layouts across the corresponding screens.
3. Implement and test independent Snake & Ladders, Chess, and UNO engines.
4. Connect authentication, profiles, friends, challenges, rooms, presence, chat, and server-authoritative match state.
5. Implement music/settings/admin workflows and player XP/rank progression.
6. Run automated checks, build the Android APK, and document real-device checks.

## Current state
The first eight reference files are present in the rewrite branch. A reference-led visual pass adds the green player setup selector, pink Snake match treatment, metallic Chess board treatment, UNO event cards, and a dedicated shop/rewards screen. The ninth reference's social-home layout has now been implemented as a first UI pass: the top For You/Friends/Chats/Call tabs, bottom Home/Progress/Arena/Ranks/Profile navigation, social feed cards, and Progress/Ranks screens are present. The ninth image binary is now committed as `Screenshot_2026-12-07-07-21-26-289_com.roylithia.campus.jpg`; this UI still needs phone-size visual review. The mobile shell and local practice foundation are in place. The isolated workspace includes Capacitor configuration and a GitHub Actions workflow intended to produce a debug-test APK. A successful Android debug build has been verified by CI; installation on a physical phone has not been verified. This is not a finished game and no APK is being advertised as ready. The existing production branch remains untouched.

## Implemented in the first development pass
- A standalone local Snake & Ladders engine with overshoot handling, snake/ladder transitions, turn rotation and win detection.
- A standard 108-card UNO deck, hand setup, matching rules, wild-colour choice, draw pile recycling, action-card turn handling and win detection.
- A chess board engine with piece movement, check filtering, castling, en-passant capture and promotion.
- Mobile practice interfaces for all three games, kept local-only while online services are built.
- A Node-based engine regression test and a GitHub Actions syntax/test workflow.
- Practice buttons now open the practice area; actions requiring an unconnected online service clearly report that they are unavailable.
- Capacitor Android configuration and a separate debug-APK workflow (`royal-arena-android.yml`). The generated APK is a test artifact, not a publish-ready signed release.

## Not yet implemented or verified
- Firebase authentication, friend requests, shared friend lists, friend chat, friend challenges, private six-character room codes, online Snake/Chess/UNO APIs, and presence heartbeats are wired into this rebuild. End-to-end multiplayer still requires two-account/two-device verification.
- The reference-inspired UI is an implementation pass, not yet signed off against a full phone-device review.
- The ninth-reference home/progress/ranks navigation and feed have been added. Friends, chats, calls and room screens are wired to account-backed flows; some shop/reward and administration workflows remain incomplete.
- The secure XP award engine and server-side result verification still need implementation. The current Progress display reads a local device value for UI scaffolding only; it must not be treated as an authoritative player record.
- Chess promotion now offers queen, rook, bishop or knight in local and online matches. The practice CPU uses a legal two-ply material-search opponent; it is a lightweight casual opponent, not a tournament-strength engine.
- Full team-mode Snake rules, advanced Chess board presentation (raised/rotatable 3D), reliable voice calls across restrictive mobile networks (TURN relay), verified end-to-end online match/chat/call testing, account/admin permissions audit, signed release packaging and real-device verification remain outstanding.
- The Android debug workflow has produced a successful debug-test artifact on commit `84c3139513990f6fa9f8c00187e45096d6d19fd9`. This confirms compilation and artifact upload, not installation or release readiness.

### Additional local functionality
- Snake & Ladders board now defines 15 snake routes, 15 ladder routes and five one-use power-ups. The serpentine board marks route starts; collected power-ups disappear and move the player forward three squares.
- Snake player-count selection now creates a 2-, 3-, or 4-player local practice match with CPU opponents taking consecutive turns.
- Sound effects and original lightweight background music are implemented; graphics-profile and light/dark preferences are saved locally on the device.
- The light theme and lightweight graphics preference are available in Settings.


## Website, Android app, and automatic web-asset updates

The public website and Android WebView shell use the same files in this folder. The Android wrapper is configured to open the published site at:

`https://snake-and-ladder-pshr.onrender.com/royal-arena-rebuild/`

The repository root `index.html` redirects visitors to this rebuild.

### Deployment flow
- The existing Render static site is connected to this repository's `main` branch with automatic deployment enabled. A push to `main` updates the live website from the repository root automatically.
- The workflow publishes the same `index.html`, `styles.css`, `app.js`, Firebase/game/audio modules, service worker and reference assets used by the Android project.
- The Android APK workflow also runs on matching pushes to `main`, builds a debug APK, and updates the GitHub `latest` release asset. The website's 15-second install dialog links to that stable APK download.
- The app's service worker checks the live network version of each same-origin script, stylesheet and image before using its cached copy. Website asset edits therefore reach the installed app on its next request/reload without reinstalling the APK.
- Changes to native Android code, Capacitor configuration, permissions, plugins or the app's signing identity still require a new APK. This is web-asset delivery, not binary patching of an installed APK.

### Important release setup
- GitHub Pages must be available for this repository with GitHub Actions as its deployment source.
- Firebase Authentication must allow the published GitHub Pages hostname in Firebase Console > Authentication > Settings > Authorized domains. The Firebase project's API configuration and database rules remain separately managed.
- The automated Android workflow currently publishes a **debug-signed APK** for testing. A production release that can install over prior production builds needs a persistent private signing keystore and GitHub Actions secrets; do not distribute the debug APK as a final store release.
- The install prompt appears after 15 seconds per browser session unless the visitor closes it. The APK download is served from the latest GitHub Release asset.
