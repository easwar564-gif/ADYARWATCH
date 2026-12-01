# ADYARWATCH — Monsoon Atlas Disaster Assessment & Rescue Command Centre

**Tagline:** *SEE THE DISASTER. IDENTIFY THE RISK. COORDINATE THE RESCUE.*

ADYARWATCH is a full-stack disaster assessment, geographic intelligence, and rescue prioritization prototype focused on the **Adyar River Flood Corridor in Chennai, Tamil Nadu, India** (Chembarambakkam Reservoir, Thiruneermalai, Manapakkam, Jafferkhanpet, Saidapet, Kotturpuram, and Adyar Creek).

---

## Problem Statement Mapping

| Requirement | ADYARWATCH Capability | Implementation & Verification |
| --- | --- | --- |
| Analyse satellite/drone disaster imagery | Server-side multimodal vision triage via `@google/genai` (`gemini-4-hydrogen`) with strict JSON schema validation and labelled demonstration fallback | `server.ts`, `src/hooks/useAssessment.ts`, `src/types/api.ts`, `src/__tests__/serverApi.test.ts` |
| Identify affected areas & infrastructure risks | Structured extraction of visible water, road obstructions, structural indicators, and 7 study-zone profiles | `src/components/DisasterAssessmentView.tsx`, `src/components/AiIntelligenceView.tsx` |
| Evaluate geographic & photogrammetry telemetry | GSD, ground swath, oblique nadir offset, and non-negotiable GCP/reference validation gates | `computeAgent2Photogrammetry` in `src/data/adyarCorridorData.ts`, `src/__tests__/routingAndRisk.test.ts` |
| Live external hazard context (honest provenance) | Live Open-Meteo precipitation & GloFAS discharge feed cached for 10 min and factored deterministically into risk scoring | `GET /api/conditions` in `server.ts`, `src/components/command/LiveConditionsCard.tsx` |
| Coordinate rescue priorities & routing | Deterministic multi-factor triage (`0.35·Hazard + 0.25·Exposure + 0.25·Vulnerability + 0.15·Accessibility`), What-If tide gauge, and Dijkstra routing | `computeZoneRiskScores` & `runDijkstraRoute` in `src/data/adyarCorridorData.ts`, `src/components/RescueOperationsView.tsx` |
| Field-ready outputs & auditability | RFC-7946 GeoJSON, CSV, and JSON dossier exports with provenance tags and simulation disclaimers | `src/utils/exportBuilders.ts`, `src/__tests__/exports.test.ts` |

---

## Architecture

```text
+-------------------------------------------------------------------+
| React 19 + Vite SPA (Lazy-loaded Station Modules, WCAG 2.2 AA)    |
|  - Command Centre + LiveConditionsCard + ImpactLimitationsPanel   |
|  - Disaster Imagery Intake (useAssessment + 10 MB Client Check)   |
|  - 3 AI Intelligence Modules (Vision, Photogrammetry, Triage)     |
|  - Geographic Atlas (OpenStreetMap + Survey Sheet Fallback Table) |
|  - Rescue Ops (What-If Tide Sliders + Dijkstra Shortest Path)     |
|  - Reports & Exports (JSON / CSV / GeoJSON Builders)              |
+-------------------------------+-----------------------------------+
                                | HTTPS / JSON (/api/*)
                                v
+-------------------------------------------------------------------+
| Express 4 Backend (server.ts — createApp factory)                 |
|  - Helmet (prod CSP), compression, trust proxy, x-powered-by off  |
|  - Global /api limiter (120/min) + /api/assess limiter (30/min)   |
|  - GET  /api/health      -> config & model availability           |
|  - GET  /api/conditions  -> Open-Meteo Weather & Flood (10m cache)|
|  - POST /api/assess      -> Magic-byte check -> Zod -> Gemini API |
+-------------------------------+-----------------------------------+
                                |
          +---------------------+---------------------+
          v                                           v
+--------------------+                     +------------------------+
| Google Gemini API  |                     | Open-Meteo Weather &   |
| (@google/genai)    |                     | GloFAS Flood APIs      |
| 45s timeout + Zod  |                     | 5s timeout + 10m cache |
+--------------------+                     +------------------------+
```

