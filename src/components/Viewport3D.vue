<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { CloudSceneEngine } from '@/engine/renderer/CloudSceneEngine';
import { getPlatformBlueprint } from '@/engine/layout/platformBlueprints';
import { CONNECTION_RELATION_META } from '@/data/taxonomy';
import { useAppStore } from '@/stores/useAppStore';
import { useSimulationStore } from '@/stores/useSimulationStore';
import type { CameraViewPreset, ConnectionRelationType, SceneNodeSpec } from '@/types/scene';

const emit = defineEmits<{
  (e: 'engine-ready', engine: CloudSceneEngine): void;
}>();

const appStore = useAppStore();
const simStore = useSimulationStore();
const isEn = computed(() => appStore.language === 'en');

const canvasHost = ref<HTMLElement | null>(null);
const sceneEngine = ref<CloudSceneEngine | null>(null);
const showCameraPresets = ref(false);

const activeSubtitle = computed(() => {
  if (appStore.speechState.playing && appStore.speechState.currentSubtitle) {
    const full = appStore.speechState.currentSubtitle;
    const spokenEnd = Math.max(0, Math.min(full.length, appStore.speechState.spokenCharIndex || 0));
    const totalSegs = appStore.speechState.totalSegments || 1;
    const segIdx = (appStore.speechState.currentSegmentIndex || 0) + 1;
    return {
      source: appStore.speechState.fallbackMode
        ? isEn.value
          ? 'Speech (Text Fallback)'
          : '朗读字幕（文本回退）'
        : isEn.value
          ? 'Speech Narration'
          : '语音讲解',
      progress: totalSegs > 1 ? `${segIdx}/${totalSegs}` : '',
      spokenPrefix: spokenEnd > 0 ? full.slice(0, spokenEnd) : '',
      remainingText: spokenEnd > 0 ? full.slice(spokenEnd) : full,
      text: full,
    };
  }
  const simSub = isEn.value ? simStore.runtime.subtitleEn : simStore.runtime.subtitleZh;
  if (simSub) {
    return {
      source: isEn.value ? 'Simulation (Simulated)' : '模拟运行（仿真数据）',
      progress: '',
      spokenPrefix: '',
      remainingText: simSub,
      text: simSub,
    };
  }
  return null;
});

const relationTypes = Object.entries(CONNECTION_RELATION_META) as [
  ConnectionRelationType,
  { labelZh: string; labelEn: string; color: string },
][];

const platformPresets = computed(() =>
  appStore.learningData.savedCameraPresets.filter((p) => p.platform === appStore.activePlatform)
);

onMounted(() => {
  if (!canvasHost.value) return;
  const engine = new CloudSceneEngine(canvasHost.value, {
    onSelectNodes: (nodeIds, primaryNode) => {
      appStore.selectedNodeIds = nodeIds;
      appStore.selectedNode = primaryNode;
      if (primaryNode) {
        appStore.selectedServiceId = primaryNode.serviceId;
        appStore.selectedConnection = null;
        appStore.selectedNodeOpacity = 1.0;
      }
    },
    onSelectConnection: (conn) => {
      appStore.selectedConnection = conn;
      if (conn) {
        appStore.rightPanelOpen = true;
      }
    },
    onNodeMoved: (nodeId, pos) => {
      appStore.saveCustomNodePosition(appStore.activePlatform, nodeId, pos);
    },
    onDrillDownChange: (drillNode) => {
      appStore.drillDownNode = drillNode;
    },
  });

  engine.setTheme(appStore.theme);
  engine.setQuality(appStore.quality);
  engine.setLanguage(appStore.language);

  const bp = getPlatformBlueprint(appStore.activePlatform);
  engine.loadBlueprint(bp, appStore.learningData.customLayouts[appStore.activePlatform]);
  sceneEngine.value = engine;
  emit('engine-ready', engine);
});

onUnmounted(() => {
  sceneEngine.value?.dispose();
  sceneEngine.value = null;
});

// React to platform switches
watch(
  () => appStore.activePlatform,
  (platform) => {
    if (!sceneEngine.value) return;
    const bp = getPlatformBlueprint(platform);
    sceneEngine.value.loadBlueprint(bp, appStore.learningData.customLayouts[platform]);
  }
);

