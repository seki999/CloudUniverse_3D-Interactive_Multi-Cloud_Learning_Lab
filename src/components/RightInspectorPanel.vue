<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { getServiceById } from '@/data/knowledgeBase';
import { CONNECTION_RELATION_META, CLOUD_LAYERS } from '@/data/taxonomy';
import { buildSpeechModeLabel } from '@/speech/SpeechNarrator';
import { useAppStore } from '@/stores/useAppStore';
import type { CloudPlatform } from '@/types/cloud';
import type { SpeechLanguageMode, SpeechQueueScope } from '@/types/speech';

const props = defineProps<{
  availableVoices: SpeechSynthesisVoice[];
}>();

const emit = defineEmits<{
  (e: 'focus-service', serviceId: string, platform: CloudPlatform): void;
  (e: 'start-speech', scope: SpeechQueueScope): void;
  (e: 'speech-pause'): void;
  (e: 'speech-resume'): void;
  (e: 'speech-stop'): void;
  (e: 'speech-skip'): void;
  (e: 'speech-config-change'): void;
}>();

const appStore = useAppStore();
const isEn = computed(() => appStore.language === 'en');

type RightTab = 'overview' | 'code' | 'security' | 'speech';
const activeTab = ref<RightTab>('overview');
const noteDraft = ref('');
const copiedFlag = ref('');

const service = computed(() =>
  appStore.selectedServiceId ? getServiceById(appStore.selectedServiceId) ?? null : null
);

watch(
  () => service.value?.id,
  (id) => {
    noteDraft.value = id ? appStore.learningData.notes[id] || '' : '';
  },
  { immediate: true }
);

const isLearned = computed(() =>
  service.value ? appStore.learningData.learnedServices.includes(service.value.id) : false
);

const isBookmarked = computed(() =>
  service.value ? appStore.learningData.bookmarkedServices.includes(service.value.id) : false
);

const layerLabel = computed(() => {
  if (!service.value) return '';
  const meta = CLOUD_LAYERS.find((l) => l.id === service.value!.layer);
  return meta ? (isEn.value ? meta.nameEn : meta.nameZh) : `Layer ${service.value.layer}`;
});

const speechModes: SpeechLanguageMode[] = ['zh', 'en', 'zh-en', 'ja'];

function saveCurrentNote(): void {
  if (!service.value) return;
  appStore.saveNote(service.value.id, noteDraft.value);
}

async function copyCode(key: string, text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    copiedFlag.value = key;
    setTimeout(() => (copiedFlag.value = ''), 1600);
  } catch {
    copiedFlag.value = '';
  }
}

function updateSpeechMode(mode: SpeechLanguageMode): void {
  appStore.speechState.languageMode = mode;
  appStore.updateSpeechSettings({ speechLanguageMode: mode });
  emit('speech-config-change');
}

function onSpeechSliderChange(): void {
  appStore.updateSpeechSettings({
    speechRate: appStore.speechState.rate,
    speechVolume: appStore.speechState.volume,
    speechVoiceURI: appStore.speechState.voiceURI,
    autoFocusOnSpeech: appStore.speechState.autoFocusCamera,
  });
  emit('speech-config-change');
}

function jumpToEquivalent(eqId?: string): void {
  if (!eqId) return;
  const target = getServiceById(eqId);
  if (target) emit('focus-service', target.id, target.platform);
}
</script>

