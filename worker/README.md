# ForeverTAS condition helper (Cloudflare Worker)

Backend for `forevertas/conditions/`. It holds the Anthropic API key, asks Claude (`claude-opus-5-5`, low effort) to turn a plain-words request into ForeverTAS condition lines, checks them with `forevertas/conditions/validate.js`, and gives Claude one chance to fix any line the checker rejects.

Guard rails:
- Only answers pages listed in `ALLOWED_ORIGINS` (`wrangler.toml`).
- 6 requests a minute per visitor and 30 a minute in total (Workers rate limiting bindings).
- Requests over 400 characters are refused; the system prompt only allows the simple subset in `catalog.js`, and a request outside it comes back as "too complex".

## Deploy (once)

```sh
cd worker
npm install
npx wrangler login                        # opens Cloudflare in the browser
npx wrangler secret put ANTHROPIC_API_KEY # paste the key from console.anthropic.com
npx wrangler deploy                       # prints https://forevertas-conditions.<you>.workers.dev
```

Then put that URL in `HELPER_URL` at the top of `forevertas/conditions/app.js` and push.
Set a monthly spend limit for the key in the Anthropic Console as a last line of defence.

## Develop

Create `worker/.dev.vars` (ignored by git):

```
ANTHROPIC_API_KEY=sk-ant-...
ALLOWED_ORIGINS=http://localhost:8000
```

Run `npx wrangler dev`, serve the repo root with `python3 -m http.server 8000`, and open
`http://localhost:8000/forevertas/conditions/?helper=http://localhost:8787`.
`ANTHROPIC_BASE_URL` in `.dev.vars` points the Worker at a mock server for offline tests.

Checker tests: `npm test` (or `node --test forevertas/conditions/validate.test.mjs` from the repo root).

## Roll back

`npx wrangler rollback` returns to the previous deployment. `npx wrangler delete` removes the Worker; the page then shows "Could not reach the helper".
