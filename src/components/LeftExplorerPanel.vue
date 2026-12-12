<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import {
  ARCHITECTURE_PLANES,
  CLOUD_LAYERS,
  CROSS_CUTTING_CAPABILITIES,
  OSI_LAYERS,
  TCP_IP_LAYERS,
} from '@/data/taxonomy';
import { getServicesByPlatform } from '@/data/knowledgeBase';
import { COURSE_CHAPTERS } from '@/data/courses';
import { ALL_SCENARIOS, getScenariosForPlatform } from '@/scenarios';
import { useAppStore } from '@/stores/useAppStore';
import { useSimulationStore } from '@/stores/useSimulationStore';
import type {
  ArchitecturePlane,
  CloudLayerId,
  CloudPlatform,
  CrossCuttingCapability,
  OsiLayer,
} from '@/types/cloud';

const emit = defineEmits<{
  (e: 'focus-service', serviceId: string, platform: CloudPlatform): void;
  (e: 'select-scenario', scenarioId: string, platform: CloudPlatform): void;
  (e: 'speak-layer', layerId: CloudLayerId): void;
}>();

const appStore = useAppStore();
const simStore = useSimulationStore();
const isEn = computed(() => appStore.language === 'en');

type LeftTab = 'services' | 'layers' | 'scenarios' | 'courses';
const activeTab = ref<LeftTab>('services');
const localFilter = ref('');
const showAllScenarios = ref(true);
const servicesScrollRef = ref<HTMLElement | null>(null);

const speakingItem = computed(() => {
  const st = appStore.speechState;
  if (!st.playing || st.currentIndex < 0) return null;
  return st.queue[st.currentIndex] ?? null;
});

const speakingServiceId = computed(() => speakingItem.value?.serviceId ?? null);

watch(speakingServiceId, async (svcId) => {
  if (!svcId || activeTab.value !== 'services') return;
  await nextTick();
  const el = servicesScrollRef.value?.querySelector(`[data-testid="service-item-${svcId}"]`);
  if (el && typeof (el as HTMLElement).scrollIntoView === 'function') {
    (el as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});

const platformServices = computed(() => {
  const list = getServicesByPlatform(appStore.activePlatform);
  const q = localFilter.value.trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (s) =>
      s.nameEn.toLowerCase().includes(q) ||
      s.nameZh.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q)
  );
});

const groupedServices = computed(() => {
  const map = new Map<string, typeof platformServices.value>();
  for (const s of platformServices.value) {
    const arr = map.get(s.category) || [];
    arr.push(s);
    map.set(s.category, arr);
  }
  return Array.from(map.entries());
});

const scenarioList = computed(() =>
  showAllScenarios.value ? ALL_SCENARIOS : getScenariosForPlatform(appStore.activePlatform)
);

const platformCourses = computed(() =>
  COURSE_CHAPTERS.filter((c) => c.platform === appStore.activePlatform || appStore.learningMode === 'course')
);

function toggleCloudLayer(layerId: CloudLayerId): void {
  const current = [...appStore.selectedLayers];
  const idx = current.indexOf(layerId);
  if (idx >= 0) current.splice(idx, 1);
  else current.push(layerId);
  appStore.selectedLayers = current;
}

function selectSingleLayer(layerId: CloudLayerId): void {
  appStore.selectedLayers =
    appStore.selectedLayers.length === 1 && appStore.selectedLayers[0] === layerId ? [] : [layerId];
}

function toggleCrossCutting(cap: CrossCuttingCapability): void {
  appStore.activeCrossCutting = appStore.activeCrossCutting === cap ? null : cap;
}

function toggleOsi(osi: OsiLayer): void {
  appStore.activeOsiLayer = appStore.activeOsiLayer === osi ? null : osi;
}

function togglePlane(plane: ArchitecturePlane): void {
  appStore.activePlane = appStore.activePlane === plane ? null : plane;
}

function clearAllFilters(): void {
  appStore.selectedLayers = [];
  appStore.activeCrossCutting = null;
  appStore.activeOsiLayer = null;
  appStore.activePlane = null;
}
</script>

