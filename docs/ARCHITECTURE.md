# CloudUniverse 3D Architecture Guide

## Architectural Separation of Concerns

CloudUniverse 3D strictly decouples five core subsystems so knowledge data, simulation logic, and WebGL rendering evolve independently:

1. **Knowledge Base (`src/data/`)**
   - 173 individual JSON files grouped under `aws/`, `azure/`, `gcp/`, `oci/`, `kubernetes/`, and `multi-cloud/`.
   - Loaded statically via Vite `import.meta.glob(..., { eager: true })` in `src/data/knowledgeBase.ts` so the entire site runs as a pure static bundle on GitHub Pages.
   - Orthogonal taxonomies (`src/data/taxonomy.ts`) keep the 12 Cloud Functional Layers, 8 Cross-Cutting Capabilities, OSI 7 Layers, TCP/IP 4 Layers, and Management/Control/Data Planes strictly distinct.

2. **Deterministic Simulation & Fault Engine (`src/engine/simulation/`, `src/engine/fault-engine/`, `src/scenarios/`)**
   - Zero Three.js or DOM imports—fully testable in Node/jsdom via Vitest.
   - Each of the 30 scenarios defines editable parameters, ordered event steps with predicate checks (`condition` / `errorMessage`), simulated network packets, and fault presets with remediation mappings.
   - `CloudSimulationEngine` emits immutable `SimulationRuntimeState` snapshots consumed reactively by Pinia (`useSimulationStore`) and forwarded to `CloudSceneEngine.updateRuntimeStates(...)`.

3. **Three.js 3D Engine (`src/engine/renderer/`, `src/engine/models/`, `src/engine/connections/`, `src/engine/camera/`, `src/engine/layout/`)**
   - `platformBlueprints.ts` defines the 6 cloud topologies, enforcing real-world architectural boundaries (e.g., Regional VPC spanning multiple AZs; 4-level `Cluster → Node → Pod → Container` nesting; full AWS-to-OCI Direct Connect + FastConnect + BGP chain).
   - `ModelFactory.ts` builds 25 distinct procedural 3D meshes, translucent logical containers, status beacons, and `CSS2DObject` labels.
   - `ConnectionManager.ts` renders dynamic straight/curved/dashed connections, flowing particles, directional arrows, moving packets, error pulses, and thick invisible `TubeGeometry` pick targets, updating endpoints live during `TransformControls` drags.
   - `CloudSceneEngine.ts` coordinates raycasting, drill-down isolation, exploded layer spacing, opacity/dimming, LOD label scaling, and graceful fallback messaging if WebGL context creation is unavailable.

4. **Web Speech Narration Engine (`src/speech/SpeechNarrator.ts`)**
   - Queue-driven narrator supporting `zh`, `en`, `zh-en`, and `ja`.
   - Advances exclusively on `SpeechSynthesisUtterance.onend` when browser voices match; falls back gracefully to timed subtitle playback only when `window.speechSynthesis` or matching voices are absent.

5. **IndexedDB Persistence (`src/utils/storage.ts`)**
   - Stores learned services, courses, bookmarks, custom node coordinates, notes, completed scenarios, fault resolution scores, speech progress, and preferences in `cloud-universe-3d-db`.
   - Includes JSON export/import and a reserved `CloudflareD1SyncAdapter` stub for future cloud sync.
