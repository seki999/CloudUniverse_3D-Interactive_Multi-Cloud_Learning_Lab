<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopNavBar from '@/components/TopNavBar.vue';
import LeftExplorerPanel from '@/components/LeftExplorerPanel.vue';
import Viewport3D from '@/components/Viewport3D.vue';
import RightInspectorPanel from '@/components/RightInspectorPanel.vue';
import BottomSimulationDock from '@/components/BottomSimulationDock.vue';
import MultiCloudCompareModal from '@/components/MultiCloudCompareModal.vue';
import ProgressModal from '@/components/ProgressModal.vue';
import SettingsModal from '@/components/SettingsModal.vue';
import { getPlatformBlueprint } from '@/engine/layout/platformBlueprints';
import { getServiceById } from '@/data/knowledgeBase';
import { SpeechNarrator } from '@/speech/SpeechNarrator';
import { useAppStore } from '@/stores/useAppStore';
import { useSimulationStore } from '@/stores/useSimulationStore';
import type { CloudLayerId, CloudPlatform } from '@/types/cloud';
import type { SpeechQueueItem, SpeechQueueScope } from '@/types/speech';
import type { CloudSceneEngine } from '@/engine/renderer/CloudSceneEngine';

const VALID_PLATFORMS: CloudPlatform[] = ['aws', 'azure', 'gcp', 'oci', 'kubernetes', 'multi-cloud'];

const route = useRoute();
const router = useRouter();
const appStore = useAppStore();
const simStore = useSimulationStore();

const viewportRef = ref<InstanceType<typeof Viewport3D> | null>(null);
const sceneEngineRef = ref<CloudSceneEngine | null>(null);
const availableVoices = ref<SpeechSynthesisVoice[]>([]);
const resizingSide = ref<'left' | 'right' | null>(null);