<template>
  <aside
    v-if="appStore.leftPanelOpen && !appStore.isFullscreen3D"
    class="cu-left-panel"
    :style="{ width: `${appStore.leftPanelWidth}px` }"
    data-testid="left-panel"
  >
    <div class="cu-left-tabs">
      <button class="cu-tab" :class="{ active: activeTab === 'services' }" data-testid="left-tab-services" @click="activeTab = 'services'">
        {{ isEn ? 'Services' : '服务树' }}
      </button>
      <button class="cu-tab" :class="{ active: activeTab === 'layers' }" data-testid="left-tab-layers" @click="activeTab = 'layers'">
        {{ isEn ? 'Layers/OSI' : '分层/OSI' }}
      </button>
      <button class="cu-tab" :class="{ active: activeTab === 'scenarios' }" data-testid="left-tab-scenarios" @click="activeTab = 'scenarios'">
        {{ isEn ? '30 Labs' : '30场景' }}
      </button>
      <button class="cu-tab" :class="{ active: activeTab === 'courses' }" data-testid="left-tab-courses" @click="activeTab = 'courses'">
        {{ isEn ? 'Courses' : '课程' }}
      </button>
    </div>

    <!-- Tab 1: Cloud Service Category Tree -->
    <div v-if="activeTab === 'services'" ref="servicesScrollRef" class="cu-left-scroll">
      <div class="cu-left-search-box">
        <input
          v-model="localFilter"
          class="cu-input"
          style="width: 100%"
          :placeholder="isEn ? 'Filter services in this cloud...' : '筛选当前平台服务...'"
        />
      </div>
      <div
        v-if="speakingItem"
        class="cu-now-speaking-bar"
        data-testid="left-now-speaking"
        @click="speakingServiceId && emit('focus-service', speakingServiceId, appStore.activePlatform)"
      >
        <span class="cu-speak-dot" :class="{ paused: appStore.speechState.paused }" />
        <span class="cu-now-speaking-label">
          {{
            appStore.speechState.paused
              ? isEn
                ? 'Paused:'
                : '朗读暂停：'
              : isEn
                ? 'Speaking:'
                : '正在朗读：'
          }}
        </span>
        <span class="cu-now-speaking-title">
          {{ isEn ? speakingItem.titleEn : speakingItem.titleZh }}
        </span>
        <span v-if="appStore.speechState.queue.length > 1" class="cu-now-speaking-count">
          {{ appStore.speechState.currentIndex + 1 }}/{{ appStore.speechState.queue.length }}
        </span>
      </div>
      <div v-for="[category, items] in groupedServices" :key="category" class="cu-cat-group">
        <div class="cu-cat-header">
          <span>{{ category }}</span>
          <span class="cu-muted">{{ items.length }}</span>
        </div>
        <button
          v-for="svc in items"
          :key="svc.id"
          class="cu-svc-item"
          :class="{
            active: appStore.selectedServiceId === svc.id,
            speaking: speakingServiceId === svc.id,
          }"
          :data-testid="`service-item-${svc.id}`"
          :data-speaking="speakingServiceId === svc.id ? 'true' : undefined"
          @click="emit('focus-service', svc.id, svc.platform)"
        >
          <span class="cu-svc-name">
            <span v-if="speakingServiceId === svc.id" class="cu-svc-speak-icon" aria-hidden="true">
              {{ appStore.speechState.paused ? '⏸' : '🔊' }}
            </span>
            {{ isEn ? svc.nameEn : svc.nameZh }}
          </span>
          <span class="cu-svc-meta">
            <span
              v-if="speakingServiceId === svc.id"
              class="cu-speaking-pill"
              data-testid="service-speaking-badge"
            >
              {{ appStore.speechState.paused ? (isEn ? 'Paused' : '已暂停') : isEn ? 'Speaking' : '朗读中' }}
            </span>
            <span v-if="appStore.learningData.learnedServices.includes(svc.id)" class="cu-check" title="Learned">✓</span>
            <span v-if="appStore.learningData.bookmarkedServices.includes(svc.id)" class="cu-star" title="Bookmarked">★</span>
            <span class="cu-layer-chip">L{{ svc.layer }}</span>
          </span>
        </button>
      </div>
    </div>

    <!-- Tab 2: Orthogonal Knowledge Dimensions (12 Cloud Layers / Cross-Cutting / OSI 7 / TCP-IP / Planes) -->
    <div v-else-if="activeTab === 'layers'" class="cu-left-scroll">
      <div class="cu-dim-bar">
        <select v-model="appStore.observationDimension" class="cu-select" style="flex: 1" data-testid="dimension-select">
          <option value="cloud-layers">{{ isEn ? '12 Cloud Functional Layers' : '12 层云计算功能架构体系' }}</option>
          <option value="security-domains">{{ isEn ? '8 Cross-Cutting Capabilities' : '8 大跨层能力（独立展示）' }}</option>
          <option value="osi-7">{{ isEn ? 'OSI 7-Layer Network Model' : 'OSI 七层网络模型维度' }}</option>
          <option value="tcp-ip">{{ isEn ? 'TCP/IP 4-Layer Dimension' : 'TCP/IP 四层观察维度' }}</option>
          <option value="planes">{{ isEn ? 'Mgmt / Control / Data Planes' : '管理 / 控制 / 数据平面维度' }}</option>
        </select>
        <button class="cu-btn cu-btn-sm" @click="clearAllFilters">{{ isEn ? 'All' : '全部' }}</button>
      </div>

      <p class="cu-dim-note">
        {{
          isEn
            ? 'Orthogonal dimensions are isolated intentionally — cloud layers, cross-cutting capabilities, OSI, and planes are never conflated.'
            : '注：功能分层、跨层能力、OSI七层与三平面属于正交观察维度，严格区分展示不混为一谈。'
        }}
      </p>

      <!-- 12 Functional Layers -->
      <template v-if="appStore.observationDimension === 'cloud-layers'">
        <div
          v-for="layer in CLOUD_LAYERS"
          :key="layer.id"
          class="cu-layer-row"
          :class="{ active: appStore.selectedLayers.includes(layer.id) }"
          :data-testid="`layer-filter-${layer.id}`"
        >
          <div class="cu-layer-main" @click="toggleCloudLayer(layer.id)">
            <span class="cu-layer-dot" :style="{ background: layer.color }" />
            <div>
              <div class="cu-layer-title">{{ isEn ? layer.nameEn : layer.nameZh }}</div>
              <div class="cu-layer-desc">{{ isEn ? layer.descEn : layer.descZh }}</div>
            </div>
          </div>
          <div class="cu-layer-btns">
            <button class="cu-btn cu-btn-sm" :title="isEn ? 'Solo layer' : '单层显示'" @click="selectSingleLayer(layer.id)">
              {{ isEn ? 'Solo' : '单层' }}
            </button>
            <button class="cu-btn cu-btn-sm" :title="isEn ? 'Narrate layer' : '朗读整层'" @click="emit('speak-layer', layer.id)">
              🔊
            </button>
          </div>
        </div>
      </template>

      <!-- 8 Cross-Cutting Capabilities -->
      <template v-else-if="appStore.observationDimension === 'security-domains'">
        <button
          v-for="cap in CROSS_CUTTING_CAPABILITIES"
          :key="cap.id"
          class="cu-dim-card"
          :class="{ active: appStore.activeCrossCutting === cap.id }"
          @click="toggleCrossCutting(cap.id)"
        >
          <span class="cu-layer-dot" :style="{ background: cap.color }" />
          <div>
            <div class="cu-layer-title">{{ isEn ? cap.nameEn : cap.nameZh }}</div>
            <div class="cu-layer-desc">{{ isEn ? cap.descEn : cap.descZh }}</div>
          </div>
        </button>
      </template>

      <!-- OSI 7-Layer -->
      <template v-else-if="appStore.observationDimension === 'osi-7'">
        <button
          v-for="o in OSI_LAYERS"
          :key="o.id"
          class="cu-dim-card"
          :class="{ active: appStore.activeOsiLayer === o.id }"
          @click="toggleOsi(o.id)"
        >
          <span class="cu-badge">L{{ o.id }}</span>
          <div>
            <div class="cu-layer-title">{{ isEn ? o.nameEn : o.nameZh }}</div>
            <div class="cu-layer-desc">{{ o.examples }}</div>
          </div>
        </button>
      </template>

      <!-- TCP/IP -->
      <template v-else-if="appStore.observationDimension === 'tcp-ip'">
        <button
          v-for="t in TCP_IP_LAYERS"
          :key="t.id"
          class="cu-dim-card"
          @click="toggleOsi(t.osiMap[t.osiMap.length - 1])"
        >
          <div>
            <div class="cu-layer-title">{{ isEn ? t.nameEn : t.nameZh }}</div>
            <div class="cu-layer-desc">OSI: L{{ t.osiMap.join(', L') }}</div>
          </div>
        </button>
      </template>

      <!-- Management / Control / Data Planes -->
      <template v-else>
        <button
          v-for="pl in ARCHITECTURE_PLANES"
          :key="pl.id"
          class="cu-dim-card"
          :class="{ active: appStore.activePlane === pl.id }"
          @click="togglePlane(pl.id)"
        >
          <div>
            <div class="cu-layer-title">{{ isEn ? pl.nameEn : pl.nameZh }}</div>
            <div class="cu-layer-desc">{{ isEn ? pl.descEn : pl.descZh }}</div>
          </div>
        </button>
      </template>
    </div>

    <!-- Tab 3: 30 Practical Simulation Scenarios -->
    <div v-else-if="activeTab === 'scenarios'" class="cu-left-scroll">
      <div class="cu-dim-bar">
        <button class="cu-btn cu-btn-sm" :class="{ active: showAllScenarios }" @click="showAllScenarios = true">
          {{ isEn ? 'All 30 Labs' : '全部 30 场景' }}
        </button>
        <button class="cu-btn cu-btn-sm" :class="{ active: !showAllScenarios }" @click="showAllScenarios = false">
          {{ isEn ? 'Current Cloud' : '当前平台' }}
        </button>
      </div>
      <button
        v-for="sc in scenarioList"
        :key="sc.id"
        class="cu-sc-item"
        :class="{ active: simStore.activeScenario?.id === sc.id }"
        :data-testid="`scenario-item-${sc.id}`"
        @click="emit('select-scenario', sc.id, sc.platform)"
      >
        <div class="cu-sc-top">
          <span class="cu-badge">{{ sc.platform.toUpperCase() }}</span>
          <span class="cu-sc-cat">{{ sc.category }}</span>
          <span v-if="appStore.learningData.completedScenarios.includes(sc.id)" class="cu-check">✓</span>
        </div>
        <div class="cu-sc-title">{{ isEn ? sc.titleEn : sc.titleZh }}</div>
      </button>
    </div>

    <!-- Tab 4: Structured Courses -->
    <div v-else class="cu-left-scroll">
      <div v-for="ch in platformCourses" :key="ch.id" class="cu-course-card">
        <div class="cu-course-head">
          <span class="cu-badge">{{ ch.platform.toUpperCase() }}</span>
          <span class="cu-muted">{{ ch.estimatedMinutes }} min · {{ ch.difficulty }}</span>
          <button
            class="cu-btn cu-btn-sm"
            :class="{ 'cu-btn-success': appStore.learningData.completedCourses.includes(ch.id) }"
            @click="appStore.toggleCompletedCourse(ch.id)"
          >
            {{ appStore.learningData.completedCourses.includes(ch.id) ? '✓' : isEn ? 'Done' : '完成' }}
          </button>
        </div>
        <div class="cu-course-title">{{ isEn ? ch.titleEn : ch.titleZh }}</div>
        <div class="cu-course-desc">{{ isEn ? ch.summaryEn : ch.summaryZh }}</div>
        <div class="cu-course-chips">
          <button
            v-for="scId in ch.scenarioIds"
            :key="scId"
            class="cu-btn cu-btn-sm"
            @click="emit('select-scenario', scId, ch.platform)"
          >
            ▶ {{ scId.replace('sc-', '#').slice(0, 6) }}
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.cu-left-panel {
  min-width: 200px;
  max-width: 65vw;
  background: var(--bg-panel);
  border-right: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex-shrink: 0;
}

