# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [2.0.0] - 2026-12-15

- Replace `Announce` with `AnnounceLiveRegion`, with built-in visually hidden styles.
- Route each announcement to one root or modal host, restoring the previous host when a modal closes.
- Replace `useAllowDuplicateAnnouncer` and `AllowDuplicateAnnouncer` with `useAnnounce` for debounced feedback and cancellation of pending updates.
- Add per-message language metadata, duplicate suppression, and an option to publish repeated messages.
- Add opt-in routing logs to help debug announcements.
- Ship TypeScript source directly, so your app needs to transpile the package. Import from `@gcforms/announce` rather than internal files.

## [1.0.6] - 2026-12-08

- Switch package management to pnpm.

## [1.0.5] - 2026-06-11

- Add announce Priority to exports

## [1.0.4] - 2026-03-26

- Add useAllowDuplicateAnnouncer

## [1.0.3] - 2025-12-29

- Complete Enum Removal

## [1.0.2] - 2025-10-01

- Bump yarn

## [1.0.1] - 2025-09-09

- Bump yarn

## [1.0.0] - 2025-04-17

### Changed

- Create announce package