function startPanelResize(side: 'left' | 'right', ev: PointerEvent): void {
  ev.preventDefault();
  resizingSide.value = side;
  const startX = ev.clientX;
  const startWidth = side === 'left' ? appStore.leftPanelWidth : appStore.rightPanelWidth;
  const minWidth = side === 'left' ? 200 : 260;

  const prevSelect = document.body.style.userSelect;
  const prevCursor = document.body.style.cursor;
  document.body.style.userSelect = 'none';
  document.body.style.cursor = 'col-resize';

  const onMove = (moveEv: PointerEvent) => {
    const otherWidth =
      side === 'left'
        ? appStore.rightPanelOpen
          ? appStore.rightPanelWidth
          : 0
        : appStore.leftPanelOpen
          ? appStore.leftPanelWidth
          : 0;
    const maxWidth = Math.max(minWidth + 100, window.innerWidth - otherWidth - 260);
    const delta = moveEv.clientX - startX;
    const nextWidth = side === 'left' ? startWidth + delta : startWidth - delta;
    const clamped = Math.round(Math.max(minWidth, Math.min(maxWidth, nextWidth)));
    if (side === 'left') {
      appStore.leftPanelWidth = clamped;
    } else {
      appStore.rightPanelWidth = clamped;
    }
  };

  const onUp = () => {
    resizingSide.value = null;
    document.body.style.userSelect = prevSelect;
    document.body.style.cursor = prevCursor;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function resetPanelWidth(side: 'left' | 'right'): void {
  if (side === 'left') appStore.leftPanelWidth = 296;
  else appStore.rightPanelWidth = 380;
}

const narrator = new SpeechNarrator({
  onStateChange: (st) => {
    appStore.speechState = st;
  },
  onFocusItem: (item) => {
    if (item.serviceId) {
      appStore.selectedServiceId = item.serviceId;
    }
    if (item.nodeId && sceneEngineRef.value) {
      sceneEngineRef.value.selectNodeById(item.nodeId, appStore.speechState.autoFocusCamera, false);
    }
  },
  onItemFinished: (item) => {
    appStore.recordSpeechCompleted(item.serviceId);
  },
});

function syncNarratorConfig(): void {
  narrator.configure({
    languageMode: appStore.speechState.languageMode,
    voiceURI: appStore.speechState.voiceURI,
    rate: appStore.speechState.rate,
    volume: appStore.speechState.volume,
    loop: appStore.speechState.loop,
    autoFocusCamera: appStore.speechState.autoFocusCamera,
  });
}

function toSpeechQueueItem(nodeId: string, serviceId: string): SpeechQueueItem | null {
  const svc = getServiceById(serviceId);
  if (!svc) return null;
  return {
    id: `${nodeId}-${serviceId}`,
    nodeId,
    serviceId,
    titleZh: svc.nameZh,
    titleEn: svc.nameEn,
    textZh: svc.speechZh,
    textEn: svc.speechEn,
    textJa: svc.speechJa,
  };
}

function buildQueueForScope(scope: SpeechQueueScope): SpeechQueueItem[] {
  const bp = getPlatformBlueprint(appStore.activePlatform);
  const items: SpeechQueueItem[] = [];
  const seen = new Set<string>();

  const pushNode = (nodeId: string, serviceId: string) => {
    const key = `${nodeId}:${serviceId}`;
    if (seen.has(key)) return;
    const item = toSpeechQueueItem(nodeId, serviceId);
    if (item) {
      seen.add(key);
      items.push(item);
    }
  };

  if (scope === 'single') {
    if (appStore.selectedNode) {
      pushNode(appStore.selectedNode.id, appStore.selectedNode.serviceId);
    } else if (appStore.selectedServiceId) {
      const match = bp.nodes.find((n) => n.serviceId === appStore.selectedServiceId);
      pushNode(match?.id ?? '', appStore.selectedServiceId);
    }
    return items;
  }

  if (scope === 'selected') {
    const ids = appStore.selectedNodeIds;
    if (ids.length > 0) {
      for (const id of ids) {
        const node = bp.nodes.find((n) => n.id === id);
        if (node) pushNode(node.id, node.serviceId);
      }
      return items;
    }
    return buildQueueForScope('single');
  }

  if (scope === 'layer') {
    const activeLayers =
      appStore.selectedLayers.length > 0
        ? appStore.selectedLayers
        : appStore.selectedNode
          ? [appStore.selectedNode.layer]
          : [];
    const targetNodes =
      activeLayers.length > 0
        ? bp.nodes.filter((n) => activeLayers.includes(n.layer))
        : bp.nodes;
    for (const node of targetNodes) pushNode(node.id, node.serviceId);
    return items;
  }

  if (scope === 'vpc') {
    const vpcNodes = bp.nodes.filter(
      (n) =>
        n.modelType === 'vpc' ||
        n.modelType === 'subnet' ||
        n.modelType === 'router' ||
        n.modelType === 'gateway' ||
        n.modelType === 'load-balancer' ||
        n.modelType === 'firewall' ||
        (n.parentId && n.parentId.toLowerCase().includes('vpc')) ||
        (n.parentId && n.parentId.toLowerCase().includes('vnet')) ||
        (n.parentId && n.parentId.toLowerCase().includes('vcn')) ||
        (n.parentId && n.parentId.toLowerCase().includes('sub'))
    );
    for (const node of vpcNodes.length > 0 ? vpcNodes : bp.nodes) {
      pushNode(node.id, node.serviceId);
    }
    return items;
  }

  if (scope === 'k8s-zone') {
    const k8sNodes = bp.nodes.filter(
      (n) =>
        n.modelType === 'k8s-cluster' ||
        n.modelType === 'k8s-node' ||
        n.modelType === 'k8s-pod' ||
        n.modelType === 'k8s-container' ||
        n.layer === 9
    );
    for (const node of k8sNodes.length > 0 ? k8sNodes : bp.nodes) {
      pushNode(node.id, node.serviceId);
    }
    return items;
  }

  // full-architecture
  for (const node of bp.nodes) {
    pushNode(node.id, node.serviceId);
  }
  return items;
}

function handleStartSpeech(scope: SpeechQueueScope): void {
  syncNarratorConfig();
  const queue = buildQueueForScope(scope);
  if (queue.length > 0) {
    narrator.startQueue(queue, 0);
  }
}

function handleSpeakLayer(layerId: CloudLayerId): void {
  syncNarratorConfig();
  const bp = getPlatformBlueprint(appStore.activePlatform);
  const queue: SpeechQueueItem[] = [];
  for (const node of bp.nodes.filter((n) => n.layer === layerId)) {
    const item = toSpeechQueueItem(node.id, node.serviceId);
    if (item) queue.push(item);
  }
  if (queue.length === 0) {
    // Fallback to all blueprint nodes if the platform has no 3D node on that exact layer
    for (const node of bp.nodes.slice(0, 6)) {
      const item = toSpeechQueueItem(node.id, node.serviceId);
      if (item) queue.push(item);
    }
  }
  if (queue.length > 0) {
    narrator.startQueue(queue, 0);
  }
}

async function handleFocusService(serviceId: string, platform: CloudPlatform): Promise<void> {
  if (appStore.activePlatform !== platform) {
    appStore.setPlatform(platform);
    await router.push(`/lab/${platform}`);
    await nextTick();
  }
  appStore.selectedServiceId = serviceId;
  appStore.selectedConnection = null;
  appStore.rightPanelOpen = true;
  await nextTick();
  viewportRef.value?.focusService(serviceId);
}

async function handleSelectScenario(scenarioId: string, platform: CloudPlatform): Promise<void> {
  if (appStore.activePlatform !== platform) {
    appStore.setPlatform(platform);
    await router.push(`/lab/${platform}`);
    await nextTick();
  }
  simStore.selectScenario(scenarioId);
  appStore.bottomPanelOpen = true;
  if (appStore.learningMode === 'compare') {
    appStore.learningMode = 'simulation';
  }
}

function handleEngineReady(engine: CloudSceneEngine): void {
  sceneEngineRef.value = engine;
}

// Sync route param -> active platform
watch(
  () => route.params.platform,
  (raw) => {
    const p = String(raw || 'aws') as CloudPlatform;
    if (VALID_PLATFORMS.includes(p) && appStore.activePlatform !== p) {
      appStore.setPlatform(p);
    }
  },
  { immediate: true }
);

// Sync simulation step subtitles to narrator when voice-sync is enabled
watch(
  () => simStore.runtime.currentStepIndex,
  (idx) => {
    if (!simStore.syncSpeechOnStep || idx < 0 || !simStore.activeScenario) return;
    const step = simStore.activeScenario.steps[idx];
    if (!step) return;
    syncNarratorConfig();
    narrator.startQueue([
      {
        id: `sim-step-${step.id}`,
        nodeId: step.targetNodeId,
        titleZh: step.titleZh,
        titleEn: step.titleEn,
        textZh: simStore.runtime.subtitleZh || step.speechZh,
        textEn: simStore.runtime.subtitleEn || step.speechEn,
      },
    ]);
  }
);

// Keep available browser voices refreshed
function refreshVoiceList(): void {
  availableVoices.value = narrator.refreshVoices();
}

onMounted(() => {
  appStore.speechState = narrator.getState();
  syncNarratorConfig();
  refreshVoiceList();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoiceList);
  }
});

