# AquaGuard AI

**AquaGuard AI** is a full-stack groundwater monitoring and saltwater-intrusion risk-awareness web application designed initially for coastal communities in Kenya (**Mombasa**, **Kwale**, and **Kilifi**).

It enables borehole owners, community water stewards, and local monitors to register freshwater sources, record water-quality measurements (EC, TDS, salinity, chloride, and temperature), visualize trends over time, explore area-level coastal conditions, and generate structured, safety-bounded salinity risk-awareness assessments powered by Google Gemini.

> **Important Scope Notice:** AquaGuard AI is a monitoring and risk-awareness platform. It is **not** a certified water-testing laboratory, regulatory compliance system, drinking-water safety certifier, or substitute for professional testing by the Water Resources Authority (WRA) or an accredited laboratory.

---

## 1. Problem & Objectives

Coastal Kenya aquifers face growing pressure from groundwater salinity, localized seawater intrusion, over-abstraction, and sparse long-term monitoring infrastructure. Households and borehole operators often rely on unmonitored groundwater without accessible tools to:

1. **Track water-quality measurements systematically** over time (dry vs. wet seasons, tidal cycles, and pumping pressure).
2. **Distinguish verified measurements from speculation** without silently converting units or guessing missing values.
3. **Interpret electrical conductivity (EC) and total dissolved solids (TDS)** alongside clear scientific caveats (such as WHO taste guidance vs. health limits, and separating chemical salinity from microbial *E. coli* risks).
4. **Identify practical follow-up tests** before making agricultural, household, or remediation decisions.

---

## 2. Implemented Features

### Completed in This Prototype
- **Environmental-Tech Dashboard (`Overview`)**:
  - Strictly separates **Community-Entered Monitoring** counts from the **Simulated Demonstration Baseline** so demo records are never presented as real community statistics.
  - Displays the **Monitored Sources & Latest Salinity Indicators** table with a live search bar filtering boreholes and wells by name, area, or county.
  - Displays a **Recent Measurements** ledger with click-through navigation to each source workspace.
- **Water-Source Registration (`Register Source` Modal)**:
  - Registers boreholes, shallow wells, and other freshwater sources across Mombasa, Kwale, Kilifi, or Other Coastal counties.
  - Supports optional approximate coordinates that are automatically rounded on the backend to `0.01°` (~1.1 km grid) so exact household GPS locations are never exposed publicly.
- **Measurement Entry & Validation (`Sources` Workspace)**:
  - Records EC (`µS/cm`), TDS (`mg/L`), salinity (`ppt`), chloride (`mg/L`), water temperature (`°C`), measurement date, measurement method (`Handheld Meter` or `Laboratory Report`), and field notes.
  - Enforces strict Zod validation ranges on the server and requires at least one numeric water-quality parameter—missing values are never guessed or auto-converted.
- **Trend Visualization & Measurement History**:
  - Interactive SVG line chart (`TrendChart`) plotting EC and TDS trajectories over time with hover inspection and WHO TDS taste reference lines (`600 mg/L` acceptable, `1,000 mg/L` unpalatable).
  - Historical table showing measurement-to-measurement EC deltas (`Δ`), method, notes, and explicit origin labels (`Community` vs. `Simulated Demo`).
- **Gemini AI Salinity Risk-Awareness Analysis**:
  - Server-side structured JSON analysis (`gemini-4-hydrogen`) distinguishing measured values, trend comparison, possible explanations, missing information/gaps, uncertainty statement, recommended next tests, and professional testing advice.
- **Privacy-Preserving Coastal Kenya Area-Grid Map (`Coastal Map`)**:
  - Custom SVG map plotting Kilifi, Mombasa, and Kwale area-grid markers with low/moderate/high indicator states and dashed rings for simulated demonstration zones.
- **Safety & Research Guide (`Safety Guide`)**:
  - Documents WHO taste guidance vs. health guidelines, the secondary KS 05-459 chloride reference caveat, strict AI safety rules, and coastal Kenya research findings vs. knowledge gaps.

---

## 3. Application Screenshots

*Replace these placeholders with captured screenshots from your running deployment before final submission:*

- **Overview Dashboard & Source Search** — `docs/screenshots/overview-dashboard.png` *(placeholder: KPI separation, Monitored Sources search table, Recent Measurements)*
- **Source Workspace & EC/TDS Trend Chart** — `docs/screenshots/source-workspace-chart.png` *(placeholder: measurement entry form, SVG trajectory chart, history table)*
- **Gemini Salinity Risk-Awareness Assessment** — `docs/screenshots/gemini-analysis.png` *(placeholder: structured risk indicator, uncertainty statement, and follow-up test guidance)*
- **Coastal Kenya Area-Grid Map** — `docs/screenshots/coastal-map.png` *(placeholder: Kilifi–Mombasa–Kwale ~1.1 km privacy-grid view)*

