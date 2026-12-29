# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.7] - 2026-12-09

- Add repository metadata for npm provenance validation.

## [1.2.6] - 2026-12-09

- Switch from tsx to pure node cli command

## [1.2.5] - 2026-12-08

- Switch package management to pnpm.

## [1.2.3] - 2026-11-02

- Update AWS SDK packages to latest versions

## [1.2.4] - 2026-12-04

- Update Node.js type definitions to v26.

## [1.2.2] - 2026-10-29

- Add the `nagwareEnabled` app setting to control overdue-response banners and download restrictions, disabled by default.

## [1.2.1] - 2026-10-26

- Add response download Zip file size limit 

## [1.2.0] - 2026-10-21

- Adds Group[En|Fr] and type properties/columns to Settings
- Fixture settings.ts is now canonical for Settings and related properties
- Updates seeder to Update and Delete settings in addition to Create based on the fixture

## [1.1.13] - 2026-10-14

- Add client error reporting setting

## [1.1.12] - 2026-09-17

- Update AWS SDK packages to latest versions

## [1.1.11] - 2026-09-14

- Add hCaptcha enabled app setting

## [1.1.10] - 2026-08-12

- Remove the previously added additional address complete setting

## [1.1.9] - 2026-08-12

- Add Another Address complete setting

## [1.1.8] - 2026-08-11

- Add Address complete settings

## [1.1.7] - 2026-07-29

- Removed migration process for legacy forms with no set `formPurpose`

## [1.1.6] - 2026-07-27

- Added migration process for legacy forms with no set `formPurpose`

## [1.1.5] - 2026-07-22

- Republish package following failed NPM publication

## [1.1.4] - 2026-07-21

- Republish package following failed NPM publication

## [1.1.3] - 2026-07-16

- Add additional template fixture for development

## [1.1.2] - 2026-06-15

- Update AWS SDK packages to latest versions

## [1.1.1] - 2026-06-12

- No change. Reason: previous version did not get push to NPM

## [1.1.0] - 2026-05-29

### Added

- Add template version persistence tables and exported Prisma types for draft and published form versioning.

## [1.0.9] - 2026-05-11

- Update AWS SDK packages to latest versions

## [1.0.8] - 2026-05-05

### Changed

- Reworked SSL implementation

## [1.0.7] - 2026-05-04

### Fixed

- Added missing `global-bundle.pem` file to `dist` output folder

## [1.0.6] - 2026-05-04

### Fixed

- Fixed Prisma Studio connection URL

## [1.0.5] - 2026-04-30

### Changed

- Only use SSL connection for connecting to AWS RDS

## [1.0.4] - 2026-04-29

### Removed

- Added edit edit lock presence setting

## [1.0.3] - 2026-04-29

### Added

- Added edit lock idle timeout setting

## [1.0.2] - 2026-04-28

### Changed

- Specify connection URL when launching Prisma Studio

## [1.0.1] - 2026-04-27

### Changed

- Tweaked scripts in package.json

## [1.0.0] - 2026-04-17

### Changed

- Refactored and moved prisma to internal package
