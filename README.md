# ADYARWATCH — Monsoon Atlas Disaster Assessment & Rescue Command Centre

**Tagline:** *SEE THE DISASTER. IDENTIFY THE RISK. COORDINATE THE RESCUE.*

ADYARWATCH is a full-stack disaster assessment, geographic intelligence, and rescue prioritization prototype focused on the **Adyar River Flood Corridor in Chennai, Tamil Nadu, India** (Chembarambakkam Reservoir, Thiruneermalai, Manapakkam, Jafferkhanpet, Saidapet, Kotturpuram, and Adyar Creek).

---

## Overview & Features

- **Monsoon Atlas Cartographic UI**: Warm Survey-of-India inspired parchment theme (`#F3EBDD`) with an optional **Night Watch** aubergine theme (`#1A1020`), Fraunces/Bricolage Grotesque/JetBrains Mono typography, topographic contours, custom SVG tide-dial and sediment strata charts, and accessible hatch patterns paired with text labels.
- **Disaster Imagery Intake & Gemini Vision Assessment**: Upload satellite, SAR, or UAV imagery (JPEG, PNG, WebP up to 10 MB) or load built-in corridor sample frames for structured analysis via `@google/genai` (`gemini-4-hydrogen`), with automatic fallback to a clearly labelled **DEMONSTRATION ANALYSIS** when `GEMINI_API_KEY` is absent.
- **Three Modular AI Intelligence Agents** (implemented as transparent specialist modules; Google ADK is not claimed unless integrated):
  - **Agent 01 — Vision & Damage Assessment**: Identifies visible water, structural indicators, road obstructions, and assets in structured JSON.
  - **Agent 02 — Geolocation & Photogrammetry**: Computes Ground Sample Distance (GSD), ground swath, and oblique offset from camera telemetry while enforcing `REFERENCE DATA REQUIRED — ACCURACY NOT VALIDATED` whenever Ground Control Points (GCPs) or reference orthomosaics are missing.
  - **Agent 03 — Spatial Triage & Rescue Commander**: Transparent deterministic scoring across all 7 corridor locations (`0.35·Hazard + 0.25·Exposure + 0.25·Vulnerability + 0.15·Accessibility`).
- **Interactive Geographic Map**: Leaflet map using OpenStreetMap standard tiles styled with a warm sepia cartographic filter, custom geometric markers, layer filters, and an automatic offline **Survey Sheet Fallback** vector map.
- **Rescue Operations & What-If Simulation**: Interactive flood-severity and vulnerability sliders, simulated road blockages, and **Dijkstra shortest-path** routing over a sample corridor road graph.
- **Reports & Exports**: Client-side downloads for **JSON**, **CSV**, and **GeoJSON** bundles containing observation metadata, risk scores, provenance tags, and simulation disclaimers.

---

## Setup & Local Development

### Prerequisites
- Node.js 20+ (Node 22 recommended)
- npm

### Installation
```bash
npm install
```

### Environment Variables
Copy `.env.example` to `.env` (never commit `.env`):
```bash
cp .env.example .env
```
Variables:
- `GEMINI_API_KEY`: Server-side Google Gemini API key (configured via Secrets in AI Studio or `.env` locally). Never exposed to frontend bundles. If omitted, `/api/assess` returns a clearly labelled `DEMONSTRATION ANALYSIS` fallback.
- `PORT`: Optional server port (defaults to `3000`).
- `APP_URL`: Optional hosted application URL.

### Running the Application
```bash
# Development (Express backend + Vite middleware on port 3000)
npm run dev

# Production build & start
npm run build
npm start
```

---

## Testing & Verification

Run the automated test suite (Vitest + Testing Library + Supertest):
```bash
npm test
```

Run TypeScript type-checking and production build:
```bash
npm run lint
npm run build
```

---

## Architecture

- **`server.ts`**: Express server protected with `helmet` headers and `express-rate-limit` on `/api/assess`. Performs binary magic-byte verification (JPEG/PNG/WebP), 10 MB upload cap, and HTML/control-character sanitization before invoking `@google/genai` (`gemini-4-hydrogen`).
- **`src/data/adyarCorridorData.ts`**: Geospatial study-zone profiles, sample road graph, deterministic `computeZoneRiskScores`, `runDijkstraRoute`, and `computeAgent2Photogrammetry`.
- **`src/utils/exportBuilders.ts`**: Pure JSON, CSV, and RFC-7946 GeoJSON generators with explicit provenance and disclaimer fields.
- **`src/components/`**: Modular React + TypeScript views (`CommandCentreView`, `DisasterAssessmentView`, `AiIntelligenceView`, `GeographicMapView`, `RescueOperationsView`, `ReportsExportsView`) plus keyboard-accessible `SidebarNav`, `TopHeader`, and `WorkflowStationBar`.

---

## Data Integrity & Limitations

ADYARWATCH strictly separates four provenance classes:
1. **Verified External Data**: Currently **`DATA UNAVAILABLE`** (no live river gauges, reservoir sluice feeds, hospital bed counts, or verified municipal road closures are connected).
2. **User-Uploaded Observations**: Imagery and field notes submitted during the current browser session.
3. **AI-Generated Estimates**: Visual assessments returned by Gemini, always marked as unverified model estimates requiring ground confirmation.
4. **Simulated Demonstration Data**: Corridor baseline risk profiles, flood-zone polygons, What-If simulations, and the sample Dijkstra road graph.

**Important Safety Guardrails:**
- Exact GPS coordinates are **never** fabricated from image pixels alone.
- Geolocation accuracy of 10 m or better is **never** claimed without validated GCP/reference survey data.
- Sample Dijkstra routes are **not** verified safe operational emergency routes.
