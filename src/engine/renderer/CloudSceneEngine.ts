import * as THREE from 'three';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { CLOUD_LAYERS } from '@/data/taxonomy';
import type {
  ArchitecturePlane,
  CloudLayerId,
  CrossCuttingCapability,
  LanguageCode,
  OsiLayer,
  QualityPreset,
  ThemeMode,
} from '@/types/cloud';
import type {
  CameraViewPreset,
  ConnectionRelationType,
  PlatformSceneBlueprint,
  ResourceRuntimeStatus,
  SceneConnectionSpec,
  SceneNodeSpec,
  Vec3,
} from '@/types/scene';
import {
  applyNodeStatusVisual,
  buildNodeVisual,
  setNodeSpeakingLabel,
  updateNodeLabelElement,
  type NodeVisualHandle,
} from '@/engine/models/ModelFactory';
import { ConnectionManager } from '@/engine/connections/ConnectionManager';
import { CameraController } from '@/engine/camera/CameraController';

export interface SceneCallbacks {
  onSelectNodes?: (nodeIds: string[], primaryNode: SceneNodeSpec | null) => void;
  onSelectConnection?: (conn: SceneConnectionSpec | null) => void;
  onNodeMoved?: (nodeId: string, position: Vec3) => void;
  onDrillDownChange?: (drillNode: SceneNodeSpec | null) => void;
}

export class CloudSceneEngine {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer | null = null;
  private labelRenderer: CSS2DRenderer;
  private cameraController: CameraController;
  private transformControls: TransformControls;
  private connectionManager: ConnectionManager;
  private gridHelper: THREE.GridHelper;
  private nodesGroup = new THREE.Group();
  private drillGroup = new THREE.Group();
  private nodeHandles = new Map<string, NodeVisualHandle>();

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private clock = new THREE.Clock();
  private rafId = 0;
  private disposed = false;

  private callbacks: SceneCallbacks;
  private currentLang: LanguageCode = 'zh';
  private selectedNodeIds = new Set<string>();
  private selectedConnectionId: string | null = null;
  private speakingNodeId: string | null = null;
  private speakingServiceId: string | null = null;
  private speakingPaused = false;
  private hiddenNodeIds = new Set<string>();
  private drillNodeId: string | null = null;
  private editTransformEnabled = false;
  private explodedView = false;
  private layerSpacing = 1.6;
  private globalOpacity = 1.0;
  private dimUnselected = false;
  private labelsVisible = true;
  private visibleLayers: Set<CloudLayerId> | null = null;
  private activeCrossCutting: CrossCuttingCapability | null = null;
  private activeOsiLayer: OsiLayer | null = null;
  private activePlane: ArchitecturePlane | null = null;
  private resizeObserver: ResizeObserver | null = null;
  public webglSupported = true;

  constructor(container: HTMLElement, callbacks: SceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xffffff);
    this.scene.fog = new THREE.FogExp2(0xffffff, 0.0028);

