<script setup lang="ts">
import { computed } from 'vue';
import { getAllServices, getServiceCountsByPlatform } from '@/data/knowledgeBase';
import { ALL_SCENARIOS } from '@/scenarios';
import { COURSE_CHAPTERS } from '@/data/courses';
import { useAppStore } from '@/stores/useAppStore';

const emit = defineEmits<{ (e: 'close'): void }>();

const appStore = useAppStore();
const isEn = computed(() => appStore.language === 'en');

const totalServices = computed(() => getAllServices().length);
const platformCounts = computed(() => getServiceCountsByPlatform());
const resolvedFaults = computed(() =>
  appStore.learningData.faultScores.filter((f) => f.resolved).length
);
</script>

<template>
  <div class="cu-modal-backdrop" @click.self="emit('close')">
    <div class="cu-modal" style="width: min(760px, 92vw)" data-testid="progress-modal">
      <div class="cu-modal-header">
        <span>{{ isEn ? 'Learning Progress & Achievements (IndexedDB)' : '学习进度与故障排障成绩 (IndexedDB 持久化)' }}</span>
        <button class="cu-btn cu-btn-sm" @click="emit('close')">×</button>
      </div>
      <div class="cu-modal-body">
        <div class="cu-stat-grid">
          <div class="cu-stat-card">
            <div class="cu-stat-val">{{ appStore.learningData.learnedServices.length }} / {{ totalServices }}</div>
            <div class="cu-stat-lbl">{{ isEn ? 'Services Learned' : '已学习云服务节点' }}</div>
          </div>
          <div class="cu-stat-card">
            <div class="cu-stat-val">{{ appStore.learningData.completedScenarios.length }} / {{ ALL_SCENARIOS.length }}</div>
            <div class="cu-stat-lbl">{{ isEn ? 'Scenarios Completed' : '已完成实战场景' }}</div>
          </div>
          <div class="cu-stat-card">
            <div class="cu-stat-val">{{ resolvedFaults }}</div>
            <div class="cu-stat-lbl">{{ isEn ? 'Faults Resolved' : '成功修复故障数' }}</div>
          </div>
          <div class="cu-stat-card">
            <div class="cu-stat-val">{{ appStore.learningData.completedCourses.length }} / {{ COURSE_CHAPTERS.length }}</div>
            <div class="cu-stat-lbl">{{ isEn ? 'Courses Completed' : '已完成课程章节' }}</div>
          </div>
        </div>

        <h4 style="margin: 14px 0 8px">{{ isEn ? 'Knowledge Base Coverage by Platform' : '各云平台知识库节点分布' }}</h4>
        <div class="cu-plat-grid">
          <div v-for="(cnt, plat) in platformCounts" :key="plat" class="cu-plat-pill">
            <strong>{{ String(plat).toUpperCase() }}</strong>
            <span>{{ cnt }} {{ isEn ? 'services' : '个服务' }}</span>
          </div>
        </div>

        <h4 style="margin: 14px 0 8px">{{ isEn ? 'Bookmarked Services & Speech Count' : '收藏服务与朗读统计' }}</h4>
        <div class="cu-note-line">
          {{ isEn ? 'Bookmarked:' : '收藏服务数：' }} {{ appStore.learningData.bookmarkedServices.length }} ·
          {{ isEn ? 'Notes saved:' : '个人笔记数：' }} {{ Object.keys(appStore.learningData.notes).length }} ·
          {{ isEn ? 'Narrated items:' : '已朗读资源次：' }} {{ appStore.learningData.speechProgress.completedCount }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cu-stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.cu-stat-card {
  background: var(--bg-panel-elev);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 12px;
  text-align: center;
}

.cu-stat-val {
  font-size: 20px;
  font-weight: 700;
  color: var(--accent);
}

.cu-stat-lbl {
  font-size: 11.5px;
  color: var(--text-secondary);
  margin-top: 3px;
}

.cu-plat-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.cu-plat-pill {
  display: flex;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--bg-panel-elev);
  border: 1px solid var(--border-subtle);
}

.cu-note-line {
  font-size: 12px;
  color: var(--text-secondary);
}
</style>
