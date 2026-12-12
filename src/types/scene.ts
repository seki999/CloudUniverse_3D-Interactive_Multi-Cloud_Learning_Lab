import type { CloudLayerId, CloudPlatform, CrossCuttingCapability, OsiLayer, ArchitecturePlane, ResourceModelType } from './cloud';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type ResourceRuntimeStatus = 'healthy' | 'active' | 'warning' | 'error' | 'degraded' | 'idle';

export interface SceneNodeSpec {
  id: string;
  serviceId: string;
  platform: CloudPlatform;
  labelZh: string;
  labelEn: string;
  subLabel?: string;
  modelType: ResourceModelType;
  layer: CloudLayerId;
  crossCutting?: CrossCuttingCapability[];
  osiLayers?: OsiLayer[];
  planes?: ArchitecturePlane[];
  isContainer?: boolean;
  parentId?: string;
  /** Logical scope grouping (e.g. vpcId or clusterId for narration & filtering) */
  scopeGroup?: string;
  position: Vec3;
  size?: Vec3;
  color?: string;
  metadata?: {
    cidr?: string;
    ip?: string;
    asn?: string;
    vlan?: string;
    port?: string;
    az?: string;
    region?: string;
  };
  /** Internal child sub-components shown when user double-clicks to drill down */
  internalComponents?: {
    id: string;
    labelZh: string;
    labelEn: string;
    modelType: ResourceModelType;
    offset: Vec3;
    descZh: string;
    descEn: string;
  }[];
}

export type ConnectionRelationType =
  | 'network'
  | 'routing'
  | 'dependency'
  | 'iam'
  | 'api'
  | 'data-transfer'
  | 'db-access'
  | 'messaging'
  | 'event-trigger'
  | 'logging'
  | 'monitoring'
  | 'control-plane';

export type ConnectionLineStyle = 'solid' | 'dashed' | 'curved';
export type ConnectionDirection = 'unidirectional' | 'bidirectional';

export interface SceneConnectionSpec {
  id: string;
  sourceId: string;
  targetId: string;
  relationType: ConnectionRelationType;
  direction: ConnectionDirection;
  style: ConnectionLineStyle;
  protocol: string;
  port: string;
  sourceIp?: string;
  targetIp?: string;
  cidr?: string;
  routeInfo?: string;
  securityRule?: string;
  iamPermission?: string;
  /** Explicitly simulated latency in ms */
  simulatedLatencyMs: number;
  packetSample: string;
  status: 'normal' | 'active' | 'warning' | 'error';
  labelZh?: string;
  labelEn?: string;
}

export interface PlatformSceneBlueprint {
  platform: CloudPlatform;
  titleZh: string;
  titleEn: string;
  descriptionZh: string;
  descriptionEn: string;
  defaultCamera: { position: Vec3; target: Vec3 };
  nodes: SceneNodeSpec[];
  connections: SceneConnectionSpec[];
}

export interface SavedCameraPreset {
  id: string;
  name: string;
  platform: CloudPlatform;
  position: Vec3;
  target: Vec3;
  createdAt: string;
}

export type CameraViewPreset = 'isometric' | 'top' | 'front' | 'side';