watch(() => appStore.language, (lang) => sceneEngine.value?.setLanguage(lang));
watch(() => appStore.theme, (theme) => sceneEngine.value?.setTheme(theme));
watch(() => appStore.quality, (q) => sceneEngine.value?.setQuality(q));
watch(() => appStore.explodedView, (v) => sceneEngine.value?.setExplodedView(v, appStore.layerSpacing));
watch(() => appStore.layerSpacing, (v) => sceneEngine.value?.setLayerSpacing(v));
watch(() => appStore.globalOpacity, (v) => sceneEngine.value?.setGlobalOpacity(v));
watch(() => appStore.dimUnselected, (v) => sceneEngine.value?.setDimUnselected(v));
watch(() => appStore.labelsVisible, (v) => sceneEngine.value?.setLabelsVisible(v));
watch(() => appStore.connectionsVisible, (v) => sceneEngine.value?.setConnectionsVisible(v));
watch(() => appStore.connectionFilter, (v) => sceneEngine.value?.setConnectionFilter(v));
watch(() => appStore.selectedLayers, (v) => sceneEngine.value?.setLayerFilter(v), { deep: true });
watch(() => appStore.activeCrossCutting, (v) => sceneEngine.value?.setCrossCuttingFilter(v));
watch(() => appStore.activeOsiLayer, (v) => sceneEngine.value?.setOsiLayerFilter(v));
watch(() => appStore.activePlane, (v) => sceneEngine.value?.setPlaneFilter(v));
watch(() => appStore.transformEditMode, (v) => sceneEngine.value?.setTransformEditMode(v));
watch(() => appStore.autoTourActive, (v) => sceneEngine.value?.setAutoTour(v));

watch(
  () => appStore.selectedNodeOpacity,
  (val) => {
    if (appStore.selectedNode) {
      sceneEngine.value?.setNodeOpacity(appStore.selectedNode.id, val);
    }
  }
);

// Sync active speech narration indicator onto the 3D component label
watch(
  () => ({
    playing: appStore.speechState.playing,
    paused: appStore.speechState.paused,
    idx: appStore.speechState.currentIndex,
    item:
      appStore.speechState.playing && appStore.speechState.currentIndex >= 0
        ? appStore.speechState.queue[appStore.speechState.currentIndex]
        : null,
  }),
  ({ playing, paused, item }) => {
    if (!playing || !item) {
      sceneEngine.value?.setSpeakingNode(null, null, false);
      return;
    }
    sceneEngine.value?.setSpeakingNode(item.nodeId ?? null, item.serviceId ?? null, paused);
  },
  { immediate: true }
);

// Sync simulation runtime states to 3D beacons & dynamic connection lines
watch(
  () => simStore.runtime,
  (rt) => {
    sceneEngine.value?.updateRuntimeStates(
      rt.nodeStatuses,
      rt.connectionStatuses,
      rt.activeNodeId,
      simStore.autoFollowCamera && rt.playState === 'running'
    );
  },
  { deep: true }
);

function setView(preset: CameraViewPreset): void {
  appStore.autoTourActive = false;
  sceneEngine.value?.setViewPreset(preset);
}

function saveCurrentCamera(): void {
  if (!sceneEngine.value) return;
  const st = sceneEngine.value.getCameraState();
  appStore.addCameraPreset({
    id: `cam-${Date.now()}`,
    name: `${appStore.activePlatform.toUpperCase()} View ${platformPresets.value.length + 1}`,
    platform: appStore.activePlatform,
    position: st.position,
    target: st.target,
    createdAt: new Date().toISOString(),
  });
}

function resetScene(): void {
  appStore.explodedView = false;
  appStore.globalOpacity = 1.0;
  appStore.dimUnselected = false;
  appStore.selectedLayers = [];
  appStore.activeCrossCutting = null;
  appStore.activeOsiLayer = null;
  appStore.activePlane = null;
  appStore.transformEditMode = false;
  appStore.autoTourActive = false;
  appStore.clearCustomLayout(appStore.activePlatform);
  sceneEngine.value?.resetAll();
}

function drillSelected(): void {
  if (appStore.selectedNode) {
    sceneEngine.value?.enterDrillDown(appStore.selectedNode.id);
  }
}

function exitDrill(): void {
  sceneEngine.value?.exitDrillDown();
}