.cu-left-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border-bottom: 1px solid var(--border-subtle);
}

.cu-tab {
  padding: 9px 4px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 600;
  border-bottom: 2px solid transparent;
}

.cu-tab.active {
  color: var(--accent);
  border-bottom-color: var(--accent);
  background: var(--bg-hover);
}

.cu-left-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.cu-left-search-box {
  margin-bottom: 8px;
}

.cu-cat-group {
  margin-bottom: 10px;
}

.cu-cat-header {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  padding: 4px 6px;
}

.cu-svc-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  text-align: left;
  font-size: 12px;
}

.cu-svc-item:hover {
  background: var(--bg-hover);
}

.cu-svc-item.active {
  background: var(--bg-hover);
  border-color: var(--border-strong);
}

.cu-svc-item.speaking {
  background: rgba(2, 132, 199, 0.14);
  border-color: var(--accent);
  box-shadow: inset 3px 0 0 var(--accent);
  font-weight: 600;
}

.cu-svc-speak-icon {
  margin-right: 4px;
}

.cu-speaking-pill {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--accent);
  color: #ffffff;
  white-space: nowrap;
  flex-shrink: 0;
}

.cu-now-speaking-bar {
  position: sticky;
  top: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  margin-bottom: 8px;
  border-radius: 7px;
  background: #e0f2fe;
  border: 1px solid var(--accent);
  font-size: 11.5px;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
}

