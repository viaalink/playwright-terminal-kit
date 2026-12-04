# Moved to `@viaalink/playwright-terminal-kit`

`@accelerated-software-development/playwright-terminal-kit` is now
[`@viaalink/playwright-terminal-kit`](https://www.npmjs.com/package/@viaalink/playwright-terminal-kit).
Same API, new name. New releases appear only there.

## Switch

```bash
npm uninstall @accelerated-software-development/playwright-terminal-kit
npm install -D @viaalink/playwright-terminal-kit @playwright/test
```

Then replace `@accelerated-software-development/playwright-terminal-kit` with
`@viaalink/playwright-terminal-kit` in your imports (including `/fixtures`).

## Until you switch

This last version (0.1.1) contains no code of its own: it re-exports
`@viaalink/playwright-terminal-kit`, so existing imports keep working.

Maintained by [Viaalink](https://viaalink.com). MIT licensed.
