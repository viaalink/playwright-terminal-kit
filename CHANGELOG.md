# Changelog

All notable changes to `@viaalink/playwright-terminal-kit` are documented in this file.

## [0.3.0] - 2026-12-03

First release under the new name. Formerly
`@accelerated-software-development/playwright-terminal-kit` (last release 0.1.0); replace the
package name in your `package.json` and imports.

### Added
- Pixel snapshots with Playwright `toHaveScreenshot`: `PlaywrightTerminal.expectPixelSnapshot()`,
  `PlaywrightTerminal.takePixelSnapshot()` and `assertTerminalPixelSnapshot()`.
- `WebSocketClient.pause()`, `resume()` and `waitForText()`.

### Changed
- `WebSocketClient` is built on [`@viaalink/ttyd-client`](https://www.npmjs.com/package/@viaalink/ttyd-client).
- The ttyd binary is looked up via `TTYD_BIN` and `~/.local/share/viaalink/bin/ttyd`; the docs
  point at the verified static builds in
  [viaalink/ttyd-builds](https://github.com/viaalink/ttyd-builds/releases).
- Requires Node.js 20 or newer.

### Fixed
- `WebSocketClient` now works against a real ttyd: it performs ttyd's `/token` + `AuthToken`
  handshake and sends input, resize, pause and resume with ttyd's own message codes.
- `TtydServer` passes the credential to `ttyd -c` unencoded, so passwords with special
  characters work.
- `TtydServer` waits for readiness on the configured `basePath`.
- `PlaywrightTerminal.getDimensions()` reads the terminal ttyd exposes as `window.term`.
