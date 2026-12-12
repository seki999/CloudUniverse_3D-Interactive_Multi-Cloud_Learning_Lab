import { describe, it, expect } from 'vitest';
import { CloudSimulationEngine } from '@/engine/simulation/SimulationEngine';
import { buildFaultDiagnosis } from '@/engine/fault-engine/FaultEngine';
import { ALL_SCENARIOS } from '@/scenarios';

describe('Cloud Simulation Engine & 30 Practical Scenarios', () => {
  it('provides all 30 numbered scenarios with learning objectives, principles, steps, and fault presets', () => {
    expect(ALL_SCENARIOS.length).toBe(30);
    const numbers = ALL_SCENARIOS.map((s) => s.number);
    expect(numbers).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));

    for (const sc of ALL_SCENARIOS) {
      expect(sc.steps.length).toBeGreaterThanOrEqual(1);
      expect(sc.faultPresets.length).toBeGreaterThanOrEqual(1);
      expect(sc.configParams.length).toBeGreaterThanOrEqual(1);
      expect(sc.principleZh.length).toBeGreaterThan(10);
      expect(sc.principleEn.length).toBeGreaterThan(10);
    }
  });

  it('executes every scenario cleanly to COMPLETED under healthy default configuration', () => {
    const engine = new CloudSimulationEngine();

    for (const sc of ALL_SCENARIOS) {
      engine.loadScenario(sc);
      const result = engine.runAllSync();

      expect(result.playState, `Scenario #${sc.number} (${sc.id}) failed under healthy defaults`).toBe(
        'completed'
      );
      expect(result.logs.length).toBeGreaterThan(0);
      expect(result.networkRequests.length).toBeGreaterThan(0);

      const diag = buildFaultDiagnosis(sc, result);
      expect(diag.isHealthy).toBe(true);
    }
  });

  it('fails deterministically on injected fault presets and recovers after applying expected fix', () => {
    const engine = new CloudSimulationEngine();

    for (const sc of ALL_SCENARIOS) {
      for (const preset of sc.faultPresets) {
        engine.loadScenario(sc);
        engine.applyFaultPreset(preset.id);

        const failedState = engine.runAllSync();
        expect(
          failedState.playState,
          `Scenario #${sc.number} fault "${preset.id}" should fail`
        ).toBe('failed');
        expect(failedState.logs.some((l) => l.level === 'error')).toBe(true);

        // At least one connection or node should reflect error state
        const hasErrorSignal =
          Object.values(failedState.connectionStatuses).includes('error') ||
          Object.values(failedState.nodeStatuses).includes('error') ||
          Object.values(failedState.nodeStatuses).includes('degraded');
        expect(hasErrorSignal).toBe(true);

        const diag = buildFaultDiagnosis(sc, failedState);
        expect(diag.isHealthy).toBe(false);
        expect(diag.faultId).toBe(preset.id);
        expect(diag.rootCauseEn.length).toBeGreaterThan(5);
        expect(diag.remediationEn.length).toBeGreaterThan(5);

        // Apply expected remediation and re-run to verify recovery
        engine.applyExpectedFix(preset.id);
        const recoveredState = engine.runAllSync();
        expect(
          recoveredState.playState,
          `Scenario #${sc.number} fault "${preset.id}" should recover after fix`
        ).toBe('completed');
      }
    }
  });

  it('supports single-step execution and timeline scrubbing (jumpToStep)', () => {
    const engine = new CloudSimulationEngine();
    const sc = ALL_SCENARIOS[0];
    engine.loadScenario(sc);

    engine.stepForward();
    const step0 = engine.getState();
    expect(step0.currentStepIndex).toBe(0);
    expect(step0.logs.length).toBeGreaterThan(0);

    engine.jumpToStep(sc.steps.length - 1);
    const jumped = engine.getState();
    expect(jumped.currentStepIndex).toBe(sc.steps.length - 1);
    expect(jumped.playState).toBe('paused');
    expect(jumped.logs.length).toBeGreaterThanOrEqual(sc.steps.length);

    engine.resetToInitial();
    const reset = engine.getState();
    expect(reset.currentStepIndex).toBe(-1);
    expect(reset.playState).toBe('idle');
    expect(reset.logs.length).toBe(0);
  });
});
