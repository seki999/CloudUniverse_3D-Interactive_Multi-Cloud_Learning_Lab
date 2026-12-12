# CloudUniverse 3D — Interactive Multi-Cloud Learning Lab

**云计算宇宙 · 3D沉浸式多云实战学习平台**

An interactive, pure-static HTML5 / WebGL / Three.js 3D multi-cloud learning lab built for software and DevOps engineers who want to deeply understand cloud infrastructure, networking, Kubernetes internals, multi-cloud interconnects, IaC (Terraform/CLI), and dynamic fault troubleshooting—without requiring paid APIs, live cloud accounts, or backend servers.

> **Educational Simulation Notice**: All runtime simulations, packet flows, latencies, logs, and fault evaluations run inside a local deterministic finite-state simulation engine. This platform is an educational simulator and does **not** connect to or provision real AWS, Azure, GCP, OCI, or Kubernetes clusters. All Terraform and CLI examples use fictional resource names and placeholder parameters, with explicit preconditions and potential real-world cost notes.

---

## Key Features

1. **6 Independent 3D Learning Spaces**:
   - **AWS** (Regional VPC accurately spanning `AZ-a` & `AZ-b`, Public/Private Subnets, IGW, NAT GW, ALB, EC2, Lambda, DynamoDB, RDS, S3, SQS, SNS, EventBridge, IAM, CloudWatch, KMS)
   - **Microsoft Azure** (VNet spanning Zones, App Gateway, AKS, Functions, Cosmos DB, Storage, Key Vault, Entra ID, Monitor)
   - **Google Cloud Platform (GCP)** (Global VPC spanning Regions/Zones, Cloud Load Balancing, GKE, Cloud Run, Cloud SQL, Spanner, Cloud Storage, Pub/Sub, IAM, Cloud Monitoring)
   - **Oracle Cloud Infrastructure (OCI)** (VCN, DRG, FastConnect, OKE, Compute, Autonomous Database, Object Storage, IAM, Monitoring)
   - **Kubernetes** (4-level nested 3D hierarchy: `Cluster → Node → Pod → Container`, plus Control Plane `API Server / Scheduler / etcd`, Service, Ingress, ConfigMap/Secret, PV/PVC, HPA, RBAC, NetworkPolicy)
   - **Multi-Cloud Interconnect Lab** (`AWS VPC → VGW → DXGW → Direct Connect Physical Port & Private VIF → Simulated Carrier Network → OCI FastConnect → DRG → VCN → OKE`, plus SNMP/Syslog/TCP Ping monitoring & cross-cloud service comparison matrix)

2. **Decoupled Cloud Knowledge Base (173 Bespoke JSON Service Nodes)**:
   - Completely separated from Three.js under `src/data/<platform>/*.json` (59 AWS, 26 Azure, 26 GCP, 22 OCI, 24 Kubernetes, 16 Multi-Cloud).
   - Every node includes trilingual naming (EN / ZH / JA), definitions, working principles, internal architecture, key features, use cases, dependencies, protocols, security/IAM, configuration parameters, HA patterns, common errors, troubleshooting steps, fictional Terraform & CLI examples with cost warnings, multi-cloud equivalents, interview Q&A, bilingual narration scripts, official documentation links, and verification dates.

3. **Interactive 3D Engine (Three.js + OrbitControls + TransformControls + CSS2DRenderer)**:
   - 360° orbit, pan, zoom, camera presets (Isometric, Top, Front, Side), auto-tour, camera save/restore, fullscreen 3D, and one-click reset.
   - Single & multi-selection (`Ctrl/Shift + Click`), live node dragging (`TransformControls`) with real-time dynamic connection-line endpoint updates, double-click drill-down into nested containers & return-to-parent.
   - Orthogonal observation dimensions strictly kept separate: **12 Cloud Functional Layers**, **8 Cross-Cutting Capabilities**, **OSI 7-Layer Model**, **TCP/IP 4-Layer View**, and **Management / Control / Data Planes**.
   - Exploded layered view with adjustable layer spacing, global & per-node opacity, dim non-selected nodes, hide/restore, label & connection visibility toggles, relation-type filtering, dark/light themes, and Low/Medium/High graphics quality modes for integrated GPUs.

4. **Dynamic Connection Lines & Packet Flow**:
   - Unidirectional/bidirectional, solid/curved/dashed lines, animated flow particles, directional arrows, moving packet indicators, and blinking red error states.
   - Clicking any connection line inspects source/target, protocol, port, IP/CIDR, route info, security rules, IAM permissions, simulated latency, sample payload, and status.