---

## Live External Conditions & Deterministic Risk Formula

Each of the 7 Adyar River corridor zones is scored deterministically on a `0–100` scale:

```text
effectiveHazard        = clamp(baseHazard + floodSeverityDelta + rainfallHazardBonus, 0, 100)
effectiveExposure      = clamp(baseExposure + round(floodSeverityDelta * 0.25), 0, 100)
effectiveVulnerability = clamp(round(baseVulnerability * vulnerabilityMultiplier), 0, 100)
effectiveAccessibility = clamp(baseAccessibility + blockedRoadPenalty, 0, 100)

score = round(
  0.35 * effectiveHazard +
  0.25 * effectiveExposure +
  0.25 * effectiveVulnerability +
  0.15 * effectiveAccessibility
)
```

- When `/api/conditions` returns verified Open-Meteo rainfall (`precipitationMm`), `rainfallHazardBonus = min(15, round(precipitationMm * 0.5))`.
- If Open-Meteo is unreachable, `/api/conditions` degrades gracefully to `status: "DATA_UNAVAILABLE"` with `rainfallHazardBonus = 0`.

---

## API Reference

### `GET /api/health`
Returns server and Gemini configuration readiness (never exposes secrets).
```json
{
  "status": "operational",
  "geminiConfigured": false,
  "model": null,
  "adkIntegrated": false,
  "mode": "DEMONSTRATION_MODE",
  "timestamp": "2026-11-30T12:00:00.000Z"
}
```

### `GET /api/conditions`
Fetches live Open-Meteo Weather (`13.0°N, 80.2°E`) and GloFAS Flood river discharge with a 10-minute server cache and 5-second upstream timeout.
```json
{
  "provenance": "VERIFIED_EXTERNAL",
  "available": true,
  "status": "LIVE",
  "source": "Open-Meteo Weather & GloFAS Flood API (13.0°N, 80.2°E)",
  "coordinates": { "lat": 13.0, "lon": 80.2 },
  "fetchedAt": "2026-11-30T12:00:00.000Z",
  "cacheHit": false,
  "precipitationMm": 4.2,
  "rainMm": 4.2,
  "weatherCode": 61,
  "riverDischargeM3s": 18.4,
  "notice": "Live meteorological and/or modelled river discharge values fetched from Open-Meteo."
}
```

### `POST /api/assess`
Accepts base64-encoded JPEG, PNG, or WebP imagery (`<= 10 MB`) plus metadata (`disasterType`, `imageModality`, `locationName`, `observationNotes`).
- **200 OK (Gemini enabled)**: `{ "provenance": "AI_ESTIMATE", "isDemonstrationFallback": false, "modelUsed": "gemini-4-hydrogen", "sanitizedInput": { ... }, "agent1": { ... } }`
- **200 OK (no `GEMINI_API_KEY`)**: `{ "provenance": "SIMULATED_DEMO", "isDemonstrationFallback": true, "notice": "DEMONSTRATION ANALYSIS...", "agent1": { ... } }`
- **400 / 413**: Missing/invalid base64, unsupported file signature, or payload > 10 MB.
- **429**: Per-IP rate limit exceeded (`30 req/min` on `/api/assess`, `120 req/min` globally on `/api`).
- **502**: Upstream Gemini timeout/error, malformed model JSON (`INVALID_MODEL_JSON`), or schema mismatch (`INVALID_MODEL_SCHEMA`) — never leaks upstream error internals.

---

## Security