<template>
  <aside
    v-if="appStore.rightPanelOpen && !appStore.isFullscreen3D"
    class="cu-right-panel"
    :style="{ width: `${appStore.rightPanelWidth}px` }"
    data-testid="right-panel"
  >
    <!-- Connection Line Inspector (when user clicks a 3D dynamic link) -->
    <template v-if="appStore.selectedConnection">
      <div class="cu-rp-header">
        <div>
          <div class="cu-rp-kicker">{{ isEn ? 'DYNAMIC CONNECTION INSPECTOR' : '动态连接线详情' }}</div>
          <h3 class="cu-rp-title">
            {{ CONNECTION_RELATION_META[appStore.selectedConnection.relationType][isEn ? 'labelEn' : 'labelZh'] }}
          </h3>
        </div>
        <button class="cu-btn cu-btn-sm" @click="appStore.selectedConnection = null">
          {{ isEn ? 'Close' : '返回资源' }}
        </button>
      </div>

      <div class="cu-rp-scroll" data-testid="connection-inspector">
        <div class="cu-kv-grid">
          <div class="cu-kv">
            <span class="cu-k">{{ isEn ? 'Source' : '来源资源' }}</span>
            <span class="cu-v">{{ appStore.selectedConnection.sourceId }}</span>
          </div>
          <div class="cu-kv">
            <span class="cu-k">{{ isEn ? 'Target' : '目标资源' }}</span>
            <span class="cu-v">{{ appStore.selectedConnection.targetId }}</span>
          </div>
          <div class="cu-kv">
            <span class="cu-k">{{ isEn ? 'Direction' : '通信方向' }}</span>
            <span class="cu-v">{{ appStore.selectedConnection.direction }}</span>
          </div>
          <div class="cu-kv">
            <span class="cu-k">{{ isEn ? 'Protocol / Port' : '协议 / 端口' }}</span>
            <span class="cu-v">{{ appStore.selectedConnection.protocol }} · {{ appStore.selectedConnection.port }}</span>
          </div>
          <div v-if="appStore.selectedConnection.sourceIp" class="cu-kv">
            <span class="cu-k">{{ isEn ? 'Source -> Target IP' : '源/目标 IP' }}</span>
            <span class="cu-v">{{ appStore.selectedConnection.sourceIp }} → {{ appStore.selectedConnection.targetIp || '-' }}</span>
          </div>
          <div v-if="appStore.selectedConnection.cidr" class="cu-kv">
            <span class="cu-k">CIDR</span>
            <span class="cu-v">{{ appStore.selectedConnection.cidr }}</span>
          </div>
          <div v-if="appStore.selectedConnection.routeInfo" class="cu-kv">
            <span class="cu-k">{{ isEn ? 'Route Info' : '路由信息' }}</span>
            <span class="cu-v">{{ appStore.selectedConnection.routeInfo }}</span>
          </div>
          <div v-if="appStore.selectedConnection.securityRule" class="cu-kv">
            <span class="cu-k">{{ isEn ? 'Security Rule' : '安全规则' }}</span>
            <span class="cu-v">{{ appStore.selectedConnection.securityRule }}</span>
          </div>
          <div v-if="appStore.selectedConnection.iamPermission" class="cu-kv">
            <span class="cu-k">{{ isEn ? 'IAM Permission' : '关联权限' }}</span>
            <span class="cu-v">{{ appStore.selectedConnection.iamPermission }}</span>
          </div>
          <div class="cu-kv">
            <span class="cu-k">{{ isEn ? 'Simulated Latency' : '模拟延迟' }}</span>
            <span class="cu-v">
              {{ appStore.selectedConnection.simulatedLatencyMs }} ms
              <span class="cu-badge cu-badge-sim">{{ isEn ? 'Simulated' : '模拟数据' }}</span>
            </span>
          </div>
          <div class="cu-kv">
            <span class="cu-k">{{ isEn ? 'Status' : '当前状态' }}</span>
            <span class="cu-v">{{ appStore.selectedConnection.status.toUpperCase() }}</span>
          </div>
        </div>

        <div class="cu-sec-block">
          <div class="cu-sec-title">{{ isEn ? 'Sample Packet Payload' : '数据包内容示例' }}</div>
          <pre class="cu-code-block">{{ appStore.selectedConnection.packetSample }}</pre>
        </div>
      </div>
    </template>

    <!-- Cloud Service / 3D Resource Inspector -->
    <template v-else-if="service">
      <div class="cu-rp-header">
        <div style="min-width: 0">
          <div class="cu-rp-kicker">
            <span class="cu-badge">{{ service.platform.toUpperCase() }}</span>
            <span>{{ service.serviceModel }}</span>
            <span>·</span>
            <span>{{ service.category }}</span>
          </div>
          <h3 class="cu-rp-title" data-testid="inspector-service-title">
            {{ isEn ? service.nameEn : service.nameZh }}
          </h3>
          <div class="cu-rp-sub">{{ isEn ? service.nameZh : service.nameEn }} · {{ service.nameJa }}</div>
        </div>
        <div class="cu-rp-quick">
          <button
            class="cu-btn cu-btn-sm"
            :class="{ 'cu-btn-success': isLearned }"
            data-testid="mark-learned-btn"
            @click="appStore.toggleLearnedService(service.id)"
          >
            {{ isLearned ? (isEn ? '✓ Learned' : '✓ 已学习') : isEn ? 'Learn' : '标记已学' }}
          </button>
          <button
            class="cu-btn cu-btn-sm"
            :class="{ active: isBookmarked }"
            @click="appStore.toggleBookmarkService(service.id)"
          >
            {{ isBookmarked ? '★' : '☆' }}
          </button>
        </div>
      </div>

      <div class="cu-rp-tabs">
        <button class="cu-tab" :class="{ active: activeTab === 'overview' }" data-testid="right-tab-overview" @click="activeTab = 'overview'">
          {{ isEn ? 'Overview' : '原理结构' }}
        </button>
        <button class="cu-tab" :class="{ active: activeTab === 'code' }" data-testid="right-tab-code" @click="activeTab = 'code'">
          {{ isEn ? 'TF / CLI' : '代码/CLI' }}
        </button>
        <button class="cu-tab" :class="{ active: activeTab === 'security' }" data-testid="right-tab-security" @click="activeTab = 'security'">
          {{ isEn ? 'Sec/Debug' : '安全排障' }}
        </button>
        <button class="cu-tab" :class="{ active: activeTab === 'speech' }" data-testid="right-tab-speech" @click="activeTab = 'speech'">
          {{ isEn ? 'Speech' : '语音/笔记' }}
        </button>
      </div>

      <div class="cu-rp-scroll">
        <!-- Tab: Overview -->
        <template v-if="activeTab === 'overview'">
          <div class="cu-sec-block">
            <div class="cu-sec-title">{{ isEn ? 'Definition' : '服务定义' }}</div>
            <p class="cu-p">{{ isEn ? service.definition.en : service.definition.zh }}</p>
            <div class="cu-chip-row">
              <span class="cu-badge">{{ layerLabel }}</span>
              <span class="cu-badge">OSI L{{ service.osiLayers.join('/L') }}</span>
              <span class="cu-badge">{{ service.planes.join(' / ') }}</span>
            </div>
          </div>

          <div class="cu-sec-block">
            <div class="cu-sec-title">{{ isEn ? 'Working Principle' : '工作原理' }}</div>
            <p class="cu-p">{{ isEn ? service.workingPrinciple.en : service.workingPrinciple.zh }}</p>
          </div>

          <div class="cu-sec-block">
            <div class="cu-sec-title">{{ isEn ? 'Internal Structure' : '内部结构' }}</div>
            <p class="cu-p">{{ isEn ? service.internalStructure.en : service.internalStructure.zh }}</p>
          </div>

          <div class="cu-sec-block">
            <div class="cu-sec-title">{{ isEn ? 'Key Features & Use Cases' : '核心特性与典型场景' }}</div>
            <ul class="cu-ul">
              <li v-for="(f, i) in isEn ? service.keyFeatures.en : service.keyFeatures.zh" :key="`f-${i}`">{{ f }}</li>
            </ul>
            <ul class="cu-ul cu-ul-muted">
              <li v-for="(u, i) in isEn ? service.useCases.en : service.useCases.zh" :key="`u-${i}`">{{ u }}</li>
            </ul>
          </div>

          <div class="cu-sec-block">
            <div class="cu-sec-title">{{ isEn ? 'Multi-Cloud Equivalents' : '多云同类服务对照' }}</div>
            <div class="cu-chip-row">
              <button
                v-for="(eqId, cloudKey) in service.multiCloudMapping"
                :key="cloudKey"
                class="cu-btn cu-btn-sm"
                @click="jumpToEquivalent(eqId)"
              >
                {{ String(cloudKey).toUpperCase() }}: {{ eqId }}
              </button>
            </div>
          </div>

          <div class="cu-sec-block cu-doc-footer">
            <a :href="service.officialDocsUrl" target="_blank" rel="noopener noreferrer" class="cu-link">
              ↗ {{ isEn ? 'Official Documentation' : '官方文档链接' }}
            </a>
            <span class="cu-muted">{{ isEn ? 'Verified:' : '核实日期:' }} {{ service.verifiedDate }}</span>
          </div>
        </template>

        <!-- Tab: Terraform & CLI -->
        <template v-else-if="activeTab === 'code'">
          <div class="cu-sec-block">
            <div class="cu-sec-head">
              <span class="cu-sec-title">Terraform HCL ({{ isEn ? 'Fictional Lab Names' : '虚构占位资源名' }})</span>
              <button class="cu-btn cu-btn-sm" @click="copyCode('tf', service.terraformExample.code)">
                {{ copiedFlag === 'tf' ? '✓' : isEn ? 'Copy' : '复制' }}
              </button>
            </div>
            <pre class="cu-code-block">{{ service.terraformExample.code }}</pre>
            <div class="cu-note-box">
              <strong>{{ isEn ? 'Preconditions:' : '执行条件：' }}</strong>
              {{ isEn ? service.terraformExample.preconditionsEn : service.terraformExample.preconditionsZh }}
            </div>
            <div class="cu-note-box cu-note-warn">
              <strong>{{ isEn ? 'Cost Warning:' : '费用提示：' }}</strong>
              {{ isEn ? service.terraformExample.costNoteEn : service.terraformExample.costNoteZh }}
            </div>
          </div>

          <div class="cu-sec-block">
            <div class="cu-sec-head">
              <span class="cu-sec-title">CLI {{ isEn ? 'Command Example' : '命令示例' }}</span>
              <button class="cu-btn cu-btn-sm" @click="copyCode('cli', service.cliExample.code)">
                {{ copiedFlag === 'cli' ? '✓' : isEn ? 'Copy' : '复制' }}
              </button>
            </div>
            <pre class="cu-code-block">{{ service.cliExample.code }}</pre>
            <div class="cu-note-box">
              {{ isEn ? service.cliExample.preconditionsEn : service.cliExample.preconditionsZh }} ·
              {{ isEn ? service.cliExample.costNoteEn : service.cliExample.costNoteZh }}
            </div>
          </div>

          <div class="cu-sec-block">
            <div class="cu-sec-title">{{ isEn ? 'Key Config Parameters & HA' : '关键配置参数与高可用方案' }}</div>
            <div v-for="p in service.configParameters" :key="p.name" class="cu-param-row">
              <code>{{ p.name }}</code> = <code>{{ p.example }}</code>
              <div class="cu-muted">{{ isEn ? p.descEn : p.descZh }}</div>
            </div>
            <p class="cu-p" style="margin-top: 6px">{{ isEn ? service.highAvailability.en : service.highAvailability.zh }}</p>
          </div>
        </template>

        <!-- Tab: Security, Troubleshooting & Interview Q&A -->
        <template v-else-if="activeTab === 'security'">
          <div class="cu-sec-block">
            <div class="cu-sec-title">{{ isEn ? 'Security & IAM Permissions' : '安全权限与网络协议' }}</div>
            <p class="cu-p">{{ isEn ? service.securityPermissions.en : service.securityPermissions.zh }}</p>
            <div class="cu-chip-row">
              <span v-for="proto in service.networkProtocols" :key="proto" class="cu-badge">{{ proto }}</span>
            </div>
          </div>

          <div class="cu-sec-block">
            <div class="cu-sec-title">{{ isEn ? 'Common Errors & Troubleshooting' : '常见错误与故障排查手册' }}</div>
            <ul class="cu-ul">
              <li v-for="(err, idx) in isEn ? service.commonErrors.en : service.commonErrors.zh" :key="idx">{{ err }}</li>
            </ul>
            <div v-for="(tr, idx) in service.troubleshooting" :key="idx" class="cu-trouble-card">
              <div><strong>{{ isEn ? 'Symptom:' : '现象：' }}</strong>{{ isEn ? tr.symptomEn : tr.symptomZh }}</div>
              <div><strong>{{ isEn ? 'Root Cause:' : '根因：' }}</strong>{{ isEn ? tr.causeEn : tr.causeZh }}</div>
              <div><strong>{{ isEn ? 'Fix:' : '修复：' }}</strong>{{ isEn ? tr.fixEn : tr.fixZh }}</div>
            </div>
          </div>

          <div class="cu-sec-block">
            <div class="cu-sec-title">{{ isEn ? 'Senior Engineer Interview Q&A' : '资深工程师高频面试题' }}</div>
            <details v-for="(q, idx) in service.interviewQuestions" :key="idx" class="cu-qa-item">
              <summary>{{ isEn ? q.questionEn : q.questionZh }}</summary>
              <p class="cu-p">{{ isEn ? q.answerEn : q.answerZh }}</p>
            </details>
          </div>
        </template>

        <!-- Tab: Web Speech Narration & Personal Notes -->
        <template v-else>
          <div class="cu-sec-block" data-testid="speech-panel">
            <div class="cu-sec-title">{{ isEn ? 'Web Speech Narration Engine' : '自动语音讲解系统 (Web Speech API)' }}</div>
            <div class="cu-note-box">
              {{ appStore.speechState.statusMessage }}
              <span v-if="appStore.speechState.fallbackMode" class="cu-badge cu-badge-sim">
                {{ isEn ? 'Text Fallback' : '文本字幕回退模式' }}
              </span>
            </div>

            <div class="cu-speech-scopes">
              <button class="cu-btn cu-btn-sm cu-btn-primary" data-testid="speech-single-btn" @click="emit('start-speech', 'single')">
                ▶ {{ isEn ? 'Current Resource' : '朗读当前资源' }}
              </button>
              <button class="cu-btn cu-btn-sm" @click="emit('start-speech', 'selected')">
                {{ isEn ? 'Selected Nodes' : '顺序朗读已选' }}
              </button>
              <button class="cu-btn cu-btn-sm" @click="emit('start-speech', 'layer')">
                {{ isEn ? 'Entire Layer' : '朗读整层' }}
              </button>
              <button class="cu-btn cu-btn-sm" @click="emit('start-speech', 'vpc')">
                {{ isEn ? 'VPC / K8s Zone' : '朗读VPC/K8s区' }}
              </button>
              <button class="cu-btn cu-btn-sm" data-testid="speech-full-btn" @click="emit('start-speech', 'full-architecture')">
                {{ isEn ? 'Full Architecture' : '朗读完整架构' }}
              </button>
            </div>

            <div class="cu-speech-transport">
              <button v-if="appStore.speechState.playing && !appStore.speechState.paused" class="cu-btn cu-btn-sm" data-testid="speech-pause-btn" @click="emit('speech-pause')">
                ⏸ {{ isEn ? 'Pause' : '暂停' }}
              </button>
              <button v-else-if="appStore.speechState.paused" class="cu-btn cu-btn-sm cu-btn-primary" data-testid="speech-resume-btn" @click="emit('speech-resume')">
                ▶ {{ isEn ? 'Resume' : '继续' }}
              </button>
              <button class="cu-btn cu-btn-sm" data-testid="speech-skip-btn" @click="emit('speech-skip')">
                ⏭ {{ isEn ? 'Skip' : '跳过' }}
              </button>
              <button class="cu-btn cu-btn-sm cu-btn-danger" data-testid="speech-stop-btn" @click="emit('speech-stop')">
                ■ {{ isEn ? 'Stop' : '停止' }}
              </button>
              <label class="cu-inline-chk">
                <input v-model="appStore.speechState.loop" type="checkbox" @change="onSpeechSliderChange" />
                {{ isEn ? 'Loop' : '循环' }}
              </label>
            </div>

            <div class="cu-speech-settings">
              <div class="cu-field">
                <span>{{ isEn ? 'Language' : '朗读语言' }}</span>
                <div class="cu-chip-row">
                  <button
                    v-for="m in speechModes"
                    :key="m"
                    class="cu-btn cu-btn-sm"
                    :class="{ active: appStore.speechState.languageMode === m }"
                    @click="updateSpeechMode(m)"
                  >
                    {{ buildSpeechModeLabel(m) }}
                  </button>
                </div>
              </div>

              <label class="cu-field">
                <span>{{ isEn ? 'Voice' : '选择语音' }}</span>
                <select v-model="appStore.speechState.voiceURI" class="cu-select" @change="onSpeechSliderChange">
                  <option value="">{{ isEn ? 'Auto Match Language' : '自动匹配最佳系统语音' }}</option>
                  <option v-for="v in props.availableVoices" :key="v.voiceURI" :value="v.voiceURI">
                    {{ v.name }} ({{ v.lang }})
                  </option>
                </select>
              </label>

              <label class="cu-field">
                <span>{{ isEn ? 'Rate' : '语速' }}: {{ appStore.speechState.rate.toFixed(1) }}x</span>
                <input v-model.number="appStore.speechState.rate" type="range" min="0.6" max="1.8" step="0.1" @change="onSpeechSliderChange" />
              </label>

              <label class="cu-field">
                <span>{{ isEn ? 'Volume' : '音量' }}: {{ Math.round(appStore.speechState.volume * 100) }}%</span>
                <input v-model.number="appStore.speechState.volume" type="range" min="0" max="1" step="0.1" @change="onSpeechSliderChange" />
              </label>

              <label class="cu-inline-chk">
                <input v-model="appStore.speechState.autoFocusCamera" type="checkbox" @change="onSpeechSliderChange" />
                {{ isEn ? 'Auto-focus 3D camera on narrated resource' : '朗读时自动移动 3D 镜头定位当前资源' }}
              </label>
            </div>
          </div>

          <div class="cu-sec-block">
            <div class="cu-sec-title">{{ isEn ? 'Personal Engineering Notes (IndexedDB)' : '个人学习笔记（本地持久化）' }}</div>
            <textarea
              v-model="noteDraft"
              class="cu-textarea"
              rows="5"
              style="width: 100%"
              :placeholder="isEn ? 'Record your architecture notes, pitfalls, or commands...' : '记录该服务的架构要点、生产踩坑与排障笔记...'"
              @blur="saveCurrentNote"
            />
            <button class="cu-btn cu-btn-sm cu-btn-primary" style="margin-top: 6px" @click="saveCurrentNote">
              {{ isEn ? 'Save Note' : '保存笔记' }}
            </button>
          </div>
        </template>
      </div>
    </template>
  </aside>