5. **Event-Driven Simulation Engine & 30 Practical Scenarios + Dynamic Fault Lab**:
   - Decoupled finite-state engine (`src/engine/simulation/SimulationEngine.ts`) with Play, Pause, Resume, Stop, Step Forward, Playback Speed (`0.5x`–`3x`), Timeline Scrubbing, Log Console, and Network Packet Console.
   - All **30 scenarios** covering EC2 internet access, Public/Private Subnets, NAT Gateway, VPC Peering, Transit Gateway, Direct Connect/FastConnect, Site-to-Site VPN, DNS, TLS Handshake, IAM/STS, ALB/NLB, Auto Scaling, API GW/Lambda/DynamoDB, S3 Events, SQS/SNS, EventBridge, K8s Pod/Service/Ingress/HPA/Rolling Update/ConfigMap/PV-PVC/RBAC/NetworkPolicy, Terraform deployment, Multi-AZ failover, SNMP/Syslog/TCP Ping monitoring, AWS-to-OCI cross-cloud monitoring, and RAG/AI Agent deployment.
   - Users can edit simulated parameters or trigger fault presets (e.g., deleted route, blocked SG port, bad CIDR, DNS failure, IAM AccessDenied, Lambda timeout, DB failure, CrashLoopBackOff, ImagePullBackOff, PVC Unbound, NetworkPolicy block, BGP anomaly, DX link down, API GW 403/504, TLS mismatch), review dynamic root-cause diagnosis, apply fixes, and re-run to verify recovery.

6. **Web Speech API Narration Engine**:
   - Supports ZH, EN, ZH-EN alternating, and JA (extension), voice selection, rate/volume adjustment, pause/resume/skip/stop/loop, auto camera focus, and live subtitles.
   - Supports single resource, multi-selected, entire layer, VPC/K8s zone, and full architecture queues.
   - Advances strictly on real `SpeechSynthesisUtterance.onend` events when browser voices exist, and automatically activates a reading-length text-subtitle fallback when Web Speech or matching voices are unavailable.

7. **IndexedDB Local Persistence & JSON Backup**:
   - Stores learned services, completed courses, bookmarks, custom 3D layouts, personal notes, completed scenarios, fault scores, speech progress, and UI/speech settings in browser IndexedDB (`cloud-universe-3d-db`).
   - Full JSON export & import, plus a reserved `CloudflareD1SyncAdapter` interface for future backend synchronization without requiring any backend in v1.

---

## Local Development & Verification Commands

### Prerequisites
- Node.js 20+ (tested on Node 24.20.0, npm 11.19.0)
- Modern Chromium-based desktop browser (Windows Chrome / Edge)

### Install & Run Locally
```bash
npm install
npm run dev
```
Open the URL printed by Vite (default `http://localhost:5173`).

### Type-Check & Production Build
```bash
npm run build
```

### Run Unit Tests (Vitest)
```bash
npm run test
```

### Run End-to-End Tests (Playwright)
```bash
npx playwright install chromium
npm run test:e2e
```

---

## GitHub Pages Deployment

The repository includes an automated GitHub Actions workflow at [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

1. Push this repository to GitHub (default branch `main`).
2. In your GitHub repository, open **Settings → Pages → Build and deployment** and select **Source: GitHub Actions**.
3. On every push to `main` (or manual `workflow_dispatch`), the workflow runs:
   - `npm ci`
   - `npm run test` (Vitest)
   - `npm run build` with `VITE_BASE_PATH="./"`
   - Uploads `dist/` and deploys to GitHub Pages.
4. `vite.config.ts` uses relative base paths (`./` in production) and `src/router/index.ts` uses Vue Router `createWebHashHistory()`, ensuring all static assets and `/#/lab/<platform>` routes work seamlessly under `https://<username>.github.io/<repo-name>/`.

---

## Architecture Overview

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the module separation diagram and design contracts between the 3D engine, JSON knowledge base, finite-state simulation engine, fault diagnostics engine, and speech narrator.

---

## Known Limitations & Future Roadmap

- **Cloudflare Workers + D1 Remote Sync**: `CloudflareD1SyncAdapter` in `src/utils/storage.ts` provides a documented TypeScript interface for future cross-device sync, but v1 intentionally operates 100% locally via IndexedDB with zero backend servers.
- **Japanese UI Localization**: Service names and extended speech narration support Japanese (`nameJa` & `ja` speech mode), while primary UI chrome switches between Simplified Chinese (`zh`) and English (`en`).
- **Procedural 3D Geometry**: Cloud resource models are generated procedurally via Three.js primitives (`ModelFactory.ts`) for instant static loading and smooth integrated-GPU performance rather than downloading large external GLTF/GLB assets.
- **Simulated Metrics Only**: No real cloud API calls, packet captures, or live Terraform executions occur inside the browser.