- **File Verification**: Binary magic-byte inspection (`detectImageMimeFromMagicBytes`) allows only JPEG, PNG, and WebP up to 10 MB (base64 + Express body parser cap).
- **Input Sanitization**: `sanitizeTextInput` strips angle brackets (`<`/`>`), control characters, and collapses whitespace with strict length limits before building prompts.
- **Headers & Abuse Protection**: `helmet` (strict production CSP, `strict-origin-when-cross-origin`), `x-powered-by` disabled, `trust proxy`, tiered `express-rate-limit`, and JSON 404/error handlers.
- **Key & Output Hygiene**: `GEMINI_API_KEY` stays strictly server-side; `JSON.parse` + Zod validation (`Agent1VisionAssessmentSchema`) enforce typed model outputs with a 45s timeout.

---

## Testing

All automated tests run via Vitest (`jsdom` + Testing Library + Supertest + `@vitest/coverage-v8`):

```bash
# Run full test suite
npm test

# Run tests with V8 coverage report (text-summary, lcov, json-summary)
npm run test:coverage

# Run full CI gate locally (lint + typecheck + coverage + production build)
npm run ci
```

**What is covered:**
- `src/__tests__/serverApi.test.ts`: `sanitizeTextInput`, `detectImageMimeFromMagicBytes`, `/api/health`, `/api/conditions` (live mock, 10-min cache, graceful unavailable fallback), `/api/assess` (mocked `@google/genai` success & prompt sanitization, upstream error redaction, malformed JSON/schema `502`, magic-byte/base64 `400`, `413` size cap, `429` rate limiting, `404` unknown API route, production CSP headers).
- `src/__tests__/routingAndRisk.test.ts`: Dijkstra shortest path, blocked-road rerouting, unreachable & same-node cases, deterministic risk scoring, monotonicity under flood surge and Open-Meteo rainfall bonus, `computeAgent2Photogrammetry` GSD/swath/oblique offset/GCP gates.
- `src/__tests__/exports.test.ts`: JSON, CSV (RFC-4180 escaping), and RFC-7946 GeoJSON exports with provenance and simulation disclaimers.
- `src/__tests__/pagesRender.test.tsx`: Mounts `App` and all 6 station views, enforces accessible names on every `<input>`, `<select>`, and `<textarea>`, checks keyboard navigation, alert announcements, and What-If slider updates.

---

## Setup, Environment Variables & Deployment

### Local Development
```bash
npm install
cp .env.example .env
npm run dev
```

### Environment Variables
- `GEMINI_API_KEY` — Server-side Google Gemini API key (optional locally; enables live `/api/assess` estimates).
- `GEMINI_MODEL` — Gemini model alias (defaults to `gemini-4-hydrogen`).
- `PORT` — HTTP port (defaults to `3000`).
- `TRUST_PROXY` — Express `trust proxy` hop count (defaults to `1`).
- `APP_URL` — Public service URL.

### Production Deployment (Render)
Configured via `render.yaml`:
- Build command: `npm ci --include=dev && npm run build`
- Start command: `npm start` (`NODE_ENV=production tsx server.ts`)
- Health check path: `/api/health`

---

## Data Integrity & Limitations

ADYARWATCH strictly separates four provenance classes:
1. **Verified External Data**: Live Open-Meteo Weather & GloFAS Flood (`GET /api/conditions`), cached 10 minutes; official PWD reservoir sluice telemetry, hospital bed counts, and municipal road closures remain **`DATA UNAVAILABLE`**.
2. **User-Uploaded Observations**: Imagery and field notes submitted during the current browser session.
3. **AI-Generated Estimates**: Visual assessments returned by Gemini, labelled strictly as unverified model estimates requiring field confirmation.
4. **Simulated Demonstration Data**: Corridor baseline risk profiles, flood-zone polygons, What-If simulations, and the sample Dijkstra road graph.

**Operational Guardrails:**
- Exact GPS coordinates are **never** invented from image pixels alone.
- Geolocation accuracy of `<= 10 m` is **never** claimed without validated GCP/reference survey data.
- Sample Dijkstra routes are **not** verified safe operational emergency routes.
