<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { PLATFORMS } from '@/data/taxonomy';
import { searchServices, getAllServices } from '@/data/knowledgeBase';
import { ALL_SCENARIOS } from '@/scenarios';
import { useAppStore } from '@/stores/useAppStore';
import type { CloudPlatform, LearningMode } from '@/types/cloud';

const emit = defineEmits<{
  (e: 'focus-service', serviceId: string, platform: CloudPlatform): void;
  (e: 'select-scenario', scenarioId: string, platform: CloudPlatform): void;
}>();

const appStore = useAppStore();
const router = useRouter();
const searchOpen = ref(false);

const isEn = computed(() => appStore.language === 'en');
const logoUrl = `${import.meta.env.BASE_URL}icons/cloud-universe.svg`;

const modes: { id: LearningMode; labelZh: string; labelEn: string }[] = [
  { id: 'explore', labelZh: '3D 探索', labelEn: '3D Explore' },
  { id: 'simulation', labelZh: '运行模拟', labelEn: 'Simulation' },
  { id: 'fault', labelZh: '故障排查', labelEn: 'Fault Lab' },
  { id: 'compare', labelZh: '多云对比', labelEn: 'Compare' },
  { id: 'course', labelZh: '学习课程', labelEn: 'Courses' },
];

const searchResults = computed(() => {
  const q = appStore.globalSearchQuery.trim().toLowerCase();
  if (!q) return { services: [], scenarios: [] };
  const services = searchServices(q).slice(0, 8);
  const scenarios = ALL_SCENARIOS.filter(
    (s) =>
      s.titleZh.toLowerCase().includes(q) ||
      s.titleEn.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q)
  ).slice(0, 5);
  return { services, scenarios };
});

const progressPct = computed(() => {
  const total = getAllServices().length || 1;
  return Math.round((appStore.learningData.learnedServices.length / total) * 100);
});

function switchPlatform(platform: CloudPlatform): void {
  appStore.setPlatform(platform);
  void router.push(`/lab/${platform}`);
}

function toggleLanguage(): void {
  appStore.language = appStore.language === 'zh' ? 'en' : 'zh';
}

function pickService(serviceId: string, platform: CloudPlatform): void {
  searchOpen.value = false;
  appStore.globalSearchQuery = '';
  emit('focus-service', serviceId, platform);
}

function closeSearchDelayed(): void {
  window.setTimeout(() => {
    searchOpen.value = false;
  }, 200);
}

function pickScenario(scenarioId: string, platform: CloudPlatform): void {
  searchOpen.value = false;
  appStore.globalSearchQuery = '';
  emit('select-scenario', scenarioId, platform);
}
</script>