function focusService(serviceId: string): SceneNodeSpec | null {
  return sceneEngine.value?.focusNodeByServiceId(serviceId) ?? null;
}

defineExpose({ focusService, sceneEngine });
</script>

<template>
  <section class="cu-viewport-wrap" data-testid="viewport-3d">
    <div ref="canvasHost" class="cu-canvas-host" data-testid="three-canvas-container" />

    <!-- Top Floating 3D Controls (Non-Overlapping Flex Wrap) -->
    <div class="cu-vp-top-bar">
      <!-- Top-Left Floating 3D Controls -->
      <div class="cu-vp-toolbar cu-vp-top-left">
      <button class="cu-btn cu-btn-sm" data-testid="toggle-left-panel" @click="appStore.leftPanelOpen = !appStore.leftPanelOpen">
        {{ appStore.leftPanelOpen ? '◧' : '☰' }}
      </button>
      <button class="cu-btn cu-btn-sm" data-testid="view-iso-btn" @click="setView('isometric')">{{ isEn ? 'Iso' : '等距' }}</button>
      <button class="cu-btn cu-btn-sm" data-testid="view-top-btn" @click="setView('top')">{{ isEn ? 'Top' : '俯视' }}</button>
      <button class="cu-btn cu-btn-sm" data-testid="view-front-btn" @click="setView('front')">{{ isEn ? 'Front' : '正视' }}</button>
      <button class="cu-btn cu-btn-sm" data-testid="view-side-btn" @click="setView('side')">{{ isEn ? 'Side' : '侧视' }}</button>
      <button
        class="cu-btn cu-btn-sm"
        :class="{ active: appStore.autoTourActive }"
        data-testid="auto-tour-btn"
        @click="appStore.autoTourActive = !appStore.autoTourActive"
      >
        {{ isEn ? 'Tour' : '巡游' }}
      </button>
      <button
        class="cu-btn cu-btn-sm"
        :class="{ active: appStore.explodedView }"
        data-testid="exploded-view-btn"
        @click="appStore.explodedView = !appStore.explodedView"
      >
        {{ isEn ? 'Explode' : '分层爆炸' }}
      </button>
      <button
        class="cu-btn cu-btn-sm"
        :class="{ active: appStore.transformEditMode }"
        data-testid="drag-edit-btn"
        @click="appStore.transformEditMode = !appStore.transformEditMode"
      >
        {{ isEn ? 'Drag Node' : '拖拽编辑' }}
      </button>
      <button
        class="cu-btn cu-btn-sm"
        :class="{ active: appStore.dimUnselected }"
        data-testid="dim-unselected-btn"
        @click="appStore.dimUnselected = !appStore.dimUnselected"
      >
        {{ isEn ? 'Dim Others' : '淡化非选中' }}
      </button>
      <button
        v-if="appStore.selectedNode && !appStore.drillDownNode"
        class="cu-btn cu-btn-sm cu-btn-primary"
        data-testid="drill-down-btn"
        @click="drillSelected"
      >
        {{ isEn ? 'Inspect Inside' : '双击/进入内部' }}
      </button>
    </div>

    <!-- Top-Right Floating Controls -->
    <div class="cu-vp-toolbar cu-vp-top-right">
      <button class="cu-btn cu-btn-sm" :class="{ active: appStore.labelsVisible }" @click="appStore.labelsVisible = !appStore.labelsVisible">
        {{ isEn ? 'Labels' : '标签' }}
      </button>
      <button class="cu-btn cu-btn-sm" :class="{ active: appStore.connectionsVisible }" @click="appStore.connectionsVisible = !appStore.connectionsVisible">
        {{ isEn ? 'Links' : '连线' }}
      </button>
      <select v-model="appStore.connectionFilter" class="cu-select cu-vp-select" data-testid="connection-filter-select">
        <option value="all">{{ isEn ? 'All Relations' : '全部关系' }}</option>
        <option v-for="[k, meta] in relationTypes" :key="k" :value="k">
          {{ isEn ? meta.labelEn : meta.labelZh }}
        </option>
      </select>
      <button class="cu-btn cu-btn-sm" @click="showCameraPresets = !showCameraPresets">
        {{ isEn ? 'Cameras' : '视角' }}
      </button>
      <button class="cu-btn cu-btn-sm" data-testid="hide-selected-btn" @click="sceneEngine?.hideSelectedNodes()">
        {{ isEn ? 'Hide' : '隐藏' }}
      </button>
      <button class="cu-btn cu-btn-sm" data-testid="restore-hidden-btn" @click="sceneEngine?.restoreAllNodes()">
        {{ isEn ? 'Show All' : '恢复' }}
      </button>
      <button class="cu-btn cu-btn-sm" data-testid="reset-scene-btn" @click="resetScene">
        {{ isEn ? 'Reset' : '重置' }}
      </button>
      <button
        class="cu-btn cu-btn-sm"
        :class="{ active: appStore.isFullscreen3D }"
        data-testid="fullscreen-3d-btn"
        @click="appStore.isFullscreen3D = !appStore.isFullscreen3D"
      >
        {{ appStore.isFullscreen3D ? (isEn ? 'Exit Full' : '退出全屏') : isEn ? 'Full 3D' : '全屏' }}
      </button>
      <button class="cu-btn cu-btn-sm" data-testid="toggle-right-panel" @click="appStore.rightPanelOpen = !appStore.rightPanelOpen">
        {{ appStore.rightPanelOpen ? '◨' : 'ⓘ' }}
      </button>
    </div>
    </div>

    <!-- Saved Camera Presets Popover -->
    <div v-if="showCameraPresets" class="cu-cam-popover">
      <div class="cu-cam-head">
        <span>{{ isEn ? 'Saved Camera Views' : '已保存视角' }}</span>
        <button class="cu-btn cu-btn-sm cu-btn-primary" @click="saveCurrentCamera">
          + {{ isEn ? 'Save' : '保存当前' }}
        </button>
      </div>
      <div v-if="platformPresets.length === 0" class="cu-cam-empty">
        {{ isEn ? 'No saved camera views yet.' : '暂无保存视角' }}
      </div>
      <div v-for="p in platformPresets" :key="p.id" class="cu-cam-row">
        <button class="cu-btn cu-btn-sm" style="flex: 1" @click="sceneEngine?.restoreCameraState(p.position, p.target)">
          {{ p.name }}
        </button>
        <button class="cu-btn cu-btn-sm cu-btn-danger" @click="appStore.removeCameraPreset(p.id)">×</button>
      </div>
    </div>

    <!-- Drill-Down Breadcrumb -->
    <div v-if="appStore.drillDownNode" class="cu-drill-banner" data-testid="drill-down-banner">
      <span>
        {{ isEn ? 'Internal View:' : '当前深入层级：' }}
        <strong>{{ isEn ? appStore.drillDownNode.labelEn : appStore.drillDownNode.labelZh }}</strong>
      </span>
      <button class="cu-btn cu-btn-sm cu-btn-primary" data-testid="exit-drill-btn" @click="exitDrill">
        ← {{ isEn ? 'Back to Parent Architecture' : '返回上一级结构' }}
      </button>
    </div>

    <!-- Bottom-Left Opacity & Spacing Sliders -->
    <div class="cu-vp-sliders">
      <label class="cu-slider-item">
        <span>{{ isEn ? 'Opacity' : '全局透明' }} {{ Math.round(appStore.globalOpacity * 100) }}%</span>
        <input
          v-model.number="appStore.globalOpacity"
          type="range"
          min="0.2"
          max="1"
          step="0.05"
          data-testid="global-opacity-slider"
        />
      </label>
      <label v-if="appStore.selectedNode" class="cu-slider-item">
        <span>{{ isEn ? 'Node Opacity' : '单部品透明' }} {{ Math.round(appStore.selectedNodeOpacity * 100) }}%</span>
        <input
          v-model.number="appStore.selectedNodeOpacity"
          type="range"
          min="0.15"
          max="1"
          step="0.05"
          data-testid="node-opacity-slider"
        />
      </label>
      <label v-if="appStore.explodedView" class="cu-slider-item">
        <span>{{ isEn ? 'Layer Gap' : '层间距' }} {{ appStore.layerSpacing.toFixed(1) }}</span>
        <input
          v-model.number="appStore.layerSpacing"
          type="range"
          min="0.8"
          max="3.6"
          step="0.2"
          data-testid="layer-spacing-slider"
        />
      </label>
    </div>

    <!-- Educational Simulation Disclaimer Badge -->
    <div class="cu-sim-disclaimer">
      <span class="cu-badge cu-badge-sim">
        {{ isEn ? 'Educational Simulation · Not Live Cloud' : '教学仿真环境 · 所有运行指标为模拟数据' }}
      </span>
    </div>

    <!-- Live Synced Subtitle Bar -->
    <div v-if="activeSubtitle" class="cu-subtitle-bar" data-testid="subtitle-bar">
      <span class="cu-badge cu-subtitle-badge">{{ activeSubtitle.source }}</span>
      <span v-if="activeSubtitle.progress" class="cu-subtitle-progress">{{ activeSubtitle.progress }}</span>
      <span class="cu-subtitle-text" data-testid="subtitle-text">
        <span v-if="activeSubtitle.spokenPrefix" class="cu-subtitle-spoken">{{ activeSubtitle.spokenPrefix }}</span>
        <span>{{ activeSubtitle.remainingText }}</span>
      </span>
    </div>
  </section>
