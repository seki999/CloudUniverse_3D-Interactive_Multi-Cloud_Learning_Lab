<script setup lang="ts">
import { computed, ref } from 'vue';
import { MULTI_CLOUD_COMPARISON_MATRIX } from '@/data/multiCloudComparison';
import { getServiceById } from '@/data/knowledgeBase';
import { useAppStore } from '@/stores/useAppStore';
import type { CloudPlatform } from '@/types/cloud';

const emit = defineEmits<{
  (e: 'focus-service', serviceId: string, platform: CloudPlatform): void;
  (e: 'close'): void;
}>();

const appStore = useAppStore();
const isEn = computed(() => appStore.language === 'en');
const filter = ref('');

const rows = computed(() => {
  const q = filter.value.trim().toLowerCase();
  if (!q) return MULTI_CLOUD_COMPARISON_MATRIX;
  return MULTI_CLOUD_COMPARISON_MATRIX.filter(
    (r) =>
      r.domainZh.toLowerCase().includes(q) ||
      r.domainEn.toLowerCase().includes(q) ||
      r.capabilityZh.toLowerCase().includes(q) ||
      r.capabilityEn.toLowerCase().includes(q) ||
      r.architectNoteZh.toLowerCase().includes(q) ||
      r.architectNoteEn.toLowerCase().includes(q)
  );
});

function labelFor(id?: string): string {
  if (!id) return '—';
  const s = getServiceById(id);
  if (!s) return id;
  return isEn.value ? s.nameEn : s.nameZh;
}

function jump(id?: string): void {
  if (!id) return;
  const s = getServiceById(id);
  if (s) {
    emit('focus-service', s.id, s.platform);
    emit('close');
  }
}
</script>

<template>
  <div class="cu-modal-backdrop" @click.self="emit('close')">
    <div class="cu-modal" data-testid="compare-modal">
      <div class="cu-modal-header">
        <span>{{ isEn ? 'Multi-Cloud Service Comparison Matrix (AWS / Azure / GCP / OCI / K8s)' : '多云同类核心服务横向对比矩阵 (AWS / Azure / GCP / OCI / K8s)' }}</span>
        <div style="display: flex; gap: 8px; align-items: center">
          <input
            v-model="filter"
            class="cu-input"
            :placeholder="isEn ? 'Filter domain or capability...' : '筛选网络、计算、数据库、专线...'"
          />
          <button class="cu-btn cu-btn-sm" @click="emit('close')">×</button>
        </div>
      </div>

      <div class="cu-modal-body">
        <table class="cu-cmp-table">
          <thead>
            <tr>
              <th>{{ isEn ? 'Capability' : '架构能力' }}</th>
              <th>AWS</th>
              <th>Azure</th>
              <th>GCP</th>
              <th>OCI</th>
              <th>Kubernetes</th>
              <th>{{ isEn ? 'Architect Takeaways' : '跨云架构对比要点' }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in rows" :key="i">
              <td>
                <div class="cu-cmp-domain">{{ isEn ? row.domainEn : row.domainZh }}</div>
                <div class="cu-cmp-cap">{{ isEn ? row.capabilityEn : row.capabilityZh }}</div>
              </td>
              <td><button v-if="row.aws" class="cu-cmp-link" @click="jump(row.aws)">{{ labelFor(row.aws) }}</button><span v-else>—</span></td>
              <td><button v-if="row.azure" class="cu-cmp-link" @click="jump(row.azure)">{{ labelFor(row.azure) }}</button><span v-else>—</span></td>
              <td><button v-if="row.gcp" class="cu-cmp-link" @click="jump(row.gcp)">{{ labelFor(row.gcp) }}</button><span v-else>—</span></td>
              <td><button v-if="row.oci" class="cu-cmp-link" @click="jump(row.oci)">{{ labelFor(row.oci) }}</button><span v-else>—</span></td>
              <td><button v-if="row.kubernetes" class="cu-cmp-link" @click="jump(row.kubernetes)">{{ labelFor(row.kubernetes) }}</button><span v-else>—</span></td>
              <td class="cu-cmp-note">{{ isEn ? row.architectNoteEn : row.architectNoteZh }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cu-cmp-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.cu-cmp-table th,
.cu-cmp-table td {
  padding: 7px 8px;
  border-bottom: 1px solid var(--border-subtle);
  text-align: left;
  vertical-align: top;
}

.cu-cmp-table th {
  position: sticky;
  top: 0;
  background: var(--bg-panel-elev);
  z-index: 2;
}

.cu-cmp-domain {
  font-weight: 700;
  color: var(--accent);
}

.cu-cmp-cap {
  color: var(--text-secondary);
  font-size: 11px;
}

.cu-cmp-link {
  border: none;
  background: transparent;
  padding: 0;
  color: var(--text-primary);
  text-align: left;
  text-decoration: underline dotted var(--accent);
}

.cu-cmp-link:hover {
  color: var(--accent);
}

.cu-cmp-note {
  color: var(--text-secondary);
  max-width: 240px;
}
</style>
