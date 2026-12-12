import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { MODEL_TYPE_VISUALS } from '@/data/taxonomy';
import type { LanguageCode } from '@/types/cloud';
import type { ResourceRuntimeStatus, SceneNodeSpec } from '@/types/scene';

export interface NodeVisualHandle {
  spec: SceneNodeSpec;
  group: THREE.Group;
  primaryMesh: THREE.Object3D;
  beaconMesh: THREE.Mesh;
  materials: THREE.Material[];
  labelObject: CSS2DObject;
  labelEl: HTMLDivElement;
  basePosition: THREE.Vector3;
  customOpacity: number | null;
  status: ResourceRuntimeStatus;
}

const STATUS_COLORS: Record<ResourceRuntimeStatus, number> = {
  healthy: 0x22c55e,
  active: 0x38bdf8,
  warning: 0xf59e0b,
  error: 0xef4444,
  degraded: 0xf97316,
  idle: 0x64748b,
};

function createMaterial(colorHex: number, opts: { opacity?: number; metalness?: number; roughness?: number; emissive?: number } = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: opts.metalness ?? 0.35,
    roughness: opts.roughness ?? 0.4,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: 0.22,
    transparent: (opts.opacity ?? 1) < 1,
    opacity: opts.opacity ?? 1,
  });
}

/**
 * Procedurally constructs distinct, immediately recognizable 3D cloud resource
 * models for all 25 resource types without external heavy binary assets.
 */