---

## 4. Technology Stack & Architecture

| Layer | Actual Implementation |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React |
| **Backend** | Node.js, Express 4 (`server.ts` executed via `tsx`), Zod v4 validation, `express-rate-limit`, `dotenv` |
| **AI Integration** | `@google/genai` (`^3.6.1`) using `gemini-4-hydrogen` on the server with structured JSON `responseSchema` |
| **Data Persistence** | Server-side JSON file store (`data/aquaguard-db.json` managed by `server/store.ts`) |
| **Visualizations** | Custom SVG trajectory chart (`TrendChart.tsx`) and coastal Kenya area-grid SVG map (`CoastalMap.tsx`) |

> **Architecture Note:** This prototype was built inside Google AI Studio Build using a single-server architecture where Express handles `/api/*` endpoints and serves Vite middleware in development (`npm run dev`) or the compiled `dist/` bundle in production (`npm start`) on port `3000`. Cloud Firestore, MongoDB Atlas, Angular, Leaflet, and Docker are **not** used in this codebase (see Section 15 for current status and roadmap).

---

## 5. Project Folder Structure

```text
.
├── .env.example                 # Safe environment variable template
├── .gitignore                   # Git exclusions (.env*, dist/, node_modules/)
├── index.html                   # HTML entry point, metadata, and Google Fonts
├── metadata.json                # Applet metadata and server-side Gemini capability
├── package.json                 # Dependencies and scripts (dev, build, start, lint)
├── README.md                    # Project documentation
├── server.ts                    # Express API server, rate limiters, and Vite/static host
├── tsconfig.json                # TypeScript configuration
├── vite.config.ts               # Vite + Tailwind v4 configuration
├── data/
│   └── aquaguard-db.json        # Runtime JSON database (auto-seeded on first start)
├── server/
│   ├── gemini.ts                # Server-side @google/genai structured analysis client
│   ├── store.ts                 # Persistent JSON CRUD, privacy rounding, simulated seed
│   ├── types.ts                 # Shared backend domain interfaces
│   └── validation.ts            # Zod schemas for sources, measurements, and analysis
└── src/
    ├── App.tsx                  # Main shell, 3-zone navigation, dashboard, search table
    ├── api.ts                   # Typed frontend fetch client for /api/* routes
    ├── index.css                # Tailwind v4 setup and reusable CSS design tokens
    ├── main.tsx                 # React DOM bootstrap
    ├── types.ts                 # Frontend TypeScript interfaces
    └── components/
        ├── CoastalMap.tsx       # Privacy-preserving Coastal Kenya area-grid SVG map
        ├── RegisterSourceModal.tsx  # Modal form for registering community water sources
        ├── SafetyGuide.tsx      # WHO/KEBS caveats, safety rules, research evidence table
        ├── SourceWorkspace.tsx  # Measurement entry, history, and Gemini analysis UI
        └── TrendChart.tsx       # Interactive SVG EC & TDS trend visualization
```

---

## 6. Installation & Local Development

### Prerequisites
- Node.js `v20+` (tested with Node `v22+`)
- npm
- A valid Google Gemini API key

### Setup Steps
1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Set your `GEMINI_API_KEY` inside `.env` (never commit `.env` to Git).
3. **Start the full-stack development server:**
   ```bash
   npm run dev
   ```
   This launches `tsx server.ts`, serving both the Express API and the Vite-compiled React frontend at `http://localhost:3000`.
4. **Build and run in production mode:**
   ```bash
   npm run build
   npm start
   ```

---

## 7. Environment Variables

Defined in `.env.example` (never store real secrets in `.env.example`):

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for AI analysis) | Server-side Google Gemini API key read by `server/gemini.ts` via `process.env.GEMINI_API_KEY`. Never exposed to browser bundles. |
| `APP_URL` | Optional | Public service URL injected by the hosting environment. |
| `PORT` | Optional | HTTP port for Express (`server.ts` defaults to `3000`). |

---

## 8. Backend API Endpoints