<template>
  <header class="cu-topbar" data-testid="top-navbar">
    <div class="cu-brand">
      <img :src="logoUrl" alt="CloudUniverse 3D" class="cu-logo" />
      <div class="cu-brand-text">
        <span class="cu-brand-title">CloudUniverse 3D</span>
        <span class="cu-brand-sub">{{ isEn ? 'Multi-Cloud Learning Lab' : '云计算宇宙 · 3D多云实战平台' }}</span>
      </div>
    </div>

    <nav class="cu-platform-tabs" aria-label="Cloud Platforms">
      <button
        v-for="p in PLATFORMS"
        :key="p.id"
        class="cu-platform-pill"
        :class="{ active: appStore.activePlatform === p.id }"
        :style="appStore.activePlatform === p.id ? { borderColor: p.accentColor, background: p.badgeBg } : {}"
        :data-testid="`platform-btn-${p.id}`"
        @click="switchPlatform(p.id)"
      >
        <span class="cu-dot" :style="{ background: p.accentColor }" />
        {{ p.shortName }}
      </button>
    </nav>

    <div class="cu-mode-group" aria-label="Learning Modes">
      <button
        v-for="m in modes"
        :key="m.id"
        class="cu-btn cu-btn-sm"
        :class="{ active: appStore.learningMode === m.id }"
        :data-testid="`mode-btn-${m.id}`"
        @click="appStore.learningMode = m.id"
      >
        {{ isEn ? m.labelEn : m.labelZh }}
      </button>
    </div>

    <div class="cu-search-wrap">
      <input
        v-model="appStore.globalSearchQuery"
        class="cu-input cu-search-input"
        data-testid="global-search-input"
        :placeholder="isEn ? 'Search 173 services & 30 scenarios...' : '全局搜索 173 服务 / 30 场景...'"
        @focus="searchOpen = true"
        @blur="closeSearchDelayed"
      />
      <div
        v-if="searchOpen && (searchResults.services.length > 0 || searchResults.scenarios.length > 0)"
        class="cu-search-dropdown"
        data-testid="global-search-results"
      >
        <div v-if="searchResults.services.length > 0" class="cu-search-sec">
          <div class="cu-search-sec-title">{{ isEn ? 'Cloud Services (Focus in 3D)' : '云服务（点击自动定位 3D 镜头）' }}</div>
          <button
            v-for="s in searchResults.services"
            :key="s.id"
            class="cu-search-item"
            @mousedown.prevent="pickService(s.id, s.platform)"
          >
            <span class="cu-badge">{{ s.platform.toUpperCase() }}</span>
            <span>{{ isEn ? s.nameEn : s.nameZh }}</span>
          </button>
        </div>
        <div v-if="searchResults.scenarios.length > 0" class="cu-search-sec">
          <div class="cu-search-sec-title">{{ isEn ? 'Simulation Scenarios' : '实战模拟场景' }}</div>
          <button
            v-for="sc in searchResults.scenarios"
            :key="sc.id"
            class="cu-search-item"
            @mousedown.prevent="pickScenario(sc.id, sc.platform)"
          >
            <span class="cu-badge cu-badge-sim">#{{ sc.number }}</span>
            <span>{{ isEn ? sc.titleEn : sc.titleZh }}</span>
          </button>
        </div>
      </div>
    </div>

    <div class="cu-top-actions">
      <button class="cu-btn cu-btn-sm" data-testid="lang-toggle-btn" @click="toggleLanguage">
        {{ appStore.language === 'zh' ? '中 / EN' : 'EN / 中' }}
      </button>
      <button class="cu-btn cu-btn-sm" data-testid="progress-modal-btn" @click="appStore.showProgressModal = true">
        {{ isEn ? `Progress ${progressPct}%` : `进度 ${progressPct}%` }}
      </button>
      <button class="cu-btn cu-btn-sm" data-testid="settings-modal-btn" @click="appStore.showSettingsModal = true">
        {{ isEn ? 'Settings' : '设置' }}
      </button>
    </div>
  </header>
</template>

<style scoped>
.cu-topbar {
  height: 50px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
  z-index: 30;
  flex-shrink: 0;
}

.cu-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-right: 4px;
}

.cu-logo {
  width: 28px;
  height: 28px;
  border-radius: 6px;
}

.cu-brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.cu-brand-title {
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.2px;
}

.cu-brand-sub {
  font-size: 10px;
  color: var(--text-secondary);
}

.cu-platform-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
}

.cu-platform-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 6px;
  border: 1px solid var(--border-subtle);
  background: transparent;
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 600;
}

.cu-platform-pill:hover,
.cu-platform-pill.active {
  color: var(--text-primary);
}

.cu-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.cu-mode-group {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 4px;
  padding-left: 8px;
  border-left: 1px solid var(--border-subtle);
}

.cu-search-wrap {
  position: relative;
  flex: 1;
  max-width: 260px;
  min-width: 140px;
  margin-left: auto;
}

.cu-search-input {
  width: 100%;
  font-size: 12px;
}

.cu-search-dropdown {
  position: absolute;
  top: 34px;
  right: 0;
  width: 340px;
  max-height: 360px;
  overflow-y: auto;
  background: var(--bg-panel);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  box-shadow: var(--shadow-lg);
  z-index: 60;
  padding: 6px;
}

.cu-search-sec-title {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--text-muted);
  padding: 4px 6px;
  text-transform: uppercase;
}

.cu-search-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: none;
  background: transparent;
  border-radius: 5px;
  text-align: left;
  font-size: 12px;
}

.cu-search-item:hover {
  background: var(--bg-hover);
}

.cu-top-actions {
  display: flex;
  align-items: center;
  gap: 5px;
}
</style>
