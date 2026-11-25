<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project layout

- `Client/` is the workspace root and the Next.js app itself (`app/`, `components/`, `lib/`).
- `packages/ui` (`@bikia/ui`) — shared visual pieces: `FlairButton`, `Loader`, `Placeholder`, `theme.css`.
- `packages/catalog` (`@bikia/catalog`) — business logic and data shape: auctions, listings.
- `packages/i18n` (`@bikia/i18n`) — dictionaries, auth messages, language/theme config.
- `packages/authorization` (`@bikia/authorization`) — roles and permissions.
- `apps/admin` — the admin dashboard (React + Vite), added later.
- Packages are wired through npm workspaces and `transpilePackages` in `next.config.mjs`.

## Code style

Run `npm run lint` (`scripts/check-style.mjs`, zero dependencies) before finishing any change. Rules:

1. No comments in `.js`, `.jsx` or `.mjs` files; comments are allowed only in `.css` files.
2. Keep logic lines at 120 characters or fewer; JSX markup may stay on one line. String content does not count toward the limit.
3. Put a blank line before every top-level function.
4. One statement per line: no `a; b;` on the same line, and no single-line blocks such as `if (x) { a(); b(); }`. Expand them over several lines.