import * as THREE from 'three';
import { CONNECTION_RELATION_META } from '@/data/taxonomy';
import type { ConnectionRelationType, SceneConnectionSpec } from '@/types/scene';
import type { NodeVisualHandle } from '@/engine/models/ModelFactory';

export interface ConnectionVisualHandle {
  spec: SceneConnectionSpec;
  group: THREE.Group;
  curve: THREE.QuadraticBezierCurve3;
  line: THREE.Line;
  hitMesh: THREE.Mesh;
  arrowForward: THREE.Mesh;
  arrowBackward?: THREE.Mesh;
  particles: THREE.Mesh[];
  packetSphere: THREE.Mesh;
  status: 'normal' | 'active' | 'warning' | 'error';
  selected: boolean;
  phase: number;
}

const CONNECTION_STATUS_COLORS = {
  active: 0x38bdf8,
  warning: 0xf59e0b,
  error: 0xef4444,
};

export class ConnectionManager {
  private root = new THREE.Group();
  private handles = new Map<string, ConnectionVisualHandle>();
  private nodeMap = new Map<string, NodeVisualHandle>();
  private visible = true;
  private activeFilter: ConnectionRelationType | 'all' = 'all';
  private particleCount = 3;

  constructor(parentScene: THREE.Scene) {
    this.root.name = 'cloud-connections-root';
    parentScene.add(this.root);
  }

  setParticleDensity(count: number): void {
    this.particleCount = Math.max(1, Math.min(5, count));
  }

  clear(): void {
    for (const h of this.handles.values()) {
      h.group.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      this.root.remove(h.group);
    }
    this.handles.clear();
  }

  buildConnections(specs: SceneConnectionSpec[], nodes: Map<string, NodeVisualHandle>): void {
    this.clear();
    this.nodeMap = nodes;
    for (const spec of specs) {
      const src = nodes.get(spec.sourceId);
      const dst = nodes.get(spec.targetId);
      if (!src || !dst) continue;
      const handle = this.createConnectionVisual(spec, src.group.position, dst.group.position);
      this.handles.set(spec.id, handle);
      this.root.add(handle.group);
    }
    this.applyVisibility();
  }

  private computeCurve(start: THREE.Vector3, end: THREE.Vector3, style: SceneConnectionSpec['style']): THREE.QuadraticBezierCurve3 {
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const dist = start.distanceTo(end);
    if (style === 'curved') {
      mid.y += Math.max(1.4, dist * 0.22);
    } else if (style === 'dashed') {
      mid.y += Math.max(0.6, dist * 0.1);
    } else {
      mid.y += 0.25;
    }
    return new THREE.QuadraticBezierCurve3(start.clone(), mid, end.clone());
  }

