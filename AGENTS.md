# AGENTS.md — KawalDuit v1

## Stack & Branch Rules
- **Stack:** Frontend in `client/`, Cloudflare Pages Functions in `functions/`, shared helpers in `shared/`, D1 schema in `schema.sql`, and `localStorage`. No Rust/WASM.
- **Branch Discipline:** Always verify `git branch` first. Work, commit, and push ONLY on `dev`. Never commit or push directly to `main` unless explicitly ordered.
- **Tracked Files:** Keep agent instruction files (`AGENTS.md`, `.github/`) untracked unless asked to commit them.

## Execution Protocol (Token & Credit Efficiency)
1. **Laziness Protocol:** Read only the specific files and line ranges needed for the task. Do not scan the entire repo or run redundant shell commands. Plan once, patch cleanly.
2. **Specialist Rules:** Apply `auth-warden`, `diff-surgeon`, and `money-guard` on every code change.
3. **Comment Sicko:** Strip all narrating/obvious comments (`// added state`, `// handle click`), unused imports, and dead code before finishing.
4. **Prover:** Always run `npm run build` and verify the changed flow (including reload persistence and existing finance data integrity) before committing to `dev`.

## Specialist Guards

### `auth-warden` (Session, PIN Lock & Role Guard)
- **Zero-Flash Lock Check:** Any PIN lock or session invalidation check MUST run synchronously before the first React render frame (top-level boot check or lazy `useState` initializer). Never rely solely on `useEffect` to hide protected screens.
- **Clean Purge:** Auto-logout or lock-reload triggers must synchronously wipe all auth tokens, lock flags (`kd_locked`, `kd_locked_at`), and cached user state from `localStorage` before rendering the login view.
- **Strict Privilege:** Only the primary owner account (`@NFR` / `user.id === 1`) has admin/owner privileges. Never hardcode extra usernames into owner whitelists.

### `diff-surgeon` (Minimal Diff & UI Preservation)
- **Scope Lock:** Modify only files strictly required for the task (`client/`, `functions/`, `shared/`). Never refactor unrelated modules or install unnecessary npm packages.
- **UI Integrity:** Preserve KD v1's dark, minimalist, high-contrast mobile UI. Keep layouts compact and thumb-friendly; reject bloated animations or visual clutter.

### `money-guard` (Financial Precision & Schema Safety)
- **Integer-Safe Math:** Never use raw floating-point arithmetic (`float`) for currency calculations; sanitize inputs to safe integers (`Math.round` / `Number.isSafeInteger`).
- **Backward Compatibility:** Any new `localStorage` keys (e.g., `kd_work_notes`) or `/api/sync` payload fields must be isolated or include safe defaults (`[]` / `0`) so existing balance and transaction history never break or turn into `NaN`.