export function buildNodeVisual(spec: SceneNodeSpec, lang: LanguageCode): NodeVisualHandle {
  const visual = MODEL_TYPE_VISUALS[spec.modelType];
  const colorNum = new THREE.Color(spec.color || visual.color).getHex();
  const group = new THREE.Group();
  group.name = `node-${spec.id}`;
  group.userData = { nodeId: spec.id, serviceId: spec.serviceId, isContainer: !!spec.isContainer };

  const materials: THREE.Material[] = [];
  let primaryMesh: THREE.Object3D;

  if (spec.isContainer) {
    const sx = spec.size?.x ?? 10;
    const sy = spec.size?.y ?? 1.2;
    const sz = spec.size?.z ?? 8;

    const fillMat = new THREE.MeshStandardMaterial({
      color: colorNum,
      transparent: true,
      opacity: spec.modelType === 'region' ? 0.1 : spec.modelType === 'vpc' ? 0.16 : 0.22,
      roughness: 0.65,
      metalness: 0.1,
      depthWrite: false,
    });
    materials.push(fillMat);

    const boxGeo = new THREE.BoxGeometry(sx, sy, sz);
    const boxMesh = new THREE.Mesh(boxGeo, fillMat);
    boxMesh.userData = { nodeId: spec.id, pickable: true };
    group.add(boxMesh);

    const edges = new THREE.EdgesGeometry(boxGeo);
    const edgeMat = new THREE.LineBasicMaterial({
      color: colorNum,
      transparent: true,
      opacity: 0.85,
    });
    materials.push(edgeMat);
    const wireframe = new THREE.LineSegments(edges, edgeMat);
    group.add(wireframe);

    primaryMesh = boxMesh;
  } else {
    const bodyMat = createMaterial(colorNum, { metalness: 0.42, roughness: 0.34, emissive: colorNum });
    const accentMat = createMaterial(0xe2e8f0, { metalness: 0.6, roughness: 0.25 });
    materials.push(bodyMat, accentMat);

    const meshGroup = new THREE.Group();
    switch (spec.modelType) {
      case 'database': {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.5, 24), bodyMat);
        const cap1 = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.06, 8, 24), accentMat);
        cap1.rotation.x = Math.PI / 2;
        cap1.position.y = 0.45;
        const cap2 = cap1.clone();
        cap2.position.y = -0.15;
        meshGroup.add(cyl, cap1, cap2);
        break;
      }
      case 'vm': {
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.4, 1.3), bodyMat);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 1.34), accentMat);
        stripe.position.y = 0.35;
        const stripe2 = stripe.clone();
        stripe2.position.y = -0.25;
        meshGroup.add(chassis, stripe, stripe2);
        break;
      }
      case 'serverless': {
        const oct = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), bodyMat);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 8, 28), accentMat);
        ring.rotation.x = Math.PI / 3;
        meshGroup.add(oct, ring);
        break;
      }
      case 'load-balancer': {
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 16), bodyMat);
        const torus = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.08, 10, 28), accentMat);
        torus.rotation.x = Math.PI / 2;
        meshGroup.add(sphere, torus);
        break;
      }
      case 'firewall': {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 0.55), bodyMat);
        const shield = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), accentMat);
        shield.position.z = 0.38;
        meshGroup.add(wall, shield);
        break;
      }
      case 'router':
      case 'gateway': {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.55, 24), bodyMat);
        const top = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.5, 6), accentMat);
        top.position.y = 0.5;
        meshGroup.add(disc, top);
        break;
      }
      case 'object-storage': {
        const bucket = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.78, 1.45, 18), bodyMat);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 20, Math.PI), accentMat);
        handle.position.y = 0.65;
        meshGroup.add(bucket, handle);
        break;
      }
      case 'block-storage':
      case 'file-storage': {
        for (let i = -1; i <= 1; i++) {
          const platter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 1.3), bodyMat);
          platter.position.y = i * 0.44;
          meshGroup.add(platter);
        }
        break;
      }
      case 'api-gateway': {
        const hex = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.2, 6), bodyMat);
        const frame = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 6, 6), accentMat);
        frame.rotation.x = Math.PI / 2;
        meshGroup.add(hex, frame);
        break;
      }
      case 'message-queue': {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.9, 16), bodyMat);
        pipe.rotation.z = Math.PI / 2;
        const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 18), accentMat);
        ringL.rotation.y = Math.PI / 2;
        ringL.position.x = -0.7;
        const ringR = ringL.clone();
        ringR.position.x = 0.7;
        meshGroup.add(pipe, ringL, ringR);
        break;
      }
      case 'k8s-cluster':
      case 'k8s-pod':
      case 'k8s-container': {
        const pod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), bodyMat);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.05, 8, 24), accentMat);
        halo.rotation.x = Math.PI / 2;
        meshGroup.add(pod, halo);
        break;
      }
      case 'iam': {
        const prism = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.65, 4), bodyMat);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.25, 4), accentMat);
        base.position.y = -0.75;
        meshGroup.add(prism, base);
        break;
      }
      case 'monitoring': {
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 0.45), bodyMat);
        const dish = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 8, 18), accentMat);
        dish.position.z = 0.28;
        meshGroup.add(body, dish);
        break;
      }
      case 'dns': {
        const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), bodyMat);
        const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.04, 8, 28), accentMat);
        orbit.rotation.y = Math.PI / 4;
        meshGroup.add(globe, orbit);
        break;
      }
      case 'ai-service': {
        const core = new THREE.Mesh(new THREE.TorusKnotGeometry(0.62, 0.18, 48, 8), bodyMat);
        meshGroup.add(core);
        break;
      }
      case 'carrier': {
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 1.2), bodyMat);
        const antenna1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), accentMat);
        antenna1.position.set(-0.6, 0.7, 0);
        const antenna2 = antenna1.clone();
        antenna2.position.x = 0.6;
        meshGroup.add(bridge, antenna1, antenna2);
        break;
      }
      default: {
        meshGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), bodyMat));
      }
    }

    meshGroup.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.userData = { nodeId: spec.id, pickable: true };
      }
    });
    group.add(meshGroup);
    primaryMesh = meshGroup;
  }

  // Runtime status beacon ring/dot
  const beaconMat = new THREE.MeshBasicMaterial({ color: STATUS_COLORS.healthy });
  materials.push(beaconMat);
  const beaconMesh = new THREE.Mesh(
    spec.isContainer
      ? new THREE.SphereGeometry(0.22, 12, 12)
      : new THREE.RingGeometry(1.28, 1.46, 28),
    beaconMat
  );
  if (spec.isContainer) {
    beaconMesh.position.set(-(spec.size?.x ?? 8) / 2 + 0.6, (spec.size?.y ?? 1) / 2 + 0.25, -(spec.size?.z ?? 6) / 2 + 0.6);
  } else {
    beaconMesh.rotation.x = -Math.PI / 2;
    beaconMesh.position.y = -0.82;
  }
  group.add(beaconMesh);

  // CSS2D Label
  const labelEl = document.createElement('div');
  labelEl.className = `cu-3d-label ${spec.isContainer ? 'cu-3d-label-container' : ''}`;
  labelEl.dataset.nodeId = spec.id;
  updateNodeLabelElement(labelEl, spec, lang, visual.shortCode, visual.color);

  const labelObject = new CSS2DObject(labelEl);
  if (spec.isContainer) {
    labelObject.position.set(0, (spec.size?.y ?? 1) / 2 + 0.35, -(spec.size?.z ?? 6) / 2 + 0.5);
  } else {
    labelObject.position.set(0, 1.48, 0);
  }
  group.add(labelObject);

  const basePosition = new THREE.Vector3(spec.position.x, spec.position.y, spec.position.z);
  group.position.copy(basePosition);

  return {
    spec,
    group,
    primaryMesh,
    beaconMesh,
    materials,
    labelObject,
    labelEl,
    basePosition,
    customOpacity: null,
    status: 'healthy',
  };
}

