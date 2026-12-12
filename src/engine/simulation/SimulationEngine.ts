import type {
  NetworkRequestEntry,
  SimulationConditionRule,
  SimulationLogEntry,
  SimulationRuntimeState,
  SimulationScenario,
  SimulationStepSpec,
} from '@/types/simulation';
import type { ResourceRuntimeStatus } from '@/types/scene';

export type SimulationListener = (state: SimulationRuntimeState) => void;

/**
 * Pure TypeScript, event-driven finite state machine simulation engine.
 * Completely decoupled from Three.js rendering and Web Speech APIs.
 * All runtime metrics and packets are explicitly marked as simulated data.
 */
export class CloudSimulationEngine {
  private scenario: SimulationScenario | null = null;
  private state: SimulationRuntimeState = this.createEmptyState();
  private listeners = new Set<SimulationListener>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private logSeq = 0;

  private createEmptyState(): SimulationRuntimeState {
    return {
      scenarioId: null,
      playState: 'idle',
      currentStepIndex: -1,
      totalSteps: 0,
      speed: 1,
      configValues: {},
      activeFaultId: null,
      nodeStatuses: {},
      connectionStatuses: {},
      activeNodeId: null,
      activeConnectionId: null,
      activePacket: null,
      subtitleZh: '',
      subtitleEn: '',
      logs: [],
      networkRequests: [],
      lastFailure: null,
      finalSummaryZh: '',
      finalSummaryEn: '',
    };
  }

