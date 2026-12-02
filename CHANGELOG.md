# Changelog

All notable changes to `@viaalink/playwright-terminal-kit` are documented in this file.

## [0.3.0] - 2026-12-02

### Changed
- Renamed package from `@accelerated-software-development/playwright-terminal-kit` to `@viaalink/playwright-terminal-kit`.
- Replaced custom WebSocket protocol framing in `WebSocketClient` with `@viaalink/ttyd-client`, using real `ttyd` `/token` + `AuthToken` handshake and real message codes (`INPUT '0'`, `RESIZE_TERMINAL '1'`, `PAUSE '2'`, `RESUME '3'`).
- Updated binary lookup (`TTYD_BIN`, `~/.local/share/viaalink/bin/ttyd`) and docs to point at verified static builds from `https://github.com/viaalink/ttyd-builds/releases`.
- Added `legacy-package/` shim for `@accelerated-software-development/playwright-terminal-kit@0.2.1`.

### Added
- `toHaveScreenshot`-based pixel snapshots: `PlaywrightTerminal.expectPixelSnapshot()`, `PlaywrightTerminal.takePixelSnapshot()`, and `assertTerminalPixelSnapshot()`.
- `WebSocketClient.pause()`, `resume()`, and `waitForText()` convenience methods backed by `@viaalink/ttyd-client`.
- Real `ttyd` integration tests covering special-character `-c` auth passwords and live WebSocket execution/resize.

### Fixed
- `TtydServer` now passes raw `username:password` to `ttyd -c` instead of `encodeURIComponent`-encoding it (fixing auth mismatches for passwords containing special characters).
- `TtydServer` readiness probe now respects custom `basePath`.
- `PlaywrightTerminal.getDimensions()` now reads `window.term` exposed by `ttyd`.
