# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.2-canary.1] - 2026-12-22

### Changed

- Replace adapter terminology with the direct React form-state API.
- Remove the optional Formik adapter so hosts use the framework-neutral renderer and state hook.

## [0.1.2-canary.0] - 2026-12-21

### Added

- Add a built-in React state hook with validation, reset, and repeating-row support.

### Fixed

- Keep repeating-row values, errors, touched state, and stateful fields aligned after row removal.
- Synchronize file input display state after external form value resets.

## [0.1.1-canary.0] - 2026-12-15

### Fixed

- Fixed missing property in package.json

## [0.1.0-canary.0] - 2026-12-15

### Added

- Add framework-neutral React components for rendering GC Forms templates.
