import type { FaultPreset, SimulationRuntimeState, SimulationScenario } from '@/types/simulation';

export interface FaultDiagnosisReport {
  scenarioId: string;
  faultId: string | null;
  isHealthy: boolean;
  failedStepIndex: number | null;
  failureCode: string | null;
  symptomZh: string;
  symptomEn: string;
  hintsZh: string[];
  hintsEn: string[];
  rootCauseZh: string;
  rootCauseEn: string;
  remediationZh: string;
  remediationEn: string;
  divergedParams: {
    key: string;
    currentValue: boolean | string | number;
    expectedDefault: boolean | string | number;
  }[];
}

/**
 * Evaluates live configuration parameters against scenario expectations and active
 * fault presets to provide structured troubleshooting guidance and score verification.
 */
export function buildFaultDiagnosis(
  scenario: SimulationScenario,
  runtime: SimulationRuntimeState
): FaultDiagnosisReport {
  const divergedParams = scenario.configParams
    .filter((p) => runtime.configValues[p.key] !== p.defaultValue)
    .map((p) => ({
      key: p.key,
      currentValue: runtime.configValues[p.key],
      expectedDefault: p.defaultValue,
    }));

  const matchedPreset: FaultPreset | undefined = runtime.activeFaultId
    ? scenario.faultPresets.find((f) => f.id === runtime.activeFaultId)
    : scenario.faultPresets.find((preset) =>
        Object.entries(preset.overrides).every(([k, v]) => runtime.configValues[k] === v)
      );

  if (runtime.playState === 'failed' && runtime.lastFailure) {
    return {
      scenarioId: scenario.id,
      faultId: matchedPreset?.id ?? 'custom-fault',
      isHealthy: false,
      failedStepIndex: runtime.lastFailure.stepIndex,
      failureCode: runtime.lastFailure.code,
      symptomZh: matchedPreset?.symptomZh ?? runtime.lastFailure.messageZh,
      symptomEn: matchedPreset?.symptomEn ?? runtime.lastFailure.messageEn,
      hintsZh: matchedPreset?.hintsZh ?? [runtime.lastFailure.hintZh],
      hintsEn: matchedPreset?.hintsEn ?? [runtime.lastFailure.hintEn],
      rootCauseZh: matchedPreset?.rootCauseZh ?? runtime.lastFailure.messageZh,
      rootCauseEn: matchedPreset?.rootCauseEn ?? runtime.lastFailure.messageEn,
      remediationZh: matchedPreset?.remediationZh ?? runtime.lastFailure.hintZh,
      remediationEn: matchedPreset?.remediationEn ?? runtime.lastFailure.hintEn,
      divergedParams,
    };
  }

  return {
    scenarioId: scenario.id,
    faultId: matchedPreset?.id ?? null,
    isHealthy: runtime.playState === 'completed' || divergedParams.length === 0,
    failedStepIndex: null,
    failureCode: null,
    symptomZh:
      matchedPreset?.symptomZh ??
      (divergedParams.length > 0
        ? '当前存在已修改的模拟参数，请点击「运行」验证架构是否出现异常。'
        : '所有配置参数健康，模拟链路正常。'),
    symptomEn:
      matchedPreset?.symptomEn ??
      (divergedParams.length > 0
        ? 'Modified parameters detected. Run simulation to evaluate impact.'
        : 'All parameters healthy; simulated path verified.'),
    hintsZh: matchedPreset?.hintsZh ?? ['点击「运行模拟」观察数据包流转与日志状态。'],
    hintsEn: matchedPreset?.hintsEn ?? ['Click Run Simulation to observe packet flow and logs.'],
    rootCauseZh: matchedPreset?.rootCauseZh ?? '无活跃故障。',
    rootCauseEn: matchedPreset?.rootCauseEn ?? 'No active fault.',
    remediationZh: matchedPreset?.remediationZh ?? '无需修复。',
    remediationEn: matchedPreset?.remediationEn ?? 'No remediation needed.',
    divergedParams,
  };
}
