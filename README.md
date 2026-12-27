# Spoke · AI Connect service desk

Which bike repair fits $40 and a two-hour lunch break? Compare six fictional workshop services, check the result through a real MCP tool, or ask a question using your own AI Wallet. No database, customer records or site-owned model keys.

![Spoke showing six services and a successful AI Connect MCP lookup without a wallet](docs/workshop.png)

## Run locally

Use Node 24 and npm. From this directory run

```sh
npm ci
npm run dev
```

Open the printed http://127.0.0.1 address in a top-level tab. For a built preview use `npm run build && npm run preview`. Both commands mount the MCP endpoint. Serving dist alone omits it.

1. Choose **Up to $35** and **Within 2 hours**. Safety check and Flat repair remain.
2. Press **Run list_services**. The page compares a fresh HTTP tool response to the local list. Inspect POST requests to /api/mcp in DevTools. No inference is involved.
3. Optional live check with an existing AI Wallet extension and a tool-capable account. Reload, connect if prompted, approve the local origin and submit the sample question. Check the lookup count and compare the recommendation with Flat repair ($35, 2 hr). The question is independent of the filters. Provider quota or charges can apply. Manage or revoke access in the wallet.

## How it works

The [official project](https://github.com/tensorpass/aiconnect), [JavaScript quickstart](https://tensorpass.app/docs/quickstart/javascript) and [MCP guide](https://tensorpass.app/docs/guides/mcp-tools) describe the browser and server boundary.

- **src/main.ts** uses AiConnect state, subscribe and connect. This extension-only demo sets freeAnswers to false and deliberately omits the public site key. The pinned SDK warns about this. TensorPass web sign-in, sponsored answers, Explore and connector registration are outside scope. McpToolSource announcement is disabled.
- **src/ask.ts** passes the connected session and McpToolSource to runConversation. Each question starts fresh. Four steps, three calls and a 45-second abort signal bound the request. Cancellation cannot undo provider usage. The UI requires a successful array result before showing finalAnswer as plain text. A lookup cannot guarantee the model interprets it correctly.
- **src/server.ts** creates a stateless MCP server per request. Only list_services is registered. Zod validates optional numeric ceilings and rejects unknown fields. Local HTTP hosts only, matching Origin when present, POST with a declared length up to 16 KiB. No mutation or external data access. **src/catalogue.ts** supplies both paths.
- The visitor's provider receives the conversation and tool results. The workshop endpoint receives tool arguments. The demo stores no chat history and requests no credentials. Use synthetic questions. Keep this on loopback. The Vite plugin is a local demonstration without production authentication or rate limiting.

## Verification

```sh
npm run check
CHROMIUM=/path/to/chromium npm run browser
npm audit
```

The first command runs Biome, strict TypeScript, six Node tests and Vite build. The tests use a real loopback server, TensorPass MCP client and conversation loop. Only the provider session is scripted. They check discovery, bounds, invalid requests, tool feedback, missing evidence, provider failure and cancellation.

The browser command needs a Chromium executable (default /usr/bin/chromium) and free port 4621. It checks dev and preview with external page requests blocked, regenerates the screenshot, verifies desktop and mobile layouts, runs the SDK tool and forces an endpoint failure. These checks passed on Node 24 with headless Chromium. Live extension approval, account switching and paid or free provider inference were not tested.

## License

MIT for this demo. Direct dependencies are pinned in package.json and package-lock.json. TensorPass AI Connect 0.1.27, the MCP server 2.6.0 and Node adapter 2.1.3 use Apache-2.0. Zod 4.6.7 uses MIT. Dependencies retain their own licenses and notices. No third-party bundles are included in the source archive. Independent example, unaffiliated with TensorPass.