    const width = Math.max(container.clientWidth || 800, 320);
    const height = Math.max(container.clientHeight || 600, 240);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.2, 260);
    camera.position.set(24, 18, 28);

    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.domElement.className = 'cu-webgl-canvas';
      container.appendChild(this.renderer.domElement);
    } catch {
      this.webglSupported = false;
    }

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(width, height);
    this.labelRenderer.domElement.className = 'cu-css2d-layer';
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.inset = '0';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    container.appendChild(this.labelRenderer.domElement);

    const eventTarget = this.renderer?.domElement ?? container;
    this.cameraController = new CameraController(camera, eventTarget);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.25);
    this.scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, 1.35);
    dir.position.set(18, 32, 20);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    this.scene.add(dir);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rim.position.set(-22, 14, -18);
    this.scene.add(rim);

    // Subtle spatial grid on white studio canvas
    this.gridHelper = new THREE.GridHelper(64, 32, 0xcbd5e1, 0xe2e8f0);
    this.gridHelper.position.y = -2.75;
    this.scene.add(this.gridHelper);

    this.scene.add(this.nodesGroup);
    this.scene.add(this.drillGroup);

    this.connectionManager = new ConnectionManager(this.scene);

    // TransformControls for live node dragging with real-time connection line updates
    this.transformControls = new TransformControls(camera, eventTarget);
    this.transformControls.setMode('translate');
    this.transformControls.addEventListener('dragging-changed', (ev) => {
      this.cameraController.controls.enabled = !ev.value;
      if (!ev.value && this.transformControls.object) {
        const nid = this.transformControls.object.userData?.nodeId as string | undefined;
        if (nid) {
          const handle = this.nodeHandles.get(nid);
          if (handle) {
            handle.basePosition.copy(handle.group.position);
            this.callbacks.onNodeMoved?.(nid, {
              x: Number(handle.group.position.x.toFixed(2)),
              y: Number(handle.group.position.y.toFixed(2)),
              z: Number(handle.group.position.z.toFixed(2)),
            });
          }
        }
      }
    });
    this.transformControls.addEventListener('objectChange', () => {
      const nid = this.transformControls.object?.userData?.nodeId as string | undefined;
      if (nid) {
        this.connectionManager.updateEndpointsForNode(nid);
      }
    });
    const tcHelper = this.transformControls.getHelper();
    tcHelper.visible = false;
    this.scene.add(tcHelper);

    // Pointer interaction listeners
    eventTarget.addEventListener('pointerdown', this.handlePointerDown);
    eventTarget.addEventListener('pointerup', this.handlePointerUp);
    eventTarget.addEventListener('dblclick', this.handleDoubleClick);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.startLoop();
  }

  loadBlueprint(blueprint: PlatformSceneBlueprint, customLayout?: Record<string, Vec3>): void {
    this.exitDrillDown();
    this.clearNodes();
    this.selectedNodeIds.clear();
    this.selectedConnectionId = null;
    this.hiddenNodeIds.clear();
    this.transformControls.detach();
    this.transformControls.getHelper().visible = false;

    for (const nodeSpec of blueprint.nodes) {
      const handle = buildNodeVisual(nodeSpec, this.currentLang);
      if (customLayout && customLayout[nodeSpec.id]) {
        const p = customLayout[nodeSpec.id];
        handle.basePosition.set(p.x, p.y, p.z);
        handle.group.position.set(p.x, p.y, p.z);
      }
      this.nodeHandles.set(nodeSpec.id, handle);
      this.nodesGroup.add(handle.group);
    }

    this.connectionManager.buildConnections(blueprint.connections, this.nodeHandles);
    this.applyExplodedAndFilters();
    this.cameraController.setDefault(
      blueprint.defaultCamera.position,
      blueprint.defaultCamera.target,
      false
    );
  }

  private clearNodes(): void {
    for (const handle of this.nodeHandles.values()) {
      handle.group.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      handle.labelEl.remove();
      this.nodesGroup.remove(handle.group);
    }
    this.nodeHandles.clear();
    this.connectionManager.clear();
  }

  setLanguage(lang: LanguageCode): void {
    this.currentLang = lang;
    for (const handle of this.nodeHandles.values()) {
      updateNodeLabelElement(handle.labelEl, handle.spec, lang);
    }
    this.applySpeakingIndicator();
  }

  setSpeakingNode(nodeId: string | null, serviceId: string | null = null, paused = false): void {
    this.speakingNodeId = nodeId || null;
    this.speakingServiceId = serviceId || null;
    this.speakingPaused = paused;
    this.applySpeakingIndicator();
  }

  private applySpeakingIndicator(): void {
    for (const handle of this.nodeHandles.values()) {
      const matched =
        (this.speakingNodeId !== null && handle.spec.id === this.speakingNodeId) ||
        (!this.speakingNodeId &&
          this.speakingServiceId !== null &&
          handle.spec.serviceId === this.speakingServiceId);
      setNodeSpeakingLabel(handle.labelEl, matched, this.speakingPaused, this.currentLang);
      handle.labelEl.style.zIndex = matched ? '30' : '';
      if (matched && handle.group.visible) {
        handle.labelObject.visible = true;
      }
    }
  }

  setTheme(theme: ThemeMode): void {
    const bg = theme === 'light' ? 0xffffff : 0x0b1220;
    this.scene.background = new THREE.Color(bg);
    this.scene.fog = new THREE.FogExp2(bg, theme === 'light' ? 0.0028 : 0.0085);
    this.scene.remove(this.gridHelper);
    this.gridHelper.geometry.dispose();
    this.gridHelper = new THREE.GridHelper(
      64,
      32,
      theme === 'light' ? 0xcbd5e1 : 0x1e3a5f,
      theme === 'light' ? 0xe2e8f0 : 0x162238
    );
    this.gridHelper.position.y = -2.75;
    this.scene.add(this.gridHelper);
  }

  setQuality(preset: QualityPreset): void {
    if (!this.renderer) return;
    if (preset === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.connectionManager.setParticleDensity(1);
    } else if (preset === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.connectionManager.setParticleDensity(2);
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.connectionManager.setParticleDensity(3);
    }
  }

  setExplodedView(enabled: boolean, spacing?: number): void {
    this.explodedView = enabled;
    if (typeof spacing === 'number') this.layerSpacing = spacing;
    this.applyExplodedAndFilters();
  }

  setLayerSpacing(spacing: number): void {
    this.layerSpacing = spacing;
    this.applyExplodedAndFilters();
  }

  setGlobalOpacity(opacity: number): void {
    this.globalOpacity = Math.max(0.15, Math.min(1, opacity));
    this.refreshOpacityAndHighlights();
  }

  setNodeOpacity(nodeId: string, opacity: number): void {
    const h = this.nodeHandles.get(nodeId);
    if (!h) return;
    h.customOpacity = Math.max(0.1, Math.min(1, opacity));
    this.refreshOpacityAndHighlights();
  }

  setDimUnselected(enabled: boolean): void {
    this.dimUnselected = enabled;
    this.refreshOpacityAndHighlights();
  }

  setLabelsVisible(visible: boolean): void {
    this.labelsVisible = visible;
    for (const h of this.nodeHandles.values()) {
      h.labelObject.visible = visible && h.group.visible;
    }
  }

  setConnectionsVisible(visible: boolean): void {
    this.connectionManager.setVisible(visible);
  }

  setConnectionFilter(filter: ConnectionRelationType | 'all'): void {
    this.connectionManager.setRelationFilter(filter);
  }

  setLayerFilter(layers: CloudLayerId[] | null): void {
    this.visibleLayers = layers && layers.length > 0 ? new Set(layers) : null;
    this.applyExplodedAndFilters();
  }

  setCrossCuttingFilter(cap: CrossCuttingCapability | null): void {
    this.activeCrossCutting = cap;
    this.applyExplodedAndFilters();
  }

  setOsiLayerFilter(osi: OsiLayer | null): void {
    this.activeOsiLayer = osi;
    this.applyExplodedAndFilters();
  }

  setPlaneFilter(plane: ArchitecturePlane | null): void {
    this.activePlane = plane;
    this.applyExplodedAndFilters();
  }

  setTransformEditMode(enabled: boolean): void {
    this.editTransformEnabled = enabled;
    const tcHelper = this.transformControls.getHelper();
    if (!enabled) {
      this.transformControls.detach();
      tcHelper.visible = false;
      return;
    }
    const firstId = Array.from(this.selectedNodeIds)[0];
    if (firstId && this.nodeHandles.has(firstId)) {
      this.transformControls.attach(this.nodeHandles.get(firstId)!.group);
      tcHelper.visible = true;
    }
  }

  hideSelectedNodes(): void {
    for (const id of this.selectedNodeIds) {
      this.hiddenNodeIds.add(id);
    }
    this.selectedNodeIds.clear();
    this.transformControls.detach();
    this.transformControls.getHelper().visible = false;
    this.applyExplodedAndFilters();
    this.callbacks.onSelectNodes?.([], null);
  }

  restoreAllNodes(): void {
    this.hiddenNodeIds.clear();
    for (const h of this.nodeHandles.values()) {
      h.customOpacity = null;
    }
    this.applyExplodedAndFilters();
  }

  selectNodeById(nodeId: string, focusCamera = true, multi = false): void {
    const handle = this.nodeHandles.get(nodeId);
    if (!handle) return;
    if (!multi) this.selectedNodeIds.clear();
    this.selectedNodeIds.add(nodeId);
    this.selectedConnectionId = null;
    this.connectionManager.setSelectedConnection(null);

    if (this.editTransformEnabled) {
      this.transformControls.attach(handle.group);
      this.transformControls.getHelper().visible = true;
    }
    this.refreshOpacityAndHighlights();
    if (focusCamera) {
      const p = handle.group.position;
      this.cameraController.focusPoint({ x: p.x, y: p.y, z: p.z }, handle.spec.isContainer ? 20 : 11);
    }
    this.callbacks.onSelectNodes?.(Array.from(this.selectedNodeIds), handle.spec);
  }

  focusNodeByServiceId(serviceId: string): SceneNodeSpec | null {
    for (const handle of this.nodeHandles.values()) {
      if (handle.spec.serviceId === serviceId) {
        this.selectNodeById(handle.spec.id, true, false);
        return handle.spec;
      }
    }
    return null;
  }

  selectConnectionById(connectionId: string | null): void {
    this.selectedConnectionId = connectionId;
    this.connectionManager.setSelectedConnection(connectionId);
    const spec = connectionId ? this.connectionManager.getSpec(connectionId) ?? null : null;
    this.callbacks.onSelectConnection?.(spec);
  }

  updateRuntimeStates(
    nodeStatuses: Record<string, ResourceRuntimeStatus>,
    connectionStatuses: Record<string, 'normal' | 'active' | 'warning' | 'error'>,
    activeNodeId: string | null,
    autoFollowCamera = false
  ): void {
    for (const [id, handle] of this.nodeHandles.entries()) {
      const st = nodeStatuses[id] ?? 'healthy';
      applyNodeStatusVisual(handle, st);
    }
    this.connectionManager.setConnectionStatuses(connectionStatuses);
    if (activeNodeId && this.nodeHandles.has(activeNodeId)) {
      const h = this.nodeHandles.get(activeNodeId)!;
      if (autoFollowCamera) {
        this.cameraController.focusPoint(
          { x: h.group.position.x, y: h.group.position.y, z: h.group.position.z },
          13
        );
      }
    }
  }

  setViewPreset(preset: CameraViewPreset): void {
    this.cameraController.setViewPreset(preset);
  }

  setAutoTour(enabled: boolean): void {
    this.cameraController.setAutoTour(enabled);
  }

  getCameraState(): { position: Vec3; target: Vec3 } {
    return this.cameraController.getState();
  }

  restoreCameraState(pos: Vec3, target: Vec3): void {
    this.cameraController.flyTo(pos, target, 0.7);
  }

  resetAll(): void {
    this.exitDrillDown();
    this.hiddenNodeIds.clear();
    this.visibleLayers = null;
    this.activeCrossCutting = null;
    this.activeOsiLayer = null;
    this.activePlane = null;
    this.explodedView = false;
    this.layerSpacing = 1.6;
    this.globalOpacity = 1.0;
    this.dimUnselected = false;
    this.selectedNodeIds.clear();
    this.selectedConnectionId = null;
    this.transformControls.detach();
    this.transformControls.getHelper().visible = false;
    for (const h of this.nodeHandles.values()) {
      h.customOpacity = null;
      h.basePosition.set(h.spec.position.x, h.spec.position.y, h.spec.position.z);
    }
    this.applyExplodedAndFilters();
    this.connectionManager.setSelectedConnection(null);
    this.cameraController.reset();
    this.callbacks.onSelectNodes?.([], null);
    this.callbacks.onSelectConnection?.(null);
  }

  /** Double-click drill-down into internal sub-components or container scope */
  enterDrillDown(nodeId: string): void {
    const handle = this.nodeHandles.get(nodeId);
    if (!handle) return;
    this.clearDrillGroup();
    this.drillNodeId = nodeId;

    const internals = handle.spec.internalComponents;
    if (internals && internals.length > 0) {
      // Display dedicated zoomed internal architecture stage above the node
      const origin = handle.group.position.clone();
      const stageBase = new THREE.Mesh(
        new THREE.BoxGeometry(9.5, 0.25, 4.8),
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          transparent: true,
          opacity: 0.88,
        })
      );
      stageBase.position.set(origin.x, origin.y + 3.2, origin.z);
      this.drillGroup.add(stageBase);

      for (const comp of internals) {
        const subSpec: SceneNodeSpec = {
          id: comp.id,
          serviceId: handle.spec.serviceId,
          platform: handle.spec.platform,
          labelZh: comp.labelZh,
          labelEn: comp.labelEn,
          subLabel: this.currentLang === 'en' ? comp.descEn : comp.descZh,
          modelType: comp.modelType,
          layer: handle.spec.layer,
          position: {
            x: origin.x + comp.offset.x,
            y: origin.y + 4.3 + comp.offset.y,
            z: origin.z + comp.offset.z,
          },
        };
        const subHandle = buildNodeVisual(subSpec, this.currentLang);
        this.drillGroup.add(subHandle.group);
      }
      this.cameraController.focusPoint({ x: origin.x, y: origin.y + 4.0, z: origin.z }, 11);
    } else {
      // Container drill-down: dim unrelated nodes and focus tightly on container & children
      this.dimUnselected = true;
      this.selectedNodeIds.clear();
      this.selectedNodeIds.add(nodeId);
      for (const h of this.nodeHandles.values()) {
        if (h.spec.parentId === nodeId || h.spec.scopeGroup === handle.spec.scopeGroup) {
          this.selectedNodeIds.add(h.spec.id);
        }
      }
      this.refreshOpacityAndHighlights();
      const p = handle.group.position;
      this.cameraController.focusPoint({ x: p.x, y: p.y + 1.5, z: p.z }, 14);
    }
    this.callbacks.onDrillDownChange?.(handle.spec);
  }

  exitDrillDown(): void {
    if (!this.drillNodeId) return;
    this.clearDrillGroup();
    this.drillNodeId = null;
    this.dimUnselected = false;
    this.refreshOpacityAndHighlights();
    this.cameraController.reset();
    this.callbacks.onDrillDownChange?.(null);
  }

  private clearDrillGroup(): void {
    while (this.drillGroup.children.length > 0) {
      const child = this.drillGroup.children[0];
      child.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const label = (o as unknown as { element?: HTMLElement }).element;
        if (label) label.remove();
      });
      this.drillGroup.remove(child);
    }
  }

  private applyExplodedAndFilters(): void {
    for (const [id, handle] of this.nodeHandles.entries()) {
      const spec = handle.spec;
      let visible = !this.hiddenNodeIds.has(id);

      if (visible && this.visibleLayers) {
        visible = this.visibleLayers.has(spec.layer);
      }
      if (visible && this.activeCrossCutting) {
        visible = Boolean(spec.crossCutting?.includes(this.activeCrossCutting));
      }
      if (visible && this.activeOsiLayer) {
        visible = Boolean(spec.osiLayers?.includes(this.activeOsiLayer));
      }
      if (visible && this.activePlane) {
        visible = Boolean(spec.planes?.includes(this.activePlane));
      }

      handle.group.visible = visible;
      handle.labelObject.visible = visible && this.labelsVisible;

      // Exploded Y elevation by functional cloud layer
      const layerMeta = CLOUD_LAYERS.find((l) => l.id === spec.layer);
      const yExplode = this.explodedView && layerMeta ? (layerMeta.id - 5) * this.layerSpacing : 0;
      handle.group.position.set(
        handle.basePosition.x,
        handle.basePosition.y + yExplode,
        handle.basePosition.z
      );
    }

    this.connectionManager.updateEndpointsForNode();
    this.refreshOpacityAndHighlights();
  }

  private refreshOpacityAndHighlights(): void {
    const hasSelection = this.selectedNodeIds.size > 0;
    for (const [id, handle] of this.nodeHandles.entries()) {
      const isSelected = this.selectedNodeIds.has(id);
      const baseOp = handle.spec.isContainer
        ? handle.spec.modelType === 'region'
          ? 0.1
          : 0.2
        : 1.0;

      let targetOpacity = handle.customOpacity ?? baseOp * this.globalOpacity;
      if (this.dimUnselected && hasSelection && !isSelected) {
        targetOpacity *= 0.22;
      }

      for (const mat of handle.materials) {
        if ('opacity' in mat) {
          const m = mat as THREE.MeshStandardMaterial;
          if (mat !== handle.beaconMesh.material) {
            m.transparent = targetOpacity < 0.99 || handle.spec.isContainer === true;
            m.opacity = Math.max(0.05, Math.min(1, targetOpacity));
          }
          if ('emissiveIntensity' in m) {
            m.emissiveIntensity = isSelected ? 0.65 : 0.22;
          }
        }
      }
      handle.labelEl.classList.toggle('cu-3d-label-selected', isSelected);
      handle.labelEl.style.opacity =
        this.dimUnselected && hasSelection && !isSelected ? '0.28' : '1';
    }
  }

  private handlePointerDown = (ev: PointerEvent): void => {
    this.pointerDownPos = { x: ev.clientX, y: ev.clientY };
  };

  private handlePointerUp = (ev: PointerEvent): void => {
    const dx = ev.clientX - this.pointerDownPos.x;
    const dy = ev.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Was an orbit drag, not a click

    const rect = this.container.getBoundingClientRect();
    this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.cameraController.camera);

    // Prioritize non-container resource models, then connections, then containers
    const nonContainerMeshes: THREE.Object3D[] = [];
    const containerMeshes: THREE.Object3D[] = [];
    for (const h of this.nodeHandles.values()) {
      if (!h.group.visible) continue;
      h.group.traverse((child) => {
        if (child.userData?.pickable) {
          if (h.spec.isContainer) containerMeshes.push(child);
          else nonContainerMeshes.push(child);
        }
      });
    }

    const hitNodes = this.raycaster.intersectObjects(nonContainerMeshes, false);
    if (hitNodes.length > 0) {
      const nid = hitNodes[0].object.userData.nodeId as string;
      this.selectNodeById(nid, false, ev.shiftKey || ev.ctrlKey || ev.metaKey);
      return;
    }

    const hitConns = this.raycaster.intersectObjects(this.connectionManager.getPickableMeshes(), false);
    if (hitConns.length > 0) {
      const cid = hitConns[0].object.userData.connectionId as string;
      this.selectConnectionById(cid);
      return;
    }

    const hitContainers = this.raycaster.intersectObjects(containerMeshes, false);
    if (hitContainers.length > 0) {
      const nid = hitContainers[0].object.userData.nodeId as string;
      this.selectNodeById(nid, false, ev.shiftKey || ev.ctrlKey || ev.metaKey);
    }
  };

  private handleDoubleClick = (ev: MouseEvent): void => {
    const rect = this.container.getBoundingClientRect();
    this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.cameraController.camera);

    const pickables: THREE.Object3D[] = [];
    for (const h of this.nodeHandles.values()) {
      if (!h.group.visible) continue;
      h.group.traverse((c) => {
        if (c.userData?.pickable) pickables.push(c);
      });
    }
    const hits = this.raycaster.intersectObjects(pickables, false);
    if (hits.length > 0) {
      const nid = hits[0].object.userData.nodeId as string;
      this.enterDrillDown(nid);
    }
  };

  private handleResize(): void {
    const w = Math.max(this.container.clientWidth || 800, 320);
    const h = Math.max(this.container.clientHeight || 600, 240);
    this.cameraController.camera.aspect = w / h;
    this.cameraController.camera.updateProjectionMatrix();
    this.renderer?.setSize(w, h);
    this.labelRenderer.setSize(w, h);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      const delta = Math.min(this.clock.getDelta(), 0.1);
      const elapsed = this.clock.elapsedTime;

      this.cameraController.update(delta);
      this.connectionManager.animate(delta, elapsed);

      // Subtle LOD & status pulse animation
      const camPos = this.cameraController.camera.position;
      for (const h of this.nodeHandles.values()) {
        if (!h.group.visible) continue;
        if (h.status === 'active' || h.status === 'error') {
          const s = 1 + Math.sin(elapsed * 6) * 0.15;
          h.beaconMesh.scale.setScalar(s);
        } else {
          h.beaconMesh.scale.setScalar(1);
        }
        // Distance-based label detail (LOD) to keep complex scenes readable
        const dist = camPos.distanceTo(h.group.position);
        h.labelEl.classList.toggle('cu-3d-label-compact', dist > 38);
      }

      if (this.renderer) {
        this.renderer.render(this.scene, this.cameraController.camera);
      }
      this.labelRenderer.render(this.scene, this.cameraController.camera);
    };
    tick();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    const eventTarget = this.renderer?.domElement ?? this.container;
    eventTarget.removeEventListener('pointerdown', this.handlePointerDown);
    eventTarget.removeEventListener('pointerup', this.handlePointerUp);
    eventTarget.removeEventListener('dblclick', this.handleDoubleClick);
    this.clearNodes();
    this.clearDrillGroup();
    this.transformControls.dispose();
    this.cameraController.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
    this.labelRenderer.domElement.remove();
  }
}
