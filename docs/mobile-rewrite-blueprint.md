# Royal Arena — Ground-up Mobile Rebuild

## Release intent

This branch is the new implementation track for Royal Arena. It is not a patch to the previous desktop-oriented interface and it must not be merged as a documentation-only redesign. The target is a phone-first Android game that feels designed for a handset from its first screen.

## Non-negotiable product constraints

- Design portrait-first for narrow Android screens, with safe-area support and thumb-reachable controls.
- No desktop sidebars, fixed desktop widths, or layouts that require horizontal scrolling.
- Treat the nine user-supplied reference screenshots as the visual source of truth. Recreate their visual language in native app screens; do not merely place the screenshots as backgrounds.
- Preserve existing game rules, accounts, Firebase identity/data, friends, room codes, matchmaking, chat, notifications, voice-call behaviour, admin permissions, update flow, and music/effects unless a specific compatibility issue is found and documented.
- Do not claim an existing feature is preserved until its code path and regression tests have been checked.
- Keep rendering lightweight: prefer CSS transforms, sprites/vector assets, and bounded animation; avoid expensive full-screen blur, continuous particle fields, and unbounded WebGL effects on low-end phones.
- Build and test on a separate branch. Do not replace the production branch or publish an APK until validation passes.

## Reference-to-screen direction

1. Chess hero / arena: metallic ivory and dark-steel pieces, luminous teal arena framing, strong board contrast.
2. Chess Club promo: compact premium game identity, teal/blue atmosphere, restrained metallic accents.
3. Chess match: board is the primary focus; raised-piece visual treatment, wooden/gold frame, compact in-game controls below the board. Board must fit the phone width without clipping.
4. UNO match: player avatars arranged around a central discard/action area; readable card faces and a hand that remains usable on narrow screens.
5. Snake & Ladders setup: lush fantasy forest/waterfall scene, clear player-count selection, human/CPU choice, board/token/dice selection.
6. UNO action/promo: playful 3D character energy, ocean/action atmosphere, expressive but performance-bounded card effects.
7. Snake & Ladders match: candy-world board, player ranking strip, large accessible dice/roll action, clear current-turn feedback.
8. Lobby/rewards/shop: adventure lobby, profile/currency header, room actions, shop/showroom/daily rewards/map navigation, concise reward dialogs.
9. Adventure world: colourful 3D board-world language, player slots, resource indicators, prominent primary action. Use this as environmental inspiration, not as a reason to crowd the match screen.

## Screen inventory

- First launch, account creation, sign-in, and guest flow.
- Royal Arena home/lobby and game selector.
- Snake & Ladders: mode selection, room creation/join, player setup, board, turn controls, power-ups, win/loss, rematch.
- Chess: mode selection, board, legal move feedback, clocks/status if supported, restart/undo/hint/pieces controls, win/draw states.
- UNO: mode selection, player seating, hand, draw/play/action card flow, wild-colour selection, turn direction, win state.
- Shared friends hub: search/add by code, requests, presence, chat, challenge friend (choose friend first, then game).
- Multiplayer rooms: room code, roster, ready state, chat and voice controls.
- Profile, leaderboard, notifications, settings, theme, music/effects, shop/rewards, and administration.
- Android update and critical-release screens.

## Implementation sequence

1. Audit existing app entry points, game state models, Firebase paths/rules, multiplayer API contracts, and Android packaging.
2. Define a modular mobile shell and navigation/state boundaries before moving game logic.
3. Build the shared mobile design system and lobby/account/social surfaces.
4. Rebuild each game screen independently around its existing rules/state contracts.
5. Integrate the shared friends/challenge/room flows and admin/settings surfaces.
6. Add responsive, accessibility, low-end-device, offline/online, and regression checks.
7. Run repository validation and Android APK build; inspect artifacts and release metadata before calling the build ready.

## Acceptance checks

- No horizontal overflow at 320, 360, 390, and  Android device widths.
- Every primary control is comfortably touch-sized and reachable in portrait.
- Chess board, UNO cards, and Snake & Ladders board remain fully visible and usable.
- Existing game logic and server-authoritative multiplayer behaviour are not silently replaced by UI-only mock behaviour.
- Firebase security rules remain restrictive; no new client authority over match state.
- Service-worker cache versioning and Android update manifest are consistent with the release.
- Syntax, architecture, smoke, API health, CORS, and Android build checks pass.
