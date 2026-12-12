export type CloudPlatform = 'aws' | 'azure' | 'gcp' | 'oci' | 'kubernetes' | 'multi-cloud';

export type LanguageCode = 'zh' | 'en' | 'ja';

export type LearningMode = 'explore' | 'simulation' | 'fault' | 'compare' | 'course';

export type QualityPreset = 'low' | 'medium' | 'high';

export type ThemeMode = 'dark' | 'light';

export type ServiceModel =
  | 'IaaS'
  | 'PaaS'
  | 'SaaS'
  | 'FaaS'
  | 'CaaS'
  | 'ControlPlane'
  | 'NetworkInfrastructure'
  | 'SecurityGovernance';

/** 12 Functional Cloud Architecture Layers (Section 7) */
export type CloudLayerId =
  | 1  // Global Infrastructure
  | 2  // Data Center & Availability Zones
  | 3  // Physical Hardware
  | 4  // Virtualization
  | 5  // Networking & Connectivity
  | 6  // Compute
  | 7  // Storage
  | 8  // Databases
  | 9  // Containers & Orchestration
  | 10 // Application Integration & API
  | 11 // AI & Data Analytics
  | 12; // Business Applications

/** Cross-cutting capabilities displayed independently from the 12 layers */
export type CrossCuttingCapability =
  | 'iam'
  | 'network-security'
  | 'data-security'
  | 'observability'
  | 'devops-iac'
  | 'cost-management'
  | 'ha-dr'
  | 'compliance-governance';

/** Orthogonal observation dimensions */
export type ObservationDimension =
  | 'cloud-layers'
  | 'osi-7'
  | 'tcp-ip'
  | 'planes'
  | 'security-domains';

export type OsiLayer = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type TcpIpLayer = 'link' | 'internet' | 'transport' | 'application';
export type ArchitecturePlane = 'management' | 'control' | 'data';

export type ResourceModelType =
  | 'region'
  | 'az'
  | 'vpc'
  | 'subnet'
  | 'router'
  | 'gateway'
  | 'load-balancer'
  | 'firewall'
  | 'vm'
  | 'serverless'
  | 'database'
  | 'object-storage'
  | 'block-storage'
  | 'file-storage'
  | 'api-gateway'
  | 'message-queue'
  | 'k8s-cluster'
  | 'k8s-node'
  | 'k8s-pod'
  | 'k8s-container'
  | 'iam'
  | 'monitoring'
  | 'dns'
  | 'ai-service'
  | 'carrier';

export interface BilingualText {
  zh: string;
  en: string;
}

export interface CodeExample {
  code: string;
  preconditionsZh: string;
  preconditionsEn: string;
  costNoteZh: string;
  costNoteEn: string;
}

export interface TroubleshootingItem {
  symptomZh: string;
  symptomEn: string;
  causeZh: string;
  causeEn: string;
  fixZh: string;
  fixEn: string;
}

export interface InterviewQuestion {
  questionZh: string;
  questionEn: string;
  answerZh: string;
  answerEn: string;
}

export interface MultiCloudEquivalents {
  aws?: string;
  azure?: string;
  gcp?: string;
  oci?: string;
  kubernetes?: string;
}

export interface CloudServiceKnowledge {
  id: string;
  platform: CloudPlatform;
  nameEn: string;
  nameZh: string;
  nameJa: string;
  category: string;
  modelType: ResourceModelType;
  layer: CloudLayerId;
  crossCutting: CrossCuttingCapability[];
  osiLayers: OsiLayer[];
  tcpIpLayers: TcpIpLayer[];
  planes: ArchitecturePlane[];
  serviceModel: ServiceModel;
  definition: BilingualText;
  workingPrinciple: BilingualText;
  internalStructure: BilingualText;
  keyFeatures: { zh: string[]; en: string[] };
  useCases: { zh: string[]; en: string[] };
  dependencies: string[];
  relatedServices: string[];
  networkProtocols: string[];
  securityPermissions: BilingualText;
  configParameters: { name: string; example: string; descZh: string; descEn: string }[];
  highAvailability: BilingualText;
  commonErrors: { zh: string[]; en: string[] };
  troubleshooting: TroubleshootingItem[];
  terraformExample: CodeExample;
  cliExample: CodeExample;
  multiCloudMapping: MultiCloudEquivalents;
  interviewQuestions: InterviewQuestion[];
  speechZh: string;
  speechEn: string;
  speechJa: string;
  officialDocsUrl: string;
  verifiedDate: string;
}

export interface CourseChapter {
  id: string;
  platform: CloudPlatform;
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  summaryEn: string;
  difficulty: 'intermediate' | 'advanced' | 'architect';
  estimatedMinutes: number;
  serviceIds: string[];
  scenarioIds: string[];
  objectivesZh: string[];
  objectivesEn: string[];
}