:global([data-theme='dark']) .cu-now-speaking-bar {
  background: #0c2944;
}

.cu-speak-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
  animation: cu-pulse-dot 1.2s ease-in-out infinite;
}

.cu-speak-dot.paused {
  animation: none;
  background: var(--warning);
}

@keyframes cu-pulse-dot {
  0%, 100% {
    transform: scale(0.9);
    opacity: 0.65;
  }
  50% {
    transform: scale(1.25);
    opacity: 1;
  }
}

.cu-now-speaking-label {
  font-weight: 700;
  color: var(--accent-strong);
  white-space: nowrap;
  flex-shrink: 0;
}

.cu-now-speaking-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}

.cu-now-speaking-count {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--accent-strong);
  white-space: nowrap;
  flex-shrink: 0;
}

.cu-svc-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cu-svc-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.cu-layer-chip {
  font-size: 10px;
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--bg-panel-elev);
  color: var(--text-secondary);
}

.cu-check {
  color: var(--success);
  font-weight: 700;
}

.cu-star {
  color: var(--warning);
}

.cu-dim-bar {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}

.cu-dim-note {
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--bg-panel-elev);
  padding: 6px 8px;
  border-radius: 6px;
  margin: 0 0 8px 0;
}

.cu-layer-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px;
  border-radius: 6px;
  border: 1px solid var(--border-subtle);
  margin-bottom: 5px;
}

