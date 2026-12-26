# CloudWise

## 1. Project Overview

- **Project Name:** CloudWise (ABES Cloud Service-Model & Cost Advisor)
- **Student Name:** Vadanta Kumar Chauhaan
- **University Roll Number:** `2500320101271`
- **Section / Course:** CSE 3 · Fundamental Cloud Computing (`25VA302`)
- **Problem Chosen:** Problem 2 — CloudWise
- **Summary (≤ 15 words):** Interactive advisor recommending cloud models, comparing ABES costs, and simulating 24-hour elastic scaling.

---

## 2. System Parameters

All system parameters and ABES Cloud rate-card values live in **one single config file**: [`src/config/cloudwise.ts`](src/config/cloudwise.ts).

| Parameter | Value |
|---|---|
| Target utilisation | `70%` (`0.70`) per instance |
| Minimum instances | `1`, at every hour |
| Scale-up delay | `1` hour (newly launched instances serve from the next hour) |
| Billing month | `30` days (`720` hours) |
| IaaS VM Small (`2 vCPU, 4 GB`) | `₹4 / hr`, `100 req/s` |
| IaaS VM Medium (`4 vCPU, 8 GB`) | `₹8 / hr`, `200 req/s` |
| IaaS VM Large (`8 vCPU, 16 GB`) | `₹16 / hr`, `400 req/s` |
| Reserved IaaS (any size) | `40%` off, charged for all `720` hours |
| PaaS app instance | `₹6 / hr`, `150 req/s`, scales 1 instance at a time |
| SaaS subscription | `₹150 / user / month`, unlimited capacity |
| On-premise server (`= VM Large`) | `₹2,40,000` over `36` months + `₹3,000 / month` upkeep (`400 req/s`) |
| Storage | `₹2 / GB-month` |
| Data transfer out | `₹5 / GB` |

Formula used for every hour `h ∈ [0..23]`:

```text
InstancesNeeded(h) = max(MIN_INSTANCES, ceil(rps(h) / (instanceCapacity * TARGET_UTILISATION)))
```

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](docs/architecture.png)

*(High-resolution PDF copy: [`docs/architecture.pdf`](docs/architecture.pdf))*

| Layer | Technology & Host | Service Model | Why Chosen |
|---|---|---|---|
| **Frontend (UI)** | Next.js App Router (React 19, Tailwind CSS v4, Recharts) on **Vercel Hobby** | **PaaS** (edge-served web app) | Global CDN, automatic HTTPS, zero server management, fast interactive charts & client-side PDF generation |
| **Backend (API)** | Next.js Route Handlers (`GET /health`, `POST /api/estimate`, `/api/scenarios/*`) on **Vercel Serverless Functions** | **PaaS / FaaS** (serverless) | Same-origin with UI (no CORS), stateless scale-to-zero execution, instant wake compared to sleeping containers |
| **Database** | PostgreSQL (`scenarios` table with JSONB snapshots) on **Neon Serverless Postgres Free** | **DBaaS (PaaS)** | Persistent cloud state across redeploys, HTTP serverless driver (`@neondatabase/serverless`), zero idle compute waste |
| **Object Storage** | Not required for Problem 2 | — | Workload scenarios are lightweight JSON documents; executive PDF reports are generated client-side with `jsPDF` |
| **Code & CI/CD** | **GitHub** (public repository) → Vercel auto-deploy | **SaaS** | Automated builds on push with `VERCEL_GIT_COMMIT_SHA` exposed directly by `GET /health` |

**Deployment Model:** Public Cloud.  
**Stateless Design:** Nothing is stored in server memory or local disk; every saved scenario persists in Neon Postgres, and `POST /api/estimate` is purely functional.

---

## 4. Proof of Zero Cost

| Service | Tier Used | Free Allowance | Card Required? |
|---|---|---|---|
| **Vercel** | Hobby (Free) | Personal non-commercial, ~100 GB bandwidth, 100 GB-hrs functions, 100k invocations/mo (pauses at limit, never bills) | No |
| **Neon Postgres** | Free Plan | 1 GB storage, 100 compute-hours/mo, scales to zero after 5 min idle, no expiry | No |
| **GitHub** | Free Public Repo | Unlimited public repositories and Git history | No |

> **Confirmation:** I confirm that **no credit or debit card** was entered on any platform, and **no paid or pay-as-you-go plan** was started. Every price inside CloudWise uses the fictional ABES Cloud rate card and charges zero real money.

