import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { CloudSimulationEngine } from '@/engine/simulation/SimulationEngine';
import { buildFaultDiagnosis, type FaultDiagnosisReport } from '@/engine/fault-engine/FaultEngine';
import { ALL_SCENARIOS, getScenarioById } from '@/scenarios';
import type { SimulationRuntimeState, SimulationScenario } from '@/types/simulation';
import { useAppStore } from './useAppStore';

export const useSimulationStore = defineStore('simulation', () => {
  const engine = new CloudSimulationEngine();
  const activeScenario = ref<SimulationScenario | null>(null);
  const runtime = ref<SimulationRuntimeState>(engine.getState());
  const autoFollowCamera = ref(true);
  const syncSpeechOnStep = ref(false);
  const lastInjectedFaultId = ref<string | null>(null);

  engine.subscribe((nextState) => {
    const prevPlay = runtime.value.playState;
    runtime.value = nextState;

    const appStore = useAppStore();
    if (prevPlay !== 'completed' && nextState.playState === 'completed' && activeScenario.value) {
      appStore.markScenarioCompleted(activeScenario.value.id);
      if (lastInjectedFaultId.value) {
        appStore.recordFaultResolution(activeScenario.value.id, lastInjectedFaultId.value, true);
        lastInjectedFaultId.value = null;
      }
    }
  });

  const diagnosis = computed<FaultDiagnosisReport | null>(() => {
    if (!activeScenario.value) return null;
    return buildFaultDiagnosis(activeScenario.value, runtime.value);
  });

  function selectScenario(scenarioId: string): void {
    const sc = getScenarioById(scenarioId) ?? ALL_SCENARIOS[0];
    if (!sc) return;
    activeScenario.value = sc;
    lastInjectedFaultId.value = null;
    engine.loadScenario(sc);
  }

  function setConfigParam(key: string, value: boolean | string | number): void {
    engine.setConfigParam(key, value);
  }

  function injectFault(faultId: string | null): void {
    lastInjectedFaultId.value = faultId;
    engine.applyFaultPreset(faultId);
    if (faultId && activeScenario.value) {
      useAppStore().recordFaultResolution(activeScenario.value.id, faultId, false);
    }
  }

  function applyExpectedFix(faultId: string): void {
    engine.applyExpectedFix(faultId);
  }

  function play(): void {
    if (!activeScenario.value) selectScenario(ALL_SCENARIOS[0].id);
    engine.play();
  }

  function pause(): void {
    engine.pause();
  }

  function resume(): void {
    engine.resume();
  }

  function stop(): void {
    engine.stop();
  }

  function stepForward(): void {
    if (!activeScenario.value) selectScenario(ALL_SCENARIOS[0].id);
    engine.stepForward();
  }

  function jumpToStep(stepIdx: number): void {
    engine.jumpToStep(stepIdx);
  }

  function setSpeed(speed: number): void {
    engine.setSpeed(speed);
  }

  function resetInitial(): void {
    lastInjectedFaultId.value = null;
    engine.resetToInitial();
  }

  // Initialize default scenario #1 on store boot
  selectScenario(ALL_SCENARIOS[0].id);

  return {
    activeScenario,
    runtime,
    diagnosis,
    autoFollowCamera,
    syncSpeechOnStep,
    selectScenario,
    setConfigParam,
    injectFault,
    applyExpectedFix,
    play,
    pause,
    resume,
    stop,
    stepForward,
    jumpToStep,
    setSpeed,
    resetInitial,
  };
});
