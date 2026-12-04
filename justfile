build:
    npm run build

test:
    bun test tests/

typecheck:
    npm run typecheck

lint:
    npm run lint

lint-fix:
    npm run lint:fix

format:
    npm run format

format-check:
    npm run format:check

poc:
    npx playwright test proof/

publish-dry:
    npm pack --dry-run

publish:
    npm publish --access public

ci:
    npm run typecheck
    npm run build
    bun test tests/
    npm run lint
    npm run format:check

# Pack the old package name, which only re-exports this one
legacy-pack:
    cd legacy-package && npm pack --dry-run

# Publish the forwarding release of the old name, then deprecate it (needs npm login)
legacy-publish:
    cd legacy-package && npm publish --access public
    npm deprecate "@accelerated-software-development/playwright-terminal-kit" "Moved to @viaalink/playwright-terminal-kit (same API). This name gets no new releases."