  subscribe(listener: SimulationListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  getState(): SimulationRuntimeState {
    return {
      ...this.state,
      configValues: { ...this.state.configValues },
      nodeStatuses: { ...this.state.nodeStatuses },
      connectionStatuses: { ...this.state.connectionStatuses },
      logs: [...this.state.logs],
      networkRequests: [...this.state.networkRequests],
    };
  }

  private emit(): void {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  loadScenario(scenario: SimulationScenario): void {
    this.clearTimer();
    this.scenario = scenario;
    const defaults: Record<string, boolean | string | number> = {};
    for (const param of scenario.configParams) {
      defaults[param.key] = param.defaultValue;
    }
    this.state = {
      ...this.createEmptyState(),
      scenarioId: scenario.id,
      totalSteps: scenario.steps.length,
      configValues: defaults,
      nodeStatuses: { ...scenario.initialNodeStates },
      subtitleZh: `已加载模拟场景 #${scenario.number}：${scenario.titleZh}（模拟环境，非真实云调用）`,
      subtitleEn: `Loaded simulated scenario #${scenario.number}: ${scenario.titleEn} (Simulated lab, not live cloud)`,
    };
    this.emit();
  }

  setConfigParam(key: string, value: boolean | string | number): void {
    this.state.configValues[key] = value;
    this.state.activeFaultId = this.detectMatchingFaultPreset();
    this.emit();
  }

  applyFaultPreset(faultId: string | null): void {
    if (!this.scenario) return;
    // Reset to clean defaults first
    const nextConfig: Record<string, boolean | string | number> = {};
    for (const p of this.scenario.configParams) {
      nextConfig[p.key] = p.defaultValue;
    }
    if (faultId) {
      const preset = this.scenario.faultPresets.find((f) => f.id === faultId);
      if (preset) {
        Object.assign(nextConfig, preset.overrides);
        this.state.activeFaultId = faultId;
        this.pushLog(
          -1,
          'warn',
          this.scenario.focusNodeIds[0] || 'system',
          `[故障注入] 已应用预设「${preset.titleZh}」：${preset.symptomZh}`,
          `[Fault Injected] Applied "${preset.titleEn}": ${preset.symptomEn}`
        );
      }
    } else {
      this.state.activeFaultId = null;
      this.pushLog(
        -1,
        'info',
        this.scenario.focusNodeIds[0] || 'system',
        '[配置恢复] 已将所有模拟参数恢复为健康默认值。',
        '[Config Restored] Reset all simulation parameters to healthy defaults.'
      );
    }
    this.state.configValues = nextConfig;
    this.resetRunPreserveConfig();
  }

  applyExpectedFix(faultId: string): void {
    if (!this.scenario) return;
    const preset = this.scenario.faultPresets.find((f) => f.id === faultId);
    if (!preset) return;
    Object.assign(this.state.configValues, preset.expectedFix);
    this.state.activeFaultId = this.detectMatchingFaultPreset();
    this.pushLog(
      -1,
      'success',
      this.scenario.focusNodeIds[0] || 'system',
      `[自动修复配置] 已应用修复方案：${preset.remediationZh}`,
      `[Fix Applied] Applied remediation: ${preset.remediationEn}`
    );
    this.resetRunPreserveConfig();
  }

  private detectMatchingFaultPreset(): string | null {
    if (!this.scenario) return null;
    for (const preset of this.scenario.faultPresets) {
      const matches = Object.entries(preset.overrides).every(
        ([k, v]) => this.state.configValues[k] === v
      );
      if (matches) return preset.id;
    }
    return null;
  }

  setSpeed(speed: number): void {
    this.state.speed = Math.max(0.5, Math.min(3, speed));
    this.emit();
  }

  play(): void {
    if (!this.scenario) return;
    if (this.state.playState === 'completed' || this.state.playState === 'failed') {
      this.resetRunPreserveConfig();
    }
    this.state.playState = 'running';
    this.emit();
    this.scheduleNextStep(180);
  }

  pause(): void {
    this.clearTimer();
    if (this.state.playState === 'running') {
      this.state.playState = 'paused';
      this.emit();
    }
  }

  resume(): void {
    if (this.state.playState === 'paused') {
      this.state.playState = 'running';
      this.emit();
      this.scheduleNextStep(250);
    }
  }

  stop(): void {
    this.clearTimer();
    this.resetRunPreserveConfig();
  }

  resetToInitial(): void {
    if (!this.scenario) return;
    this.loadScenario(this.scenario);
  }

  private resetRunPreserveConfig(): void {
    this.clearTimer();
    if (!this.scenario) return;
    this.state.playState = 'idle';
    this.state.currentStepIndex = -1;
    this.state.nodeStatuses = { ...this.scenario.initialNodeStates };
    this.state.connectionStatuses = {};
    this.state.activeNodeId = null;
    this.state.activeConnectionId = null;
    this.state.activePacket = null;
    this.state.lastFailure = null;
    this.state.finalSummaryZh = '';
    this.state.finalSummaryEn = '';
    this.state.networkRequests = [];
    this.state.subtitleZh = `准备就绪：${this.scenario.titleZh}`;
    this.state.subtitleEn = `Ready: ${this.scenario.titleEn}`;
    this.emit();
  }

  stepForward(): boolean {
    if (!this.scenario) return false;
    this.clearTimer();
    if (this.state.playState === 'failed' || this.state.playState === 'completed') {
      return false;
    }
    const nextIdx = this.state.currentStepIndex + 1;
    if (nextIdx >= this.scenario.steps.length) {
      this.completeSimulation();
      return false;
    }
    const ok = this.executeStep(nextIdx);
    if (ok && this.state.playState === 'running') {
      if (nextIdx + 1 >= this.scenario.steps.length) {
        this.scheduleCompletion();
      } else {
        this.scheduleNextStep();
      }
    } else if (ok && this.state.playState === 'idle') {
      this.state.playState = 'paused';
      this.emit();
    }
    return ok;
  }

  jumpToStep(targetIndex: number): void {
    if (!this.scenario) return;
    this.clearTimer();
    const clamped = Math.max(-1, Math.min(this.scenario.steps.length - 1, targetIndex));
    this.resetRunPreserveConfig();
    if (clamped < 0) return;
    this.state.playState = 'paused';
    for (let i = 0; i <= clamped; i++) {
      const ok = this.executeStep(i);
      if (!ok) break;
    }
    this.emit();
  }

  /** Run entire scenario synchronously (ideal for automated testing & quick verification) */
  runAllSync(): SimulationRuntimeState {
    if (!this.scenario) return this.getState();
    this.resetRunPreserveConfig();
    this.state.playState = 'running';
    for (let i = 0; i < this.scenario.steps.length; i++) {
      const ok = this.executeStep(i);
      if (!ok) return this.getState();
    }
    this.completeSimulation();
    return this.getState();
  }

  private scheduleNextStep(delayOverrideMs?: number): void {
    this.clearTimer();
    const baseMs = delayOverrideMs ?? Math.round(2200 / this.state.speed);
    this.timer = setTimeout(() => {
      if (this.state.playState !== 'running') return;
      this.stepForward();
    }, baseMs);
  }

  private scheduleCompletion(): void {
    this.clearTimer();
    this.timer = setTimeout(() => {
      if (this.state.playState === 'running') {
        this.completeSimulation();
      }
    }, Math.round(1400 / this.state.speed));
  }

  private clearTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private evaluateCondition(rule: SimulationConditionRule): boolean {
    const actual = this.state.configValues[rule.paramKey];
    switch (rule.operator) {
      case 'eq':
        return actual === rule.expectedValue;
      case 'neq':
        return actual !== rule.expectedValue;
      case 'gt':
        return Number(actual) > Number(rule.expectedValue);
      case 'lt':
        return Number(actual) < Number(rule.expectedValue);
      case 'contains':
        return String(actual ?? '').includes(String(rule.expectedValue));
      default:
        return true;
    }
  }

  private executeStep(stepIndex: number): boolean {
    if (!this.scenario) return false;
    const step: SimulationStepSpec = this.scenario.steps[stepIndex];
    this.state.currentStepIndex = stepIndex;
    this.state.activeNodeId = step.targetNodeId;
    this.state.activeConnectionId = step.connectionId || null;
    this.state.activePacket = step.packet;

    // Reset previous active connection highlights to normal (preserving errors)
    for (const [cid, st] of Object.entries(this.state.connectionStatuses)) {
      if (st === 'active') this.state.connectionStatuses[cid] = 'normal';
    }

    // Evaluate all dynamic configuration rules for this step
    if (step.conditions && step.conditions.length > 0) {
      for (const rule of step.conditions) {
        const passed = this.evaluateCondition(rule);
        if (!passed) {
          this.handleStepFailure(stepIndex, step, rule);
          return false;
        }
      }
    }

    // Step succeeded
    if (step.connectionId) {
      this.state.connectionStatuses[step.connectionId] = 'active';
    }
    this.state.nodeStatuses[step.sourceNodeId] = 'healthy';
    this.state.nodeStatuses[step.targetNodeId] = 'active';
    if (step.nodeStatusUpdates) {
      for (const [nid, status] of Object.entries(step.nodeStatusUpdates)) {
        this.state.nodeStatuses[nid] = status as ResourceRuntimeStatus;
      }
    }

    this.state.subtitleZh = `[步骤 ${stepIndex + 1}/${this.scenario.steps.length}] ${step.titleZh}：${step.descriptionZh}`;
    this.state.subtitleEn = `[Step ${stepIndex + 1}/${this.scenario.steps.length}] ${step.titleEn}: ${step.descriptionEn}`;

    this.pushLog(stepIndex, 'info', step.targetNodeId, step.logTemplateZh, step.logTemplateEn);
    this.pushNetworkRequest(stepIndex, step, true, '200 OK / PASS');
    this.emit();
    return true;
  }

  private handleStepFailure(
    stepIndex: number,
    step: SimulationStepSpec,
    failedRule: SimulationConditionRule
  ): void {
    this.clearTimer();
    this.state.playState = 'failed';
    if (step.connectionId) {
      this.state.connectionStatuses[step.connectionId] = 'error';
    }
    this.state.nodeStatuses[step.targetNodeId] = 'error';
    this.state.lastFailure = {
      stepIndex,
      code: failedRule.failureCode,
      messageZh: failedRule.failureMessageZh,
      messageEn: failedRule.failureMessageEn,
      hintZh: failedRule.remediationHintZh,
      hintEn: failedRule.remediationHintEn,
    };
    this.state.subtitleZh = `[模拟故障 ${failedRule.failureCode}] ${failedRule.failureMessageZh}`;
    this.state.subtitleEn = `[Simulated Fault ${failedRule.failureCode}] ${failedRule.failureMessageEn}`;
    this.state.finalSummaryZh = `模拟在第 ${stepIndex + 1} 步中断（${failedRule.failureCode}）。请查看故障排查提示，修正配置参数后重新运行验证。`;
    this.state.finalSummaryEn = `Simulation halted at step ${stepIndex + 1} (${failedRule.failureCode}). Inspect troubleshooting hints, fix parameters, and re-run to verify.`;

    this.pushLog(
      stepIndex,
      'error',
      step.targetNodeId,
      `[ERROR ${failedRule.failureCode}] ${failedRule.failureMessageZh} | 排查提示：${failedRule.remediationHintZh}`,
      `[ERROR ${failedRule.failureCode}] ${failedRule.failureMessageEn} | Hint: ${failedRule.remediationHintEn}`
    );
    this.pushNetworkRequest(stepIndex, step, false, failedRule.failureCode);
    this.emit();
  }

  private completeSimulation(): void {
    if (!this.scenario) return;
    this.clearTimer();
    this.state.playState = 'completed';
    if (this.state.activeNodeId) {
      this.state.nodeStatuses[this.state.activeNodeId] = 'healthy';
    }
    this.state.finalSummaryZh = this.scenario.expectedResultZh;
    this.state.finalSummaryEn = this.scenario.expectedResultEn;
    this.state.subtitleZh = `[模拟完成] ${this.scenario.expectedResultZh}`;
    this.state.subtitleEn = `[Simulation Completed] ${this.scenario.expectedResultEn}`;
    this.pushLog(
      this.scenario.steps.length - 1,
      'success',
      this.scenario.focusNodeIds[this.scenario.focusNodeIds.length - 1] || 'system',
      `[SUCCESS] ${this.scenario.expectedResultZh}`,
      `[SUCCESS] ${this.scenario.expectedResultEn}`
    );
    this.emit();
  }

  private pushLog(
    stepIndex: number,
    level: SimulationLogEntry['level'],
    nodeId: string,
    messageZh: string,
    messageEn: string
  ): void {
    this.logSeq += 1;
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    this.state.logs.push({
      id: `log-${this.logSeq}`,
      timestamp: ts,
      stepIndex,
      level,
      nodeId,
      messageZh,
      messageEn,
      simulated: true,
    });
  }

  private pushNetworkRequest(
    stepIndex: number,
    step: SimulationStepSpec,
    ok: boolean,
    status: string
  ): void {
    const now = new Date();
    const entry: NetworkRequestEntry = {
      id: `req-${this.logSeq}-${stepIndex}`,
      timestamp: now.toTimeString().slice(0, 8),
      stepIndex,
      protocol: step.packet.protocol,
      source: `${step.sourceNodeId} (${step.packet.srcIp})`,
      target: `${step.targetNodeId} (${step.packet.dstIp})`,
      port: step.packet.dstPort,
      status,
      simulatedLatencyMs: step.simulatedLatencyMs,
      payloadSummary: step.packet.payloadSummary,
      ok,
    };
    this.state.networkRequests.push(entry);
  }
}