</template>

<style scoped>
.cu-viewport-wrap {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--bg-app);
}

.cu-canvas-host {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.cu-vp-top-bar {
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px;
  z-index: 15;
  pointer-events: none;
}

.cu-vp-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  pointer-events: auto;
}

.cu-vp-top-left {
  justify-content: flex-start;
}

.cu-vp-top-right {
  justify-content: flex-end;
  margin-left: auto;
}

.cu-vp-select {
  padding: 3px 6px;
  font-size: 11px;
}

.cu-cam-popover {
  position: absolute;
  top: 44px;
  right: 12px;
  width: 220px;
  background: var(--bg-panel);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  padding: 8px;
  z-index: 25;
  box-shadow: var(--shadow-lg);
}

.cu-cam-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  font-weight: 600;
  margin-bottom: 6px;
}

.cu-cam-empty {
  font-size: 11px;
  color: var(--text-muted);
  padding: 6px 0;
}

.cu-cam-row {
  display: flex;
  gap: 4px;
  margin-bottom: 4px;
}

.cu-drill-banner {
  position: absolute;
  top: 48px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid var(--accent);
  border-radius: 999px;
  color: #0f172a;
  font-size: 12px;
  z-index: 22;
  box-shadow: var(--shadow-lg);
}

:global([data-theme='dark']) .cu-drill-banner {
  background: rgba(15, 23, 42, 0.9);
  color: #f8fafc;
}

