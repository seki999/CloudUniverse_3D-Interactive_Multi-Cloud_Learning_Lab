<script setup lang="ts">
import { computed, ref } from 'vue';
import { ALL_SCENARIOS } from '@/scenarios';
import { useAppStore } from '@/stores/useAppStore';
import { useSimulationStore } from '@/stores/useSimulationStore';
import type { CloudPlatform } from '@/types/cloud';

const emit = defineEmits<{
  (e: 'select-scenario', scenarioId: string, platform: CloudPlatform): void;
}>();

const appStore = useAppStore();
const simStore = useSimulationStore();
const isEn = computed(() => appStore.language === 'en');

type DockTab = 'fault' | 'logs' | 'network';
const activeTab = ref<DockTab>('fault');

const speeds = [0.5, 1, 1.5, 2, 3];

function onScenarioSelect(ev: Event): void {
  const id = (ev.target as HTMLSelectElement).value;
  const sc = ALL_SCENARIOS.find((s) => s.id === id);
  if (sc) emit('select-scenario', sc.id, sc.platform);
}

function onTimelineChange(ev: Event): void {
  const idx = Number((ev.target as HTMLInputElement).value);
  simStore.jumpToStep(idx);
}
</script>

<template>
  <section
    v-if="!appStore.isFullscreen3D"
    class="cu-bottom-dock"
    :class="{ collapsed: !appStore.bottomPanelOpen }"
    data-testid="bottom-simulation-dock"
  >
    <!-- Transport & Timeline Header Bar -->
    <div class="cu-dock-bar">
      <button class="cu-btn cu-btn-sm" @click="appStore.bottomPanelOpen = !appStore.bottomPanelOpen">
        {{ appStore.bottomPanelOpen ? '▼' : '▲' }}
      </button>

      <select
        class="cu-select cu-sc-select"
        :value="simStore.activeScenario?.id"
        data-testid="scenario-select"
        @change="onScenarioSelect"
      >
        <option v-for="sc in ALL_SCENARIOS" :key="sc.id" :value="sc.id">
          {{ isEn ? sc.titleEn : sc.titleZh }} [{{ sc.platform.toUpperCase() }}]
        </option>
      </select>

      <div class="cu-transport-btns">
        <button
          v-if="simStore.runtime.playState !== 'running'"
          class="cu-btn cu-btn-sm cu-btn-primary"
          data-testid="sim-play-btn"
          @click="simStore.runtime.playState === 'paused' ? simStore.resume() : simStore.play()"
        >
          ▶ {{ simStore.runtime.playState === 'paused' ? (isEn ? 'Resume' : '继续') : isEn ? 'Run' : '模拟运行' }}
        </button>
        <button v-else class="cu-btn cu-btn-sm" data-testid="sim-pause-btn" @click="simStore.pause()">
          ⏸ {{ isEn ? 'Pause' : '暂停' }}
        </button>
        <button class="cu-btn cu-btn-sm" data-testid="sim-step-btn" @click="simStore.stepForward()">
          ⏭ {{ isEn ? 'Step' : '单步' }}
        </button>
        <button class="cu-btn cu-btn-sm" data-testid="sim-stop-btn" @click="simStore.stop()">
          ■ {{ isEn ? 'Stop' : '停止' }}
        </button>
        <button class="cu-btn cu-btn-sm" data-testid="sim-reset-btn" @click="simStore.resetInitial()">
          ↺ {{ isEn ? 'Reset' : '重置' }}
        </button>
      </div>

      <div class="cu-speed-wrap">
        <span class="cu-muted">{{ isEn ? 'Speed' : '倍速' }}</span>
        <select
          class="cu-select cu-speed-select"
          :value="simStore.runtime.speed"
          @change="simStore.setSpeed(Number(($event.target as HTMLSelectElement).value))"
        >
          <option v-for="s in speeds" :key="s" :value="s">{{ s }}x</option>
        </select>
      </div>

      <div class="cu-timeline-wrap">
        <span class="cu-muted">
          {{ Math.max(0, simStore.runtime.currentStepIndex + 1) }}/{{ simStore.runtime.totalSteps }}
        </span>
        <input
          type="range"
          min="-1"
          :max="Math.max(0, simStore.runtime.totalSteps - 1)"
          :value="simStore.runtime.currentStepIndex"
          data-testid="sim-timeline-slider"
          @input="onTimelineChange"
        />
      </div>

      <span class="cu-status-pill" :data-state="simStore.runtime.playState" data-testid="sim-play-state">
        {{ simStore.runtime.playState.toUpperCase() }}
      </span>

      <div class="cu-dock-tabs">
        <button class="cu-btn cu-btn-sm" :class="{ active: activeTab === 'fault' }" data-testid="dock-tab-fault" @click="activeTab = 'fault'; appStore.bottomPanelOpen = true">
          {{ isEn ? 'Fault & Config' : '故障注入/参数' }}
        </button>
        <button class="cu-btn cu-btn-sm" :class="{ active: activeTab === 'logs' }" data-testid="dock-tab-logs" @click="activeTab = 'logs'; appStore.bottomPanelOpen = true">
          {{ isEn ? `Logs (${simStore.runtime.logs.length})` : `日志 (${simStore.runtime.logs.length})` }}
        </button>
        <button class="cu-btn cu-btn-sm" :class="{ active: activeTab === 'network' }" data-testid="dock-tab-network" @click="activeTab = 'network'; appStore.bottomPanelOpen = true">
          {{ isEn ? `Packets (${simStore.runtime.networkRequests.length})` : `网络包 (${simStore.runtime.networkRequests.length})` }}
        </button>
      </div>
    </div>

    <!-- Collapsible Console Body -->
    <div v-if="appStore.bottomPanelOpen" class="cu-dock-body">
      <!-- Tab 1: Interactive Fault Injection & Config Params -->
      <div v-if="activeTab === 'fault' && simStore.activeScenario" class="cu-fault-grid">
        <div class="cu-fault-col">
          <div class="cu-col-title">{{ isEn ? '1. Live Simulated Parameters' : '1. 模拟环境可编辑参数' }}</div>
          <div v-for="param in simStore.activeScenario.configParams" :key="param.key" class="cu-param-ctrl">
            <label v-if="param.type === 'boolean'" class="cu-bool-row">
              <input
                type="checkbox"
                :checked="Boolean(simStore.runtime.configValues[param.key])"
                :data-testid="`param-toggle-${param.key}`"
                @change="simStore.setConfigParam(param.key, ($event.target as HTMLInputElement).checked)"
              />
              <span>{{ isEn ? param.labelEn : param.labelZh }}</span>
            </label>
            <label v-else-if="param.type === 'number'" class="cu-num-row">
              <span>{{ isEn ? param.labelEn : param.labelZh }}</span>
              <input
                type="number"
                class="cu-input"
                style="width: 72px"
                :min="param.min"
                :max="param.max"
                :value="Number(simStore.runtime.configValues[param.key])"
                :data-testid="`param-num-${param.key}`"
                @input="simStore.setConfigParam(param.key, Number(($event.target as HTMLInputElement).value))"
              />
            </label>
            <div class="cu-muted">{{ isEn ? param.descEn : param.descZh }}</div>
          </div>
        </div>

        <div class="cu-fault-col">
          <div class="cu-col-title">{{ isEn ? '2. Fault Injection Presets' : '2. 一键故障注入预设' }}</div>
          <div class="cu-preset-list">
            <button
              v-for="fp in simStore.activeScenario.faultPresets"
              :key="fp.id"
              class="cu-btn cu-btn-sm cu-btn-danger"
              :class="{ active: simStore.runtime.activeFaultId === fp.id }"
              :data-testid="`fault-preset-${fp.id}`"
              @click="simStore.injectFault(fp.id)"
            >
              ⚡ {{ isEn ? fp.titleEn : fp.titleZh }}
            </button>
            <button
              class="cu-btn cu-btn-sm cu-btn-success"
              data-testid="fault-restore-defaults-btn"
              @click="simStore.injectFault(null)"
            >
              ✓ {{ isEn ? 'Restore Healthy Defaults' : '恢复健康默认配置' }}
            </button>
          </div>
          <p class="cu-sc-principle">
            <strong>{{ isEn ? 'Principle:' : '核心原理：' }}</strong>
            {{ isEn ? simStore.activeScenario.principleEn : simStore.activeScenario.principleZh }}
          </p>
        </div>

        <div class="cu-fault-col">
          <div class="cu-col-title">{{ isEn ? '3. Dynamic Diagnosis & Remediation' : '3. 动态故障诊断与修复验证' }}</div>
          <div v-if="simStore.diagnosis" class="cu-diag-card" :class="{ err: !simStore.diagnosis.isHealthy }" data-testid="fault-diagnosis-card">
            <div>
              <strong>{{ isEn ? 'Symptom:' : '现象：' }}</strong>
              {{ isEn ? simStore.diagnosis.symptomEn : simStore.diagnosis.symptomZh }}
            </div>
            <div v-if="!simStore.diagnosis.isHealthy">
              <strong>{{ isEn ? 'Root Cause:' : '根因：' }}</strong>
              {{ isEn ? simStore.diagnosis.rootCauseEn : simStore.diagnosis.rootCauseZh }}
            </div>
            <div>
              <strong>{{ isEn ? 'Remediation:' : '修复方案：' }}</strong>
              {{ isEn ? simStore.diagnosis.remediationEn : simStore.diagnosis.remediationZh }}
            </div>
            <button
              v-if="!simStore.diagnosis.isHealthy && simStore.diagnosis.faultId && simStore.diagnosis.faultId !== 'custom-fault'"
              class="cu-btn cu-btn-sm cu-btn-success"
              style="margin-top: 6px"
              data-testid="apply-fix-rerun-btn"
              @click="simStore.applyExpectedFix(simStore.diagnosis.faultId!); simStore.play()"
            >
              🛠 {{ isEn ? 'Apply Fix & Re-Run Verification' : '一键应用修复并重新运行验证' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Tab 2: Execution Log Console -->
      <div v-else-if="activeTab === 'logs'" class="cu-console-scroll" data-testid="sim-log-console">
        <div v-if="simStore.runtime.logs.length === 0" class="cu-muted">
          {{ isEn ? 'Click Run or Step to inspect simulated execution logs.' : '点击「模拟运行」或「单步」查看模拟执行日志。' }}
        </div>
        <div v-for="entry in simStore.runtime.logs" :key="entry.id" class="cu-log-line" :data-level="entry.level">
          <span class="cu-log-ts">[{{ entry.timestamp }}]</span>
          <span class="cu-log-lvl">[{{ entry.level.toUpperCase() }}]</span>
          <span class="cu-log-node">[{{ entry.nodeId }}]</span>
          <span>{{ isEn ? entry.messageEn : entry.messageZh }}</span>
        </div>
      </div>

      <!-- Tab 3: Network Packet Request Console -->
      <div v-else class="cu-console-scroll" data-testid="sim-network-console">
        <table class="cu-net-table">
          <thead>
            <tr>
              <th>{{ isEn ? 'Time' : '时间' }}</th>
              <th>{{ isEn ? 'Protocol' : '协议' }}</th>
              <th>{{ isEn ? 'Source -> Target' : '来源 → 目标' }}</th>
              <th>{{ isEn ? 'Port' : '端口' }}</th>
              <th>{{ isEn ? 'Status' : '状态' }}</th>
              <th>{{ isEn ? 'Sim Latency' : '模拟延迟' }}</th>
              <th>{{ isEn ? 'Payload Summary' : '数据包摘要' }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="req in simStore.runtime.networkRequests" :key="req.id" :class="{ bad: !req.ok }">
              <td>{{ req.timestamp }}</td>
              <td>{{ req.protocol }}</td>
              <td>{{ req.source }} → {{ req.target }}</td>
              <td>{{ req.port }}</td>
              <td><strong>{{ req.status }}</strong></td>
              <td>{{ req.simulatedLatencyMs }} ms <span class="cu-muted">(sim)</span></td>
              <td><code>{{ req.payloadSummary }}</code></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cu-bottom-dock {
  height: 218px;
  background: var(--bg-panel);
  border-top: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  z-index: 20;
}

.cu-bottom-dock.collapsed {
  height: 40px;
}

.cu-dock-bar {
  height: 40px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.cu-sc-select {
  max-width: 260px;
  font-size: 11.5px;
}

.cu-transport-btns {
  display: flex;
  gap: 4px;
}

.cu-speed-wrap,
.cu-timeline-wrap {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
}

.cu-speed-select {
  padding: 2px 5px;
  font-size: 11px;
}

.cu-timeline-wrap input[type='range'] {
  width: 90px;
  accent-color: var(--accent);
}

.cu-status-pill {
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  background: var(--bg-panel-elev);
}

.cu-status-pill[data-state='running'] {
  background: rgba(56, 189, 248, 0.2);
  color: var(--accent);
}

.cu-status-pill[data-state='completed'] {
  background: rgba(34, 197, 94, 0.2);
  color: var(--success);
}

.cu-status-pill[data-state='failed'] {
  background: rgba(239, 68, 68, 0.22);
  color: var(--danger);
}

.cu-dock-tabs {
  margin-left: auto;
  display: flex;
  gap: 4px;
}

.cu-dock-body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 8px 12px;
}

.cu-fault-grid {
  display: grid;
  grid-template-columns: 1.1fr 1fr 1.2fr;
  gap: 12px;
  height: 100%;
  overflow-y: auto;
}

.cu-fault-col {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
}

.cu-col-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--accent);
  text-transform: uppercase;
}

.cu-param-ctrl {
  padding: 5px 7px;
  border-radius: 6px;
  background: var(--bg-panel-elev);
  border: 1px solid var(--border-subtle);
  font-size: 11.5px;
}

.cu-bool-row,
.cu-num-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.cu-preset-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.cu-sc-principle {
  margin: 4px 0 0 0;
  font-size: 11.5px;
  color: var(--text-secondary);
}

.cu-diag-card {
  padding: 8px 10px;
  border-radius: 7px;
  border: 1px solid rgba(34, 197, 94, 0.4);
  background: rgba(34, 197, 94, 0.08);
  font-size: 11.5px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cu-diag-card.err {
  border-color: rgba(239, 68, 68, 0.55);
  background: rgba(239, 68, 68, 0.1);
}

.cu-console-scroll {
  height: 100%;
  overflow-y: auto;
  font-family: 'Cascadia Code', Consolas, monospace;
  font-size: 11.5px;
}

.cu-log-line {
  display: flex;
  gap: 7px;
  padding: 3px 4px;
  border-bottom: 1px dashed var(--border-subtle);
}

.cu-log-line[data-level='error'] {
  color: #f87171;
}

.cu-log-line[data-level='success'] {
  color: #4ade80;
}

.cu-log-line[data-level='warn'] {
  color: #fbbf24;
}

.cu-log-ts,
.cu-log-node {
  color: var(--text-muted);
}

.cu-net-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.cu-net-table th,
.cu-net-table td {
  padding: 5px 7px;
  border-bottom: 1px solid var(--border-subtle);
  text-align: left;
}

.cu-net-table tr.bad {
  background: rgba(239, 68, 68, 0.12);
  color: #fca5a5;
}

.cu-muted {
  color: var(--text-muted);
  font-size: 11px;
}
</style>
