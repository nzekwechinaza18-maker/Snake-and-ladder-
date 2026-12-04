# Royal Arena — new mobile application

This directory is the clean, independent mobile-first application track. It is not a stylesheet overlay on the legacy website.

## Architecture
- `index.html`: mobile app shell and bottom navigation.
- `src/main.js`: screen routing and UI composition.
- `src/styles.css`: phone-first visual system, safe areas, touch targets and responsive layouts.

## Current state
The initial shell, game selection and screen navigation are implemented. Game engines, account identity, Firebase multiplayer, friend services, persistence, and final reference-image-specific artwork are not yet integrated. Match setup deliberately displays this status instead of pretending that online gameplay works.

The existing production app remains untouched while this application is built and tested independently.