.cu-vp-sliders {
  position: absolute;
  left: 10px;
  bottom: 92px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 7px 10px;
  z-index: 15;
  color: #0f172a;
  box-shadow: var(--shadow-lg);
}

:global([data-theme='dark']) .cu-vp-sliders {
  background: rgba(15, 23, 42, 0.84);
  color: #f8fafc;
}

.cu-slider-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
}

.cu-slider-item input[type='range'] {
  width: 96px;
  accent-color: var(--accent);
}

.cu-sim-disclaimer {
  position: absolute;
  right: 10px;
  bottom: 92px;
  z-index: 14;
}

.cu-subtitle-bar {
  position: absolute;
  left: 50%;
  bottom: 10px;
  transform: translateX(-50%);
  width: min(94%, 1080px);
  max-width: 96%;
  min-height: 64px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 18px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid var(--border-strong);
  color: #0f172a;
  font-size: 17px;
  line-height: 1.55;
  z-index: 18;
  box-shadow: var(--shadow-lg);
}

:global([data-theme='dark']) .cu-subtitle-bar {
  background: rgba(8, 14, 26, 0.9);
  color: #f8fafc;
}

.cu-subtitle-badge {
  white-space: nowrap;
  flex-shrink: 0;
  font-size: 13px;
  padding: 3px 10px;
}

.cu-subtitle-progress {
  font-size: 13px;
  font-weight: 700;
  color: var(--accent);
  white-space: nowrap;
  flex-shrink: 0;
}

.cu-subtitle-text {
  flex: 1;
  min-width: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: normal;
  word-break: break-word;
  font-size: 17px;
  line-height: 1.55;
  max-height: 3.1em;
}

.cu-subtitle-spoken {
  color: var(--accent-strong);
  font-weight: 600;
}
</style>
