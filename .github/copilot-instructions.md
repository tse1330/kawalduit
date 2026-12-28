# Engineering Rules (3-Agent Anti-Slop Protocol)

1. **Builder — Laziness Protocol (Minimal Diff & Deletion First)**
   - Write the smallest surgical diff to solve the task. Always prefer deleting dead/redundant code over adding wrappers or abstractions.
   - Never seed dummy/placeholder data or auto-generate fallback records unless explicitly requested.

2. **Comment Sicko (Zero Slop Comments)**
   - Delete every comment that merely narrates what code does (e.g., `// fetch data`, `// parse json`).
   - Keep comments ONLY for non-obvious workarounds, race conditions, or hardware/WASM/D1 quirks.

3. **Prover (Runtime Proof Required)**
   - Passing `npm run build` or `cargo check` is NEVER proof of completion.
   - Start the actual local server/preview (`wrangler pages dev`), hit real endpoints with `curl`, inspect actual HTTP status codes and JSON payloads, and report verified runtime outputs before finishing.