---

## 5. Scaling to 800 Users

If all **800 students** in ABES open CloudWise simultaneously:

1. **Pure estimation requests (`POST /api/estimate` & UI slider/painting):** The calculator runs entirely client-side for live dragging (zero backend load) and as stateless pure TypeScript in serverless functions for API calls. Vercel automatically scales out concurrent function isolates with no single server bottleneck.
2. **What fails first:** **Neon Serverless Postgres cold wake & burst concurrency.** When idle for 5+ minutes, Neon scales compute to zero; the first wave of requests hitting `/scenarios` or `POST /api/scenarios` experiences a brief ~1–2 s cold start and burst JSONB writes could hit free-tier compute/connection ceilings.
3. **How elasticity handles it:**
   - Using `@neondatabase/serverless` over **HTTP** avoids exhausting persistent TCP connection pools during traffic spikes.
   - Static/marketing pages and JS bundles are cached at **Vercel's global CDN Edge**, offloading static traffic from origin functions.
   - If sustained traffic grew beyond free limits, enabling **Neon pooled connections / read replicas**, **ISR caching** on read-heavy `/scenarios` listings, and **rate limiting** on `POST /api/scenarios` preserves sub-second latency while scaling compute horizontally on demand.

---

## 6. Setup and API

### Local Setup

```bash
git clone https://github.com/VedisVigourous/Cloud_SemIII.git
cd Cloud_SemIII
npm install
cp .env.example .env.local
# Add your Neon Postgres URL to DATABASE_URL in .env.local
npm run db:init      # Creates scenarios table & seeds 4 example workloads
npm test             # Runs calculation & rule unit tests
npm run dev          # Opens http://localhost:3000
```

### Environment Variables (`.env.example`)

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes (for saving/comparing) | Neon Serverless Postgres connection string |
| `NEXT_PUBLIC_APP_URL` | Optional | Canonical base URL for shareable links |

*(Zero secrets are committed in the repository.)*

### REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Mandatory health check returning `{ "roll_no": "2500320101271", "problem": 2, "commit": "<sha>" }` |
| `GET` | `/api/health` | Alias of `GET /health` |
| `POST` | `/api/estimate` | Validates workload JSON (Zod) and returns full recommendation, monthly cost breakdown, elasticity simulation, mixed-plan optimizer, and 36-month break-even data |
| `GET` | `/api/scenarios` | Lists all saved scenarios from Neon Postgres |
| `POST` | `/api/scenarios` | Recomputes server-side, stores scenario in Postgres, returns `201` with `shareUrl` (`/scenario/{id}`) |
| `GET` | `/api/scenarios/{id}` | Returns a single saved scenario (`404` if not found) |
| `DELETE` | `/api/scenarios/{id}` | Deletes a saved scenario |
| `GET` | `/api/scenarios/compare?a={id1}&b={id2}` | Returns both scenarios and computed metric deltas |

#### Sample `POST /api/estimate` Request

```bash
curl -X POST https://your-app.vercel.app/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "users": 800,
    "trafficCurve": [18,12,10,10,14,24,48,95,190,320,380,290,240,260,210,275,340,230,145,95,70,50,34,22],
    "storageGb": 1200,
    "transferOutGb": 850,
    "needsOsControl": true,
    "dataMustStayOnCampus": true,
    "communityMode": false,
    "preferredVmSize": "auto"
  }'
```

---

## 7. Important Links

- **Live Demo (Frontend):** https://cloudsemiii.vercel.app
- **Backend `/health` Endpoint:** https://cloudsemiii.vercel.app/health
- **Public GitHub Repository:** https://github.com/VedisVigourous/Cloud_SemIII
- **Architecture Diagram:** [`docs/architecture.png`](docs/architecture.png) · [`docs/architecture.pdf`](docs/architecture.pdf)
- **Demo Video (2–3 min):** *Upload unlisted YouTube / Google Drive link and paste into submission form*

---

## 8. Declaration

I confirm that this submission is my own individual work completed within the hackathon window, deployed exclusively on free-tier plans with no payment card entered, and that I understand and can explain every file, formula, and architectural choice during the viva.

**AI tools used and what for:** Google Antigravity (Gemini) was used to accelerate architecture planning, TypeScript/Next.js scaffolding, Recharts visualization styling, unit test generation, and README/diagram drafting; all system parameters, ABES Cloud rate-card formulas, rule logic, deployment configuration, and final testing were reviewed and verified by me.