onUnmounted(() => {
  narrator.stop();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoiceList);
  }
});
</script>

<template>
  <div class="cu-app-shell" :class="{ 'fullscreen-3d': appStore.isFullscreen3D }">
    <TopNavBar
      v-if="!appStore.isFullscreen3D"
      @focus-service="handleFocusService"
      @select-scenario="handleSelectScenario"
    />

    <main class="cu-workspace">
      <LeftExplorerPanel
        @focus-service="handleFocusService"
        @select-scenario="handleSelectScenario"
        @speak-layer="handleSpeakLayer"
      />

      <div
        v-if="appStore.leftPanelOpen && !appStore.isFullscreen3D"
        class="cu-resizer"
        :class="{ active: resizingSide === 'left' }"
        data-testid="left-panel-resizer"
        role="separator"
        aria-orientation="vertical"
        :title="appStore.language === 'en' ? 'Drag to resize · Double-click to reset' : '左右拖动调整宽度 · 双击重置默认宽度'"
        @pointerdown="startPanelResize('left', $event)"
        @dblclick="resetPanelWidth('left')"
      />

      <Viewport3D ref="viewportRef" @engine-ready="handleEngineReady" />

      <div
        v-if="appStore.rightPanelOpen && !appStore.isFullscreen3D"
        class="cu-resizer"
        :class="{ active: resizingSide === 'right' }"
        data-testid="right-panel-resizer"
        role="separator"
        aria-orientation="vertical"
        :title="appStore.language === 'en' ? 'Drag to resize · Double-click to reset' : '左右拖动调整宽度 · 双击重置默认宽度'"
        @pointerdown="startPanelResize('right', $event)"
        @dblclick="resetPanelWidth('right')"
      />

      <RightInspectorPanel
        :available-voices="availableVoices"
        @focus-service="handleFocusService"
        @start-speech="handleStartSpeech"
        @speech-pause="narrator.pause()"
        @speech-resume="narrator.resume()"
        @speech-stop="narrator.stop()"
        @speech-skip="narrator.skipNext()"
        @speech-config-change="syncNarratorConfig"
      />
    </main>

    <BottomSimulationDock @select-scenario="handleSelectScenario" />

    <MultiCloudCompareModal
      v-if="appStore.learningMode === 'compare'"
      @focus-service="handleFocusService"
      @close="appStore.learningMode = 'explore'"
    />

    <ProgressModal v-if="appStore.showProgressModal" @close="appStore.showProgressModal = false" />

    <SettingsModal v-if="appStore.showSettingsModal" @close="appStore.showSettingsModal = false" />
  </div>
</template>

<style scoped>
.cu-app-shell {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-app);
  color: var(--text-primary);
}
.cu-workspace {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

.cu-resizer {
  width: 6px;
  margin: 0 -2px;
  cursor: col-resize;
  flex-shrink: 0;
  position: relative;
  z-index: 25;
  touch-action: none;
  background: transparent;
}

.cu-resizer::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  transform: translateX(-50%);
  background: transparent;
  transition: background 0.15s, width 0.15s;
}

.cu-resizer:hover::after,
.cu-resizer.active::after {
  width: 3px;
  background: var(--accent);
}
</style>