All endpoints are served from `server.ts` under `/api` with general rate limiting (`120 requests/minute` per IP) and stricter rate limiting on AI analysis (`20 requests/minute` per IP).

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Returns service status, timestamp, and whether `GEMINI_API_KEY` is configured (boolean only). |
| `GET` | `/api/dashboard` | Returns separated `community` and `simulated` KPI counts, `recentMeasurements`, and `sourcesWithLatest`. |
| `GET` | `/api/sources` | Lists all registered water sources sorted by creation date. |
| `POST` | `/api/sources` | Validates (`createSourceSchema`) and creates a `community` water source, rounding optional coordinates to 2 decimal places (`~1.1 km`). |
| `GET` | `/api/sources/:id` | Returns a single source and its chronological measurement history. |
| `GET` | `/api/sources/:id/measurements` | Lists all measurements for the specified source. |
| `POST` | `/api/sources/:id/measurements` | Validates (`createMeasurementSchema`) and records a measurement for a source. Requires at least one of EC, TDS, salinity, or chloride. |
| `POST` | `/api/analysis` | Validates `{ sourceId, measurementId? }` and calls Gemini on the server to return a structured `SalinityAnalysis`. |

---

## 9. Database Structure & Configuration

Data is stored in `data/aquaguard-db.json` (auto-created by `server/store.ts` on first boot).

- **Simulated Demonstration Seed**: On initialization, `createSimulatedSeed()` populates 4 clearly labeled `origin: "simulated"` coastal Kenya sources (`sim-mombasa-nyali`, `sim-mombasa-likoni`, `sim-kwale-mwabungo`, `sim-kilifi-shallow`) and 9 dated historical measurements reflecting coastal monitoring scenarios.
- **Community Records**: Every source or measurement submitted through the API is tagged `origin: "community"`.
- **Document Shapes**:
  - **Source (`WaterSource`)**: `id`, `name`, `sourceType` (`borehole` \| `shallow_well` \| `other`), `county` (`Mombasa` \| `Kwale` \| `Kilifi` \| `Other Coastal`), `area`, `approximateLocation` (`{ lat, lng, precisionNote }` or `null`), `description`, `origin` (`simulated` \| `community`), `createdAt`.
  - **Measurement (`WaterMeasurement`)**: `id`, `sourceId`, `ec`, `tds`, `salinity`, `chloride`, `temperature`, `measurementDate` (`YYYY-MM-DD`), `measurementMethod` (`handheld_meter` \| `laboratory_report`), `notes`, `origin`, `createdAt`.

---

## 10. Gemini AI Integration

`server/gemini.ts` calls the `@google/genai` SDK exclusively from the Node.js backend:

1. **Model & Configuration**: Uses `gemini-4-hydrogen` with `ThinkingLevel.LOW`, `responseMimeType: "application/json"`, and a strict `responseSchema`.
2. **Input Context**: Sends the source metadata, the target measurement, and up to 8 prior measurements for trend comparison.
3. **Structured Output Fields**:
   - `riskIndicator`: `"Low Indicator"` \| `"Moderate Indicator"` \| `"Elevated Indicator"` \| `"Insufficient Data"`
   - `plainLanguageExplanation`
   - `measuredInformation[]`
   - `possibleExplanations[]`
   - `trendComparison`
   - `missingInformation[]`
   - `uncertaintyStatement`
   - `recommendedNextTests[]`
   - `professionalTestingAdvice`
4. **Failure Handling**: If `GEMINI_API_KEY` is missing, `POST /api/analysis` returns HTTP `503` with a clear configuration message. Upstream API errors are propagated cleanly through Express error middleware—never masked with fabricated AI outputs.

---

## 11. Verification & Testing

There is **no automated unit or integration test suite** (e.g., Jest or Vitest) configured in `package.json` at this stage. Code quality and runtime behavior are currently verified via:

1. **TypeScript static check:**
   ```bash
   npm run lint
   ```
   *(Runs `tsc --noEmit`.)*
2. **Production bundle build:**
   ```bash
   npm run build
   ```
   *(Runs `vite build`.)*
3. **API smoke checks** (against running server on port `3000`):
   ```bash
   curl -s http://localhost:3000/api/health
   curl -s http://localhost:3000/api/dashboard
   ```

---

## 12. Google Cloud Deployment

AquaGuard AI runs as a single Node.js + Express web service on port `3000` (`npm run build` followed by `npm start`), making it compatible with Google Cloud Run:

- **Within Google AI Studio Build**: Use the AI Studio **Share / Deploy** workflow to publish the managed Cloud Run service and configure `GEMINI_API_KEY` via **Settings > Secrets**.
- **Standalone Cloud Run Deployment**:
  - No `Dockerfile` is currently included in the repository; deploy either by adding a Node.js `Dockerfile` (`npm ci && npm run build`, `CMD ["npm", "start"]`) or using Cloud Buildpacks with `GEMINI_API_KEY` mounted from **Google Cloud Secret Manager**.
  - **Persistence Caveat**: Because the current implementation writes to `data/aquaguard-db.json` on the container filesystem, newly entered community data on stateless Cloud Run instances is ephemeral across container restarts until migrated to a managed database (such as Cloud Firestore).

