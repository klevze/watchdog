# Changelog

All notable changes to this project are documented in this file.

## [Unreleased]

### Fixed

- Ignore patterns now apply at any depth and to directory contents. Previously files such as `.git/config`, nested `.env` or `node_modules/**` could be uploaded.
- The task queue no longer stalls after a few files when more are waiting than `concurrency` allows.
- A trailing slash in `server.remoteBaseDir` no longer causes every operation to be refused.
- `--dry-run` no longer connects to the server or writes to it.
- FTP/FTPS: a relative `remoteBaseDir` is resolved against the login directory instead of drifting with the working directory.

### Changed

- Ignore patterns follow `.gitignore` conventions: a pattern without a slash (for example `*.log`) matches at any depth.
- Tests are now part of the repository; CI runs on Node 20, 22 and 24.

## [1.0.0] - 2025-08-21

### Added

- Publish package as `watchdog` with CLI entrypoint `watchdog` (previously `watch-uploader`).
- `--dry-run` flag to preview actions without changing remote state.
- `--auth key|password` option and environment-variable fallbacks: `WATCHDOG_PRIVATE_KEY`, `WATCHDOG_PASSWORD`.
- Startup SFTP permission check: verifies the tool can list, write and remove a small file in `remoteBaseDir` and fails early on permission errors.
- Expanded unit test coverage for auth selection, large-file detection, dry-run ops, connect logic, and SFTP permission checks.

### Changed

- Consolidated runtime dependencies and updated packaging (`files` field and `.npmignore`).
- Improved CLI logging, colors, and an ASCII startup banner.

### Notes / Migration

- If you previously invoked `watch-uploader`, update automation to call `watchdog` instead.
- For CI, prefer `WATCHDOG_PASSWORD` or `WATCHDOG_PRIVATE_KEY` to avoid committing secrets in config.

