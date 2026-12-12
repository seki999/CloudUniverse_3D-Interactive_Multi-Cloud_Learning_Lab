import type { CloudPlatform } from './cloud';
import type { ResourceRuntimeStatus, SceneConnectionSpec, SceneNodeSpec } from './scene';

export interface SimulationConfigParam {
  key: string;
  labelZh: string;
  labelEn: string;
  type: 'boolean' | 'select' | 'number' | 'text';
  defaultValue: boolean | string | number;
  options?: { value: string; labelZh: string; labelEn: string }[];
  min?: number;
  max?: number;
  unit?: string;
  descZh: string;
  descEn: string;
}

export interface FaultPreset {
  id: string;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  overrides: Record<string, boolean | string | number>;
  symptomZh: string;
  symptomEn: string;
  hintsZh: string[];
  hintsEn: string[];
  rootCauseZh: string;
  rootCauseEn: string;
  remediationZh: string;
  remediationEn: string;
  expectedFix: Record<string, boolean | string | number>;
}

export interface SimulationPacket {
  id: string;
  protocol: string;
  srcIp: string;
  dstIp: string;
  srcPort: number;
  dstPort: number;
  payloadSummary: string;
  headers?: Record<string, string>;
}

export interface SimulationConditionRule {
  paramKey: string;
  operator: 'eq' | 'neq' | 'gt' | 'lt' | 'contains';
  expectedValue: boolean | string | number;
  failureMessageZh: string;
  failureMessageEn: string;
  failureCode: string;
  remediationHintZh: string;
  remediationHintEn: string;
}

export interface SimulationStepSpec {
  id: string;
  order: number;
  titleZh: string;
  titleEn: string;
  descriptionZh: string;
  descriptionEn: string;
  speechZh: string;
  speechEn: string;
  sourceNodeId: string;
  targetNodeId: string;
  connectionId?: string;
  packet: SimulationPacket;
  permissionCheck?: {
    principal: string;
    action: string;
    resource: string;
  };
  conditions?: SimulationConditionRule[];
  nodeStatusUpdates?: Record<string, ResourceRuntimeStatus>;
  simulatedLatencyMs: number;
  logTemplateZh: string;
  logTemplateEn: string;
}

export interface SimulationScenario {
  id: string;
  number: number;
  platform: CloudPlatform;
  category: string;
  titleZh: string;
  titleEn: string;
  learningObjectivesZh: string[];
  learningObjectivesEn: string[];
  principleZh: string;
  principleEn: string;
  entryPoint: string;
  /** Optional scenario-specific topology overrides or highlight nodes in the platform scene */
  focusNodeIds: string[];
  focusConnectionIds: string[];
  customNodes?: SceneNodeSpec[];
  customConnections?: SceneConnectionSpec[];
  initialNodeStates: Record<string, ResourceRuntimeStatus>;
  configParams: SimulationConfigParam[];
  steps: SimulationStepSpec[];
  faultPresets: FaultPreset[];
  expectedResultZh: string;
  expectedResultEn: string;
}

export type SimulationPlayState = 'idle' | 'running' | 'paused' | 'completed' | 'failed';

export interface SimulationLogEntry {
  id: string;
  timestamp: string;
  stepIndex: number;
  level: 'info' | 'success' | 'warn' | 'error';
  nodeId: string;
  messageZh: string;
  messageEn: string;
  simulated: true;
}

export interface NetworkRequestEntry {
  id: string;
  timestamp: string;
  stepIndex: number;
  protocol: string;
  source: string;
  target: string;
  port: number;
  status: string;
  simulatedLatencyMs: number;
  payloadSummary: string;
  ok: boolean;
}

export interface SimulationRuntimeState {
  scenarioId: string | null;
  playState: SimulationPlayState;
  currentStepIndex: number;
  totalSteps: number;
  speed: number;
  configValues: Record<string, boolean | string | number>;
  activeFaultId: string | null;
  nodeStatuses: Record<string, ResourceRuntimeStatus>;
  connectionStatuses: Record<string, 'normal' | 'active' | 'warning' | 'error'>;
  activeNodeId: string | null;
  activeConnectionId: string | null;
  activePacket: SimulationPacket | null;
  subtitleZh: string;
  subtitleEn: string;
  logs: SimulationLogEntry[];
  networkRequests: NetworkRequestEntry[];
  lastFailure: {
    stepIndex: number;
    code: string;
    messageZh: string;
    messageEn: string;
    hintZh: string;
    hintEn: string;
  } | null;
  finalSummaryZh: string;
  finalSummaryEn: string;
}
