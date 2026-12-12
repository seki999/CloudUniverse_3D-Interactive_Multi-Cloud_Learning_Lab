import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type {
  ArchitecturePlane,
  CloudLayerId,
  CloudPlatform,
  CrossCuttingCapability,
  LanguageCode,
  LearningMode,
  ObservationDimension,
  OsiLayer,
  QualityPreset,
  ThemeMode,
} from '@/types/cloud';
import type {
  ConnectionRelationType,
  SavedCameraPreset,
  SceneConnectionSpec,
  SceneNodeSpec,
  Vec3,
} from '@/types/scene';
import type { SpeechLanguageMode, SpeechState } from '@/types/speech';
import type { UserLearningData } from '@/types/storage';
import {
  createDefaultLearningData,
  exportLearningDataToJson,
  loadLearningData,
  parseImportedLearningData,
  saveLearningData,
} from '@/utils/storage';

export const useAppStore = defineStore('app', () => {
  const activePlatform = ref<CloudPlatform>('aws');
  const learningMode = ref<LearningMode>('explore');
  const globalSearchQuery = ref('');

  // Panel visibility & resizable widths
  const leftPanelOpen = ref(true);
  const rightPanelOpen = ref(true);
  const bottomPanelOpen = ref(true);
  const leftPanelWidth = ref(296);
  const rightPanelWidth = ref(380);
  const isFullscreen3D = ref(false);
  const showProgressModal = ref(false);
  const showSettingsModal = ref(false);

  // Active selection & inspection
  const selectedNodeIds = ref<string[]>([]);
  const selectedNode = ref<SceneNodeSpec | null>(null);
  const selectedServiceId = ref<string | null>('aws-vpc');
  const selectedConnection = ref<SceneConnectionSpec | null>(null);
  const drillDownNode = ref<SceneNodeSpec | null>(null);

  // 3D viewport visual controls
  const observationDimension = ref<ObservationDimension>('cloud-layers');
  const selectedLayers = ref<CloudLayerId[]>([]);
  const activeCrossCutting = ref<CrossCuttingCapability | null>(null);
  const activeOsiLayer = ref<OsiLayer | null>(null);
  const activePlane = ref<ArchitecturePlane | null>(null);
  const explodedView = ref(false);
  const layerSpacing = ref(1.8);
  const globalOpacity = ref(1.0);
  const selectedNodeOpacity = ref(1.0);
  const dimUnselected = ref(false);
  const labelsVisible = ref(true);
  const connectionsVisible = ref(true);
  const connectionFilter = ref<ConnectionRelationType | 'all'>('all');
  const transformEditMode = ref(false);
  const autoTourActive = ref(false);

  // Speech state mirrored from SpeechNarrator
  const speechState = ref<SpeechState>({
    supported: true,
    fallbackMode: false,
    playing: false,
    paused: false,
    loop: false,
    languageMode: 'zh',
    voiceURI: '',
    rate: 1.0,
    volume: 0.9,
    autoFocusCamera: true,
    queue: [],
    currentIndex: -1,
    currentSubLang: 'zh',
    currentSubtitle: '',
    currentSegmentIndex: 0,
    totalSegments: 0,
    spokenCharIndex: 0,
    statusMessage: 'Ready',
  });

  // Persisted IndexedDB user profile
  const learningData = ref<UserLearningData>(createDefaultLearningData());
  const storageReady = ref(false);

  const language = computed<LanguageCode>({
    get: () => learningData.value.settings.language,
    set: (val) => {
      learningData.value.settings.language = val;
      persist();
    },
  });

  const theme = computed<ThemeMode>({
    get: () => learningData.value.settings.theme,
    set: (val) => {
      learningData.value.settings.theme = val;
      document.documentElement.setAttribute('data-theme', val);
      persist();
    },
  });

  const quality = computed<QualityPreset>({
    get: () => learningData.value.settings.quality,
    set: (val) => {
      learningData.value.settings.quality = val;
      persist();
    },
  });

  async function initStorage(): Promise<void> {
    const loaded = await loadLearningData();
    learningData.value = loaded;
    document.documentElement.setAttribute('data-theme', loaded.settings.theme);
    speechState.value.languageMode = loaded.settings.speechLanguageMode;
    speechState.value.rate = loaded.settings.speechRate;
    speechState.value.volume = loaded.settings.speechVolume;
    speechState.value.voiceURI = loaded.settings.speechVoiceURI;
    speechState.value.autoFocusCamera = loaded.settings.autoFocusOnSpeech;
    storageReady.value = true;
  }

  function persist(): void {
    void saveLearningData(learningData.value);
  }

  function setPlatform(platform: CloudPlatform): void {
    activePlatform.value = platform;
    selectedNodeIds.value = [];
    selectedNode.value = null;
    selectedConnection.value = null;
    drillDownNode.value = null;
    selectedLayers.value = [];
    activeCrossCutting.value = null;
    activeOsiLayer.value = null;
    activePlane.value = null;
  }

  function toggleLearnedService(serviceId: string): void {
    const list = learningData.value.learnedServices;
    const idx = list.indexOf(serviceId);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(serviceId);
    persist();
  }

  function toggleBookmarkService(serviceId: string): void {
    const list = learningData.value.bookmarkedServices;
    const idx = list.indexOf(serviceId);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(serviceId);
    persist();
  }

  function toggleCompletedCourse(courseId: string): void {
    const list = learningData.value.completedCourses;
    const idx = list.indexOf(courseId);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(courseId);
    persist();
  }

  function markScenarioCompleted(scenarioId: string): void {
    if (!learningData.value.completedScenarios.includes(scenarioId)) {
      learningData.value.completedScenarios.push(scenarioId);
      persist();
    }
  }

  function recordFaultResolution(scenarioId: string, faultId: string, resolved: boolean): void {
    const existing = learningData.value.faultScores.find(
      (f) => f.scenarioId === scenarioId && f.faultId === faultId
    );
    if (existing) {
      existing.attempts += 1;
      if (resolved) {
        existing.resolved = true;
        existing.resolvedAt = new Date().toISOString();
      }
    } else {
      learningData.value.faultScores.push({
        scenarioId,
        faultId,
        resolved,
        attempts: 1,
        resolvedAt: resolved ? new Date().toISOString() : undefined,
      });
    }
    persist();
  }

  function saveNote(serviceId: string, text: string): void {
    learningData.value.notes[serviceId] = text;
    persist();
  }

  function saveCustomNodePosition(platform: CloudPlatform, nodeId: string, pos: Vec3): void {
    if (!learningData.value.customLayouts[platform]) {
      learningData.value.customLayouts[platform] = {};
    }
    learningData.value.customLayouts[platform][nodeId] = pos;
    persist();
  }

  function clearCustomLayout(platform: CloudPlatform): void {
    learningData.value.customLayouts[platform] = {};
    persist();
  }

  function addCameraPreset(preset: SavedCameraPreset): void {
    learningData.value.savedCameraPresets.unshift(preset);
    persist();
  }

  function removeCameraPreset(id: string): void {
    learningData.value.savedCameraPresets = learningData.value.savedCameraPresets.filter((p) => p.id !== id);
    persist();
  }

  function updateSpeechSettings(patch: {
    speechLanguageMode?: SpeechLanguageMode;
    speechRate?: number;
    speechVolume?: number;
    speechVoiceURI?: string;
    autoFocusOnSpeech?: boolean;
  }): void {
    Object.assign(learningData.value.settings, patch);
    persist();
  }

  function recordSpeechCompleted(serviceId?: string): void {
    learningData.value.speechProgress.completedCount += 1;
    if (serviceId) learningData.value.speechProgress.lastServiceId = serviceId;
    learningData.value.speechProgress.lastPlatform = activePlatform.value;
    persist();
  }

  function exportJson(): string {
    return exportLearningDataToJson(learningData.value);
  }

  function importJson(raw: string): void {
    learningData.value = parseImportedLearningData(raw);
    document.documentElement.setAttribute('data-theme', learningData.value.settings.theme);
    persist();
  }

  return {
    activePlatform,
    learningMode,
    globalSearchQuery,
    leftPanelOpen,
    rightPanelOpen,
    bottomPanelOpen,
    leftPanelWidth,
    rightPanelWidth,
    isFullscreen3D,
    showProgressModal,
    showSettingsModal,
    selectedNodeIds,
    selectedNode,
    selectedServiceId,
    selectedConnection,
    drillDownNode,
    observationDimension,
    selectedLayers,
    activeCrossCutting,
    activeOsiLayer,
    activePlane,
    explodedView,
    layerSpacing,
    globalOpacity,
    selectedNodeOpacity,
    dimUnselected,
    labelsVisible,
    connectionsVisible,
    connectionFilter,
    transformEditMode,
    autoTourActive,
    speechState,
    learningData,
    storageReady,
    language,
    theme,
    quality,
    initStorage,
    setPlatform,
    toggleLearnedService,
    toggleBookmarkService,
    toggleCompletedCourse,
    markScenarioCompleted,
    recordFaultResolution,
    saveNote,
    saveCustomNodePosition,
    clearCustomLayout,
    addCameraPreset,
    removeCameraPreset,
    updateSpeechSettings,
    recordSpeechCompleted,
    exportJson,
    importJson,
  };
});