</template>

<style scoped>
.cu-right-panel {
  min-width: 260px;
  max-width: 65vw;
  background: var(--bg-panel);
  border-left: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex-shrink: 0;
}

.cu-rp-header {
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.cu-rp-kicker {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 10.5px;
  color: var(--text-muted);
  margin-bottom: 3px;
}

.cu-rp-title {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.25;
}

.cu-rp-sub {
  font-size: 11px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.cu-rp-quick {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.cu-rp-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border-bottom: 1px solid var(--border-subtle);
}

.cu-tab {
  padding: 8px 4px;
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

.cu-rp-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 10px 12px;
}

.cu-sec-block {
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-subtle);
}

.cu-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.cu-sec-title {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--accent);
  margin-bottom: 5px;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.cu-p {
  margin: 0 0 6px 0;
  font-size: 12.2px;
  color: var(--text-primary);
}

.cu-ul {
  margin: 4px 0 6px 16px;
  padding: 0;
  font-size: 12px;
}

.cu-ul-muted {
  color: var(--text-secondary);
}

.cu-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 5px;
}

.cu-note-box {
  background: var(--bg-panel-elev);
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
  padding: 6px 8px;
  font-size: 11.5px;
  margin-top: 5px;
}

.cu-note-warn {
  border-color: rgba(245, 158, 11, 0.45);
  background: rgba(245, 158, 11, 0.08);
}

