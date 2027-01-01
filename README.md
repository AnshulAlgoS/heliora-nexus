# HelioRa Nexus

A Chrome (Manifest V3) extension that tells you why the page you are on looks risky, using rules that run inside your browser. An optional local workspace adds a signed case ledger and AI explanations.

<p>
  <img src="docs/popup-risk.png" width="300" alt="Popup on a test lookalike page: High-risk signals, followed by the reasons">
  <img src="docs/popup-clear.png" width="300" alt="Popup in dark mode on example.com: No warning signs matched">
</p>

Screenshots are from the built extension in Chromium, on test pages.

## Install the extension (no server needed)

```bash
git clone https://github.com/AnshulAlgoS/heliora-nexus
cd heliora-nexus
npm run build            # copies the engine into dist/extension
```

Open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick `dist/extension`. Load that folder, not `extension/`, which has no engine in it. `npm run build` needs Node and the `zip` command.

What works on its own: the per-tab verdict and reasons, the pause on risky sign-in forms, the ad, tracker, cookie-banner and pop-up blocking. Nothing about the pages you visit is sent anywhere unless you pair a workspace.

### Permissions

| Permission | Used for |
| --- | --- |
| Access to http and https sites | Reading page structure (forms, headings, instruction-like text) and blocking pop-ups |
| `declarativeNetRequest` | The ad, tracker and pop-up rule lists |
| `activeTab` | Counting what was blocked on the tab when you open the popup |
| `webNavigation` | Closing tabs a page opens by itself |
| `storage` | Your switches, counters and the latest result |
| `alarms` | A heartbeat to the local workspace, only after you pair it |

## Features

- **Verifiable AI.** A deterministic checker rejects any LLM sentence the evidence does not support (safety certifications, invented domains or numbers, capability claims). The engine also computes counterfactuals ("which signal would flip this verdict"); the LLM only narrates them.
- **AI-agent injection defense.** Detects concealed text that tries to steer AI assistants or scanners reading a page. Only text that already looks like instructions leaves the page.
- **Campaign correlation.** Scans on different hosts that share a credential collector or IP range are linked into one campaign, locally.
- **Signed, replayable verdicts.** Every ledger entry is Ed25519-signed beside a SHA-256 hash chain. Each scan stores its redacted input and an engine-version hash, so any verdict can be re-derived.

## Detection and scale

- **28 explainable signal types** (`SIGNALS` in `shared/engine.js`), including homoglyph-aware brand impersonation, fake human-verification (ClickFix) lures, tech-support and wallet-drainer wording, card forms on risky pages, insecure form submission, free-hosting and shortener abuse, and AI-agent injection. A test fails if a catalogued signal can no longer fire.
- **Fleet-ready ingestion:** each browser enrols with its own revocable token (`POST /api/devices`), scans are tagged per device, and campaigns link across devices.
- **Append-only JSONL ledger** (O(1) per write; legacy `ledger.json` migrates automatically) and inverted-index campaign correlation.
- **Policy and keys:** signed, versioned policy bundles (`POST /api/policy`), per-organisation Ed25519 keyring with rotation (`POST /api/keys/rotate`), and edge-to-hub sync (`GET /api/sync/batch`, `POST /api/hub/register`, `POST /api/hub/ingest`).
- **Accuracy (URL only, no page content):** `npm run accuracy` style test (`node scripts/accuracy.js <phishing-urls> <tranco-csv>`) on 5,000 random real phishing URLs from the public Phishing.Database feed versus 5,000 top sites: about 64% get at least one signal, 8% reach "elevated", 0.5-0.9% reach "critical"; false positives are 1.8% (any signal) and 0.6% (elevated). Most phishing detection value comes from page-level signals the URL test cannot see.
- `npm run bench` measures throughput on your machine and writes the numbers the site shows.

## Architecture

```
Chrome extension (MV3): content script + popup -> rules engine (shared/engine.js) -> verdict and reasons
                 |
                 |  optional, only after pairing
                 v
local server (127.0.0.1) -> hash-chained ledger + signatures (server/store.js, signing.js)
                         -> LLM explainer -> claim verifier (server/ai.js, verify-claims.js)
```

Page text, form values and cookies never reach the LLM; it receives structured findings only.

## Run the optional workspace

```bash
npm install
cp .env.example .env     # optional: add a provider key to enable AI briefs
npm run dev              # http://127.0.0.1:4381
npm test
npm run build:site   # static landing + download site in ./site (deploy on any static host)
```

Verify an exported evidence bundle independently:

```bash
node scripts/verify-bundle.js nexus-evidence.json
```

## Limits

- This does not make browsing safe. It is a set of rules: pages that avoid them show no warning, and legitimate pages can trigger them.
- The submit pause covers forms submitted through the browser's `submit` event. Pages that send credentials with their own script are not paused.
- The popup's blocked-request count comes from Chrome and covers the last five minutes.
- The signing key lives in the workspace, so signatures prove origin, not external anchoring.

## License

MIT