  private createConnectionVisual(
    spec: SceneConnectionSpec,
    start: THREE.Vector3,
    end: THREE.Vector3
  ): ConnectionVisualHandle {
    const group = new THREE.Group();
    group.name = `conn-${spec.id}`;
    const baseColor = new THREE.Color(CONNECTION_RELATION_META[spec.relationType].color).getHex();
    const curve = this.computeCurve(start, end, spec.style);
    const points = curve.getPoints(32);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(points);

    let lineMat: THREE.LineBasicMaterial | THREE.LineDashedMaterial;
    if (spec.style === 'dashed') {
      lineMat = new THREE.LineDashedMaterial({
        color: baseColor,
        dashSize: 0.45,
        gapSize: 0.25,
        transparent: true,
        opacity: 0.85,
      });
    } else {
      lineMat = new THREE.LineBasicMaterial({
        color: baseColor,
        transparent: true,
        opacity: 0.82,
      });
    }
    const line = new THREE.Line(lineGeo, lineMat);
    if (spec.style === 'dashed') line.computeLineDistances();
    group.add(line);

    // Invisible tube geometry for reliable mouse raycast selection of lines
    const hitGeo = new THREE.TubeGeometry(curve, 18, 0.24, 6, false);
    const hitMat = new THREE.MeshBasicMaterial({
      color: baseColor,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.userData = { connectionId: spec.id, pickableConnection: true };
    group.add(hitMesh);

    // Directional Arrow(s)
    const arrowGeo = new THREE.ConeGeometry(0.18, 0.48, 8);
    const arrowMat = new THREE.MeshBasicMaterial({ color: baseColor });
    const arrowForward = new THREE.Mesh(arrowGeo, arrowMat);
    this.positionArrow(arrowForward, curve, 0.72, true);
    group.add(arrowForward);

    let arrowBackward: THREE.Mesh | undefined;
    if (spec.direction === 'bidirectional') {
      arrowBackward = new THREE.Mesh(arrowGeo.clone(), arrowMat.clone());
      this.positionArrow(arrowBackward, curve, 0.28, false);
      group.add(arrowBackward);
    }

    // Flowing ambient particles
    const particles: THREE.Mesh[] = [];
    const pGeo = new THREE.SphereGeometry(0.11, 8, 8);
    for (let i = 0; i < this.particleCount; i++) {
      const pMat = new THREE.MeshBasicMaterial({ color: baseColor });
      const pMesh = new THREE.Mesh(pGeo, pMat);
      pMesh.position.copy(curve.getPoint(i / this.particleCount));
      group.add(pMesh);
      particles.push(pMesh);
    }

    // Prominent simulation packet sphere (visible when connection is active or error)
    const pktGeo = new THREE.SphereGeometry(0.28, 14, 14);
    const pktMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const packetSphere = new THREE.Mesh(pktGeo, pktMat);
    packetSphere.visible = false;
    group.add(packetSphere);

    return {
      spec,
      group,
      curve,
      line,
      hitMesh,
      arrowForward,
      arrowBackward,
      particles,
      packetSphere,
      status: spec.status,
      selected: false,
      phase: Math.random(),
    };
  }

  private positionArrow(arrow: THREE.Mesh, curve: THREE.QuadraticBezierCurve3, t: number, forward: boolean): void {
    const pos = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    if (!forward) tangent.negate();
    arrow.position.copy(pos);
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
  }

  /** Rebuilds geometry dynamically when any connected node moves (drag or exploded view) */
  updateEndpointsForNode(nodeId?: string): void {
    for (const handle of this.handles.values()) {
      if (nodeId && handle.spec.sourceId !== nodeId && handle.spec.targetId !== nodeId) {
        continue;
      }
      const src = this.nodeMap.get(handle.spec.sourceId);
      const dst = this.nodeMap.get(handle.spec.targetId);
      if (!src || !dst) continue;

      const curve = this.computeCurve(src.group.position, dst.group.position, handle.spec.style);
      handle.curve = curve;

      handle.line.geometry.dispose();
      handle.line.geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(32));
      if (handle.spec.style === 'dashed') handle.line.computeLineDistances();

      handle.hitMesh.geometry.dispose();
      handle.hitMesh.geometry = new THREE.TubeGeometry(curve, 18, 0.24, 6, false);

      this.positionArrow(handle.arrowForward, curve, 0.72, true);
      if (handle.arrowBackward) {
        this.positionArrow(handle.arrowBackward, curve, 0.28, false);
      }

      handle.group.visible =
        this.visible &&
        src.group.visible &&
        dst.group.visible &&
        (this.activeFilter === 'all' || handle.spec.relationType === this.activeFilter);
    }
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.applyVisibility();
  }

  setRelationFilter(filter: ConnectionRelationType | 'all'): void {
    this.activeFilter = filter;
    this.applyVisibility();
  }

  applyVisibility(): void {
    for (const h of this.handles.values()) {
      const src = this.nodeMap.get(h.spec.sourceId);
      const dst = this.nodeMap.get(h.spec.targetId);
      const endpointsVisible = Boolean(src?.group.visible && dst?.group.visible);
      const matchesFilter = this.activeFilter === 'all' || h.spec.relationType === this.activeFilter;
      h.group.visible = this.visible && endpointsVisible && matchesFilter;
    }
  }

  setConnectionStatuses(statuses: Record<string, 'normal' | 'active' | 'warning' | 'error'>): void {
    for (const [id, handle] of this.handles.entries()) {
      const next = statuses[id] ?? 'normal';
      handle.status = next;
      this.applyVisualColor(handle);
    }
  }

  setSelectedConnection(connectionId: string | null): void {
    for (const [id, handle] of this.handles.entries()) {
      handle.selected = id === connectionId;
      this.applyVisualColor(handle);
    }
  }

  private applyVisualColor(handle: ConnectionVisualHandle): void {
    let colorHex = new THREE.Color(CONNECTION_RELATION_META[handle.spec.relationType].color).getHex();
    if (handle.status === 'error') colorHex = CONNECTION_STATUS_COLORS.error;
    else if (handle.status === 'warning') colorHex = CONNECTION_STATUS_COLORS.warning;
    else if (handle.status === 'active') colorHex = CONNECTION_STATUS_COLORS.active;
    else if (handle.selected) colorHex = 0xfef08a;

    (handle.line.material as THREE.LineBasicMaterial).color.setHex(colorHex);
    (handle.line.material as THREE.LineBasicMaterial).opacity =
      handle.status !== 'normal' || handle.selected ? 1.0 : 0.72;
    (handle.arrowForward.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    if (handle.arrowBackward) {
      (handle.arrowBackward.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    }
    for (const p of handle.particles) {
      (p.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    }
    handle.packetSphere.visible = handle.status === 'active' || handle.status === 'error' || handle.selected;
    (handle.packetSphere.material as THREE.MeshBasicMaterial).color.setHex(
      handle.status === 'error' ? 0xff4444 : 0xfef08a
    );
  }

  getPickableMeshes(): THREE.Object3D[] {
    const out: THREE.Object3D[] = [];
    for (const h of this.handles.values()) {
      if (h.group.visible) out.push(h.hitMesh);
    }
    return out;
  }

  getSpec(id: string): SceneConnectionSpec | undefined {
    return this.handles.get(id)?.spec;
  }

  animate(deltaSec: number, elapsedSec: number): void {
    for (const handle of this.handles.values()) {
      if (!handle.group.visible) continue;
      const speed = handle.status === 'active' ? 0.55 : handle.status === 'error' ? 0.15 : 0.22;
      handle.phase = (handle.phase + deltaSec * speed) % 1;

      const count = handle.particles.length;
      for (let i = 0; i < count; i++) {
        const t = (handle.phase + i / count) % 1;
        handle.particles[i].position.copy(handle.curve.getPoint(t));
      }

      if (handle.packetSphere.visible) {
        const pktT = (elapsedSec * (handle.status === 'error' ? 0.4 : 0.85)) % 1;
        handle.packetSphere.position.copy(handle.curve.getPoint(pktT));
        const pulse = 1 + Math.sin(elapsedSec * 9) * 0.22;
        handle.packetSphere.scale.setScalar(pulse);
      }

      // Blinking effect when fault occurs (status === 'error')
      if (handle.status === 'error') {
        const blink = 0.45 + 0.55 * Math.abs(Math.sin(elapsedSec * 7));
        (handle.line.material as THREE.LineBasicMaterial).opacity = blink;
      }
    }
  }
}