---

## 13. Data Sources, Research References & Acknowledgements

AquaGuard AI does **not** claim live government telemetry feeds. Its coastal Kenya domain framing and simulated demonstration baselines draw on published research and public dataset reviews:

- **Mombasa North Coast Aquifer Vulnerability (2022)**: Reported 29% low, 59% moderate, and 12% high seawater-intrusion vulnerability, with 68% brackish and 32% saline groundwater toward the southern end; authors recommend longer-term monitoring ([PubMed 35064491](https://pubmed.ncbi.nlm.nih.gov/35064491/)).
- **Kwale (Mwabungo-Waa) Saltwater Tongue**: Historical borehole and resistivity research identifying a saltwater tongue ~1.5–6.5 km inland with tidal salinity increases and front advancement since 1984 ([FAO AGRIS Record](https://agris.fao.org/search/fr/records/6629127cdd0a5d0f2161915f)).
- **Kilifi Groundwater & Microbial Study (2019)**: Reported ~50% supply reliance on groundwater, elevated chloride/salinity, and *E. coli* contamination across nearly all sampled boreholes and shallow wells ([Kenyatta University Repository](https://ir-library.ku.ac.ke/handle/123456789/20751)).
- **Regional Coastal East Africa Monitoring Context**: Identifies limited long-term monitoring infrastructure and data access barriers ([HAL Archives](https://hal.archives-ouvertes.fr/hal-01448827)).
- **Kilifi & Kwale Farmer Perception Survey (2023)**: Perception-based survey of 60 farmers reporting gradual yield decline (86.7% Kilifi, 100% Kwale), noting this is perception evidence rather than causal proof ([EconPapers / AJFAND](https://econpapers.repec.org/RePEc:ags:ajfand:340701)).
- **Data Portal References**: [WRA / IGRAC](https://un-igrac.org/?p=4133), [UNESCO IHP-WINS Kenya Borehole Dataset](https://ihp-wins.unesco.org/en/dataset/86bc520f-6401-4c27-a841-b0b76d255bb8), and [Kenya Meteorological Department Data Request](https://meteo.go.ke/data-request).

---

## 14. Privacy, Security, Limitations & Responsible AI Disclaimers

- **Household Location Privacy**: Optional coordinates are rounded to 2 decimal places (`~1.1 km` grid) before storage and public display.
- **API Key & Input Protection**: `GEMINI_API_KEY` is accessed strictly server-side; all POST payloads are validated with Zod and protected by `express-rate-limit`.
- **Non-Negotiable Water-Quality Safety Rules**:
  1. AquaGuard AI **never** claims a single high EC or TDS reading proves seawater intrusion.
  2. AquaGuard AI **never** certifies water as safe to drink.
  3. AquaGuard AI **never** confuses salinity (EC/TDS/chloride) with microbial contamination (*E. coli*).
  4. AquaGuard AI **never** invents laboratory results, guesses missing values, or silently converts measurement units.
  5. AquaGuard AI **never** presents simulated demonstration records as real community findings.
  6. WHO TDS thresholds (`< 600 mg/L` acceptable; `> 1,000 mg/L` unpalatable) are explicitly presented as **taste guidance**, not health-based limits, and the `250 mg/L` chloride reference (secondary source citing KS 05-459) is flagged as unverified against current KEBS standards.

---

## 15. Project Status & Roadmap

### Current Status
Working full-stack prototype with live REST API, input validation, persistent local JSON storage, coastal Kenya simulated baseline, interactive trend chart, coastal area-grid map, source search, and live server-side Gemini risk-awareness analysis.

### Planned Future Improvements
- **Cloud Firestore Persistence**: Migrate `server/store.ts` to Cloud Firestore (`sources` and `measurements` collections) for durable multi-instance Cloud Run storage.
- **Automated Test Suite**: Add unit and API integration tests (Vitest / Supertest) covering Zod schemas, indicator classification, and error paths.
- **Containerization (`Dockerfile`)**: Add a production multi-stage `Dockerfile` for portable Cloud Run deployments.
- **Localization & Field Accessibility**: Add Swahili language support and offline-first caching for low-connectivity coastal field monitoring.
- **Laboratory Report Attachments**: Support structured lab PDF/image upload parsing with explicit verification workflows.