.cu-layer-row.active,
.cu-dim-card.active {
  border-color: var(--accent);
  background: var(--bg-hover);
}

.cu-layer-main {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  cursor: pointer;
  flex: 1;
}

.cu-layer-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  margin-top: 4px;
  flex-shrink: 0;
}

.cu-layer-title {
  font-size: 12px;
  font-weight: 600;
}

.cu-layer-desc {
  font-size: 10.5px;
  color: var(--text-secondary);
}

.cu-layer-btns {
  display: flex;
  gap: 3px;
}

.cu-dim-card {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 6px;
  border: 1px solid var(--border-subtle);
  background: transparent;
  text-align: left;
  margin-bottom: 6px;
}

.cu-sc-item {
  width: 100%;
  text-align: left;
  padding: 7px 8px;
  border-radius: 7px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-panel-elev);
  margin-bottom: 6px;
}

.cu-sc-item.active {
  border-color: var(--accent);
  background: var(--bg-hover);
}

.cu-sc-top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
}

.cu-sc-cat {
  font-size: 10.5px;
  color: var(--text-secondary);
  margin-right: auto;
}

.cu-sc-title {
  font-size: 12px;
  font-weight: 600;
}

.cu-course-card {
  padding: 9px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-panel-elev);
  margin-bottom: 8px;
}

.cu-course-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 5px;
}

.cu-course-head .cu-muted {
  font-size: 10.5px;
  color: var(--text-secondary);
  margin-right: auto;
}

.cu-course-title {
  font-weight: 700;
  font-size: 12.5px;
  margin-bottom: 4px;
}

.cu-course-desc {
  font-size: 11px;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.cu-course-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.cu-muted {
  color: var(--text-muted);
}
</style>
