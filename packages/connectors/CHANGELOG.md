# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.5] - 2026-12-08

- Switch package management to pnpm.

## [3.0.3] - 2026-11-02

- Update AWS SDK packages to latest versions

## [3.0.4] - 2026-12-04

- Update Node.js type definitions to v26.

## [3.0.2] - 2026-09-17

- Update AWS SDK packages to latest versions

## [3.0.1] - 2026-08-04

- Pass error reason through Error message instead of using a custom `ErrorWithCause` class

## [3.0.0] - 2026-07-02

- Rework `GCNotifyConnector` and `Notification` modules to prepare for new notification pipeline

## [2.2.22] - 2026-06-16

- Remove unused input for `sendImmediate` function

## [2.2.21] - 2026-06-15

- Update AWS SDK packages to latest versions

## [2.2.20] - 2026-05-11

- Update AWS SDK packages to latest versions

## [2.2.19] - 2026-03-24

- Update TypeScript to 6.0.2

## [2.2.18] - 2026-03-19

- Update AWS SDK packages to latest versions

## [2.2.17] - 2026-02-23

- Update postgres connector to use ssl

## [2.2.16] - 2026-01-06

- Update AWS-SDK packages

## [2.2.15] - 2026-01-06

- Add connector dependencies

## [2.2.14] - 2025-12-15

- Add notification helpers
- Add utils for AWS

## [2.2.13] - 2025-10-27

- Update AWS SDK package from version `3.917.0`

## [2.2.12] - 2025-10-09

- Enable HttpAgent keepAlive for GC Notify API calls

## [2.2.11] - 2025-10-08

- Replace Got with Axios in dependency list
- Enable code splitting in TSdown because of an incompatibility with recent Yarn upgrade

## [2.2.10] - 2025-10-03

- Update AWS SDK package from version `3.901.0`

## [2.2.9] - 2025-10-03

- Bump yarn

## [2.2.8] - 2025-10-01

- Bump yarn

## [2.2.7] - 2025-09-22

- Update AWS SDK package from version `3.893.0`

## [2.2.6] - 2025-09-15

- Update AWS SDK package from version `3.888.0`


## [2.2.5] - 2025-09-15

### Changed

- Update Yarn to version 4.9.4

## [2.2.4] - 2025-08-25

### Changed

- Update AWS SDK package from version `3.873.0`


## [2.2.3] - 2025-08-05

### Changed

- Update AWS SDK package from version `3.859.0`

## [2.2.2] - 2025-08-08

### Changed

- Update AWS SDK package from version `3.840.0`

### Changed

- Update Yarn to version 4.9.4

## [2.2.1] - 2025-06-23

### Changed

- Update Yarn to version 4.9.2

## [2.2.0] - 2025-06-20

### Changed

- Replace Got with Axios

## [2.1.0] - 2025-06-12

### Changed

- Replace Axios with Got

## [2.0.4] - 2025-06-10

### Changed

- Update AWS SDK package from version `3.750.0` to `3.826.0`

## [2.0.3] - 2025-06-06

### Changed

- Improve timeout detection when calling GC Notify

## [2.0.2] - 2025-04-09

### Changed

- Update Axios package from version `1.7.9` to `1.8.4`

## [2.0.1] - 2025-04-07

### Added

- CHANGELOG.md file

## [2.0.0] - 2025-03-26

### Removed

- Localstack support for Postgres connector

## [1.0.0] - 2025-02-18

### Added

- GCNotify connector class
- Postgres connector class