export function updateNodeLabelElement(
  el: HTMLDivElement,
  spec: SceneNodeSpec,
  lang: LanguageCode,
  shortCode?: string,
  accentColor?: string
): void {
  const visual = MODEL_TYPE_VISUALS[spec.modelType];
  const code = shortCode || visual.shortCode;
  const color = accentColor || spec.color || visual.color;
  const title = lang === 'en' ? spec.labelEn : spec.labelZh;
  const sub = spec.subLabel ? `<span class="cu-3d-sub">${spec.subLabel}</span>` : '';
  const wasSpeaking = el.dataset.speaking === 'true';
  const wasPaused = el.dataset.speakingPaused === 'true';
  el.innerHTML = `<span class="cu-3d-badge" style="background:${color}">${code}</span><span class="cu-3d-title">${title}</span>${sub}`;
  if (wasSpeaking) {
    setNodeSpeakingLabel(el, true, wasPaused, lang);
  }
}

export function setNodeSpeakingLabel(
  el: HTMLDivElement,
  speaking: boolean,
  paused: boolean,
  lang: LanguageCode
): void {
  el.classList.toggle('cu-3d-label-speaking', speaking);
  el.classList.toggle('cu-3d-label-speaking-paused', speaking && paused);
  el.dataset.speaking = speaking ? 'true' : '';
  el.dataset.speakingPaused = speaking && paused ? 'true' : '';

  const existing = el.querySelector('.cu-3d-speaking-tag');
  if (!speaking) {
    existing?.remove();
    return;
  }

  const labelText = paused
    ? lang === 'en'
      ? '⏸ Paused'
      : '⏸ 已暂停'
    : lang === 'en'
      ? '🔊 Speaking'
      : '🔊 朗读中';

  if (existing) {
    existing.textContent = labelText;
  } else {
    const tag = document.createElement('span');
    tag.className = 'cu-3d-speaking-tag';
    tag.setAttribute('data-testid', 'node-3d-speaking-badge');
    tag.textContent = labelText;
    el.prepend(tag);
  }
}

export function applyNodeStatusVisual(handle: NodeVisualHandle, status: ResourceRuntimeStatus): void {
  handle.status = status;
  const mat = handle.beaconMesh.material as THREE.MeshBasicMaterial;
  mat.color.setHex(STATUS_COLORS[status] ?? STATUS_COLORS.healthy);
  handle.labelEl.dataset.status = status;
}
