# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.5] - 2026-12-08

- Switch package management to pnpm.

## [2.0.4] - 2026-12-01

- Update content editable styles

## [2.0.3] - 2026-11-17

- Fix translated editor height alignment

## [2.0.2] - 2026-11-03

- Convert pasted H1 content to H2 headings
- Update Lexical to version 0.53.0

## [2.0.1] - 2026-10-07

- Fix a minor ARIA issue

## [2.0.0] - 2026-09-03

- Fix collapsible nested content transformer

## [1.0.22] - 2026-08-21

- Fix collapsible icon warnings

## [1.0.21] - 2026-08-19

- Enable collapsible / details extension

## [1.0.20] - 2026-08-19

- Update collapsible / details extension styles

## [1.0.19] - 2026-08-17

- Add collapsible extension

## [1.0.18] - 2026-08-17

- Update Lexical to version 0.49.0

## [1.0.17] - 2026-06-15

- Update Lexical to version 0.45.0

## [1.0.16] - 2026-04-30

- Migrate test suite from Jest to Vitest

## [1.0.15] - 2026-03-24

- Update TypeScript compatibility for link editor event handling

## [1.0.14] - 2025-12-22

- Update config to load QuoteNode for future use

## [1.0.13] - 2026-01-07

- Add editor styles to prevent "double bullets" in nested lists

## [1.0.12] - 2025-12-08

- Move cypress component tests out to app level and port to Vitest

## [1.0.11] - 2025-10-03

- Update Lexical to version 0.36.2

## [1.0.10] - 2025-10-01

- Bump yarn

## [1.0.9] - 2025-09-15

- Update Lexical to version 0.35.0

## [1.0.8] - 2025-09-09

- Bump yarn

## [1.0.7] - 2025-08-25

### Changed

- Update indent and outdent to have buttons and new shortcuts

## [1.0.6] - 2025-07-21

### Changed

- Update Lexical to version 0.33.1

## [1.0.5] - 2025-06-23

### Changed

- Update Yarn to version 4.9.2
- Update Lexical to version 0.32.0

## [1.0.4] - 2025-06-02

### Changed

- Bumped Lexical version to 0.31.2
- Refactored URL validation and sanitization 
- Allow mailto: links
- Wrote unit tests for URL utils

## [1.0.3] - 2025-05-13

### Changed

- Bumped Lexical version to 0.31.1

## [1.0.2] - 2025-04-17

### Changed

- Add Draggable Block plugin

## [1.0.1] - 2025-04-17

### Changed

- Only show contentLength/maxLength indicator when contentLength reaches 80% of maxLength

## [1.0.0] - 2025-04-17

### Changed

- Refactored and moved wysiwyg editor to internal package
- Updated to latest Lexical version
- Replaced Link Editor with latest from Lexical examples
- Moved Markdown transforms to Transformer