<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAppStore } from '@/stores/useAppStore';
import { CloudflareD1SyncAdapter } from '@/utils/storage';

const emit = defineEmits<{ (e: 'close'): void }>();

const appStore = useAppStore();
const isEn = computed(() => appStore.language === 'en');
const importStatus = ref('');
const syncAdapter = new CloudflareD1SyncAdapter();

function downloadBackup(): void {
  const json = appStore.exportJson();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cloud-universe-3d-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function handleImport(ev: Event): void {
  const file = (ev.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      appStore.importJson(String(reader.result || ''));
      importStatus.value = isEn.value ? 'Backup imported cleanly.' : '学习记录 JSON 导入成功！';
    } catch (err) {
      importStatus.value = (err as Error).message;
    }
  };
  reader.readAsText(file);
}
</script>

<template>
  <div class="cu-modal-backdrop" @click.self="emit('close')">
    <div class="cu-modal" style="width: min(620px, 92vw)" data-testid="settings-modal">
      <div class="cu-modal-header">
        <span>{{ isEn ? 'Lab Settings, Graphics Quality & Data Backup' : '系统设置、画质调节与数据导入导出' }}</span>
        <button class="cu-btn cu-btn-sm" @click="emit('close')">×</button>
      </div>
      <div class="cu-modal-body cu-set-body">
        <div class="cu-set-row">
          <div>
            <strong>{{ isEn ? 'Theme Mode' : '界面主题' }}</strong>
            <div class="cu-muted">{{ isEn ? 'Dark cloud console or bright architectural studio' : '深色科技控制台或浅色架构视图' }}</div>
          </div>
          <div class="cu-btn-row">
            <button class="cu-btn cu-btn-sm" :class="{ active: appStore.theme === 'dark' }" data-testid="theme-dark-btn" @click="appStore.theme = 'dark'">
              {{ isEn ? 'Dark' : '深色' }}
            </button>
            <button class="cu-btn cu-btn-sm" :class="{ active: appStore.theme === 'light' }" data-testid="theme-light-btn" @click="appStore.theme = 'light'">
              {{ isEn ? 'Light' : '浅色' }}
            </button>
          </div>
        </div>

        <div class="cu-set-row">
          <div>
            <strong>{{ isEn ? '3D Graphics Quality (Integrated GPU Friendly)' : '3D 渲染画质模式（兼容集成显卡）' }}</strong>
            <div class="cu-muted">{{ isEn ? 'Adjusts pixel ratio, shadows, and particle density' : '调节像素比、阴影与粒子流密度' }}</div>
          </div>
          <div class="cu-btn-row">
            <button class="cu-btn cu-btn-sm" :class="{ active: appStore.quality === 'low' }" @click="appStore.quality = 'low'">{{ isEn ? 'Low' : '低画质' }}</button>
            <button class="cu-btn cu-btn-sm" :class="{ active: appStore.quality === 'medium' }" @click="appStore.quality = 'medium'">{{ isEn ? 'Medium' : '中画质' }}</button>
            <button class="cu-btn cu-btn-sm" :class="{ active: appStore.quality === 'high' }" @click="appStore.quality = 'high'">{{ isEn ? 'High' : '高画质' }}</button>
          </div>
        </div>

        <div class="cu-set-row">
          <div>
            <strong>{{ isEn ? 'IndexedDB Learning Data JSON Backup' : '学习进度与自定义布局 JSON 导入/导出' }}</strong>
            <div class="cu-muted">{{ isEn ? '100% static local storage with portable JSON backup' : '纯静态本地 IndexedDB 存储，支持一键备份迁移' }}</div>
          </div>
          <div class="cu-btn-row">
            <button class="cu-btn cu-btn-sm cu-btn-primary" data-testid="export-json-btn" @click="downloadBackup">
              {{ isEn ? 'Export JSON' : '导出 JSON' }}
            </button>
            <label class="cu-btn cu-btn-sm">
              {{ isEn ? 'Import JSON' : '导入 JSON' }}
              <input type="file" accept="application/json" style="display: none" @change="handleImport" />
            </label>
          </div>
        </div>
        <div v-if="importStatus" class="cu-import-msg">{{ importStatus }}</div>

        <div class="cu-set-row">
          <div>
            <strong>{{ isEn ? 'Future Cloud Sync Interface' : '预留云端同步接口' }}</strong>
            <div class="cu-muted">
              {{ syncAdapter.name }} —
              {{ isEn ? 'Reserved interface only; v1 runs 100% static with zero backend dependency.' : '已预留统一同步适配器接口，第一版纯静态离线可用，不依赖任何后台服务。' }}
            </div>
          </div>
          <span class="cu-badge">{{ isEn ? 'Local Mode' : '纯本地模式' }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cu-set-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.cu-set-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.cu-btn-row {
  display: flex;
  gap: 6px;
}

.cu-muted {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.cu-import-msg {
  font-size: 12px;
  color: var(--success);
}
</style>