.cu-param-row {
  padding: 5px 0;
  font-size: 11.5px;
  border-bottom: 1px dashed var(--border-subtle);
}

.cu-trouble-card {
  background: var(--bg-panel-elev);
  border-left: 3px solid var(--danger);
  border-radius: 6px;
  padding: 7px 9px;
  font-size: 11.5px;
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.cu-qa-item {
  background: var(--bg-panel-elev);
  border-radius: 6px;
  padding: 7px 9px;
  margin-bottom: 6px;
  font-size: 12px;
}

.cu-qa-item summary {
  font-weight: 600;
  cursor: pointer;
}

.cu-doc-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: none;
}

.cu-link {
  color: var(--accent);
  text-decoration: none;
  font-weight: 600;
}

.cu-link:hover {
  text-decoration: underline;
}

.cu-kv-grid {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
}

.cu-kv {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 5px 7px;
  background: var(--bg-panel-elev);
  border-radius: 6px;
  font-size: 12px;
}

.cu-k {
  color: var(--text-secondary);
}

.cu-v {
  font-weight: 600;
  text-align: right;
}

.cu-speech-scopes,
.cu-speech-transport {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 8px;
}

.cu-speech-settings {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}

.cu-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11.5px;
}

.cu-inline-chk {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
}

.cu-muted {
  color: var(--text-muted);
  font-size: 11px;
}
</style>
