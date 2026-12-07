# Royal Arena release checklist

Do not publish until every required item below is checked and evidenced.

## Build and automated verification
- [x] Add all nine uploaded reference images to `assets/references/`.
- [x] Pass automated JavaScript syntax, UI integration and local engine regression checks.
- [x] Build and upload an Android debug-test APK from the rewrite branch.
- [ ] Install the APK and review every screen on a physical Android phone.
- [ ] Produce a signed release APK/AAB and verify installation/update behaviour.

## Gameplay verification
- [ ] Complete Snake & Ladders local and online matches, including all player counts, teams, bots, snakes, ladders, power-ups and win conditions.
- [ ] Complete Chess matches covering legal/illegal moves, castling, en passant, promotion choices, check, checkmate and draws; verify CPU behaviour.
- [ ] Complete UNO matches covering all action cards, draw/pass flow, Wild Draw Four challenges, UNO calls/catches, turn order and win conditions.
- [ ] Review the requested raised/rotatable Chess board presentation; the current board is still 2D.

## Accounts and online services
- [x] Wire Firebase authentication, friend requests, shared friends, friend chat, friend challenges, private room-code joining, online game API calls and presence heartbeats in the rewrite app.
- [x] Add authenticated Firebase Realtime Database rules for friend calls, room voice and WebRTC signalling to `database.rules.json` on the backend branch.
- [ ] Publish the updated `database.rules.json` to the Firebase project; the Render deployment does not publish Firebase database rules.
- [ ] Verify invitations, room-code joining, synchronized matches, chat and rematches using two separate signed-in devices.
- [ ] Verify voice calls and room voice on Wi-Fi and mobile data. STUN-only calling may fail on restrictive networks without a TURN relay.
- [ ] Verify server-confirmed match results, XP awards, rank changes and duplicate-result protection end to end.
- [ ] Finish and verify shop/daily rewards and all administration permissions.

## Final release gate
- [ ] Confirm no dead buttons, placeholder actions, broken screens or gameplay-blocking defects remain.
- [ ] Verify the published build contains the correct artwork and all nine reference-led screen designs.
- [ ] Only then mark Royal Arena ready for release.
