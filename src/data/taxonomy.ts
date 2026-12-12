import type {
  ArchitecturePlane,
  CloudLayerId,
  CloudPlatform,
  CrossCuttingCapability,
  OsiLayer,
  ResourceModelType,
  TcpIpLayer,
} from '@/types/cloud';
import type { ConnectionRelationType } from '@/types/scene';

export interface PlatformMeta {
  id: CloudPlatform;
  shortName: string;
  nameEn: string;
  nameZh: string;
  accentColor: string;
  badgeBg: string;
  descriptionZh: string;
  descriptionEn: string;
}

export const PLATFORMS: PlatformMeta[] = [
  {
    id: 'aws',
    shortName: 'AWS',
    nameEn: 'Amazon Web Services',
    nameZh: 'AWS 亚马逊云',
    accentColor: '#ff9900',
    badgeBg: 'rgba(255, 153, 0, 0.16)',
    descriptionZh: '区域级VPC跨可用区网络、EC2/EKS/Lambda计算、S3/RDS/DynamoDB数据与IAM/KMS治理体系',
    descriptionEn: 'Regional VPC spanning AZs, EC2/EKS/Lambda compute, S3/RDS/DynamoDB data, and IAM/KMS governance',
  },
  {
    id: 'azure',
    shortName: 'Azure',
    nameEn: 'Microsoft Azure',
    nameZh: 'Microsoft Azure 微软云',
    accentColor: '#0078d4',
    badgeBg: 'rgba(0, 120, 212, 0.18)',
    descriptionZh: 'VNet网络隔离、AKS/Functions/VM、Cosmos DB/Blob/SQL、Entra ID与ExpressRoute混合云',
    descriptionEn: 'VNet isolation, AKS/Functions/VM, Cosmos DB/Blob/SQL, Entra ID, and ExpressRoute hybrid cloud',
  },
  {
    id: 'gcp',
    shortName: 'GCP',
    nameEn: 'Google Cloud Platform',
    nameZh: 'GCP 谷歌云',
    accentColor: '#34a853',
    badgeBg: 'rgba(52, 168, 83, 0.16)',
    descriptionZh: '全球级VPC与Anycast负载均衡、GKE/Cloud Run/Compute Engine、BigQuery/Spanner与Vertex AI',
    descriptionEn: 'Global VPC & Anycast load balancing, GKE/Cloud Run/Compute Engine, BigQuery/Spanner, and Vertex AI',
  },
  {
    id: 'oci',
    shortName: 'OCI',
    nameEn: 'Oracle Cloud Infrastructure',
    nameZh: 'OCI 甲骨文云',
    accentColor: '#f80000',
    badgeBg: 'rgba(248, 0, 0, 0.15)',
    descriptionZh: 'Off-Box虚拟化裸金属、VCN/DRG/FastConnect、OKE容器集群与Autonomous Database',
    descriptionEn: 'Off-Box virtualized bare metal, VCN/DRG/FastConnect, OKE Kubernetes, and Autonomous Database',
  },
  {
    id: 'kubernetes',
    shortName: 'K8s',
    nameEn: 'Kubernetes',
    nameZh: 'Kubernetes 云原生编排',
    accentColor: '#326ce5',
    badgeBg: 'rgba(50, 108, 229, 0.18)',
    descriptionZh: '控制平面API Server/etcd/Scheduler与工作节点kubelet/CNI/CSI/Pod/Service/Ingress/RBAC',
    descriptionEn: 'Control plane API Server/etcd/Scheduler and worker Node kubelet/CNI/CSI/Pod/Service/Ingress/RBAC',
  },
  {
    id: 'multi-cloud',
    shortName: 'Multi-Cloud',
    nameEn: 'Multi-Cloud & Interconnect',
    nameZh: 'Multi-Cloud 跨云架构',
    accentColor: '#a855f7',
    badgeBg: 'rgba(168, 85, 247, 0.18)',
    descriptionZh: 'AWS Direct Connect + DXGW ↔ 运营商骨干网 ↔ OCI FastConnect + DRG跨云BGP专线与统一观测',
    descriptionEn: 'AWS Direct Connect + DXGW <-> Carrier Backbone <-> OCI FastConnect + DRG BGP interconnect & unified telemetry',
  },
];

export interface CloudLayerMeta {
  id: CloudLayerId;
  nameZh: string;
  nameEn: string;
  color: string;
  yOffset: number;
  descZh: string;
  descEn: string;
}

/** 12 Cloud Computing Functional Architecture Layers (Section 7) */
export const CLOUD_LAYERS: CloudLayerMeta[] = [
  { id: 1, nameZh: '1. 全球基础设施层', nameEn: '1. Global Infrastructure', color: '#38bdf8', yOffset: -6, descZh: 'Region、边缘站点、骨干光纤、海底光缆与Anycast DNS', descEn: 'Regions, edge PoPs, global backbone fiber, and Anycast DNS' },
  { id: 2, nameZh: '2. 数据中心与可用区层', nameEn: '2. Data Centers & AZs', color: '#0ea5e9', yOffset: -4.5, descZh: '独立电力/冷却/网络的物理可用区与容错域(FD)', descEn: 'Isolated physical Availability Zones and Fault Domains' },
  { id: 3, nameZh: '3. 物理硬件层', nameEn: '3. Physical Hardware', color: '#64748b', yOffset: -3.2, descZh: '裸金属服务器、GPU/TPU、NVMe存储阵列、物理交换机与专线端口', descEn: 'Bare metal servers, GPUs/TPUs, NVMe arrays, switches, and physical ports' },
  { id: 4, nameZh: '4. 虚拟化层', nameEn: '4. Virtualization', color: '#6366f1', yOffset: -2, descZh: 'Nitro/Off-Box硬件卸载虚拟化、Hypervisor、虚拟网卡与虚拟交换机', descEn: 'Nitro/Off-Box hardware-offloaded virtualization, Hypervisors, vNICs' },
  { id: 5, nameZh: '5. 网络与连接层', nameEn: '5. Networking & Connectivity', color: '#14b8a6', yOffset: 0, descZh: 'VPC/VNet/VCN、子网、路由表、NAT、LB、VPN、Direct Connect/FastConnect', descEn: 'VPC/VNet/VCN, subnets, route tables, NAT, LBs, VPN, dedicated interconnects' },
  { id: 6, nameZh: '6. 计算层', nameEn: '6. Compute', color: '#f59e0b', yOffset: 2.2, descZh: '虚拟机、自动扩缩容、无服务器函数与弹性计算实例', descEn: 'Virtual machines, auto scaling groups, and serverless functions' },
  { id: 7, nameZh: '7. 存储层', nameEn: '7. Storage', color: '#22c55e', yOffset: 4.0, descZh: '对象存储、块存储、分布式文件存储与归档存储', descEn: 'Object storage, block volumes, distributed file systems, and archival' },
  { id: 8, nameZh: '8. 数据库层', nameEn: '8. Databases', color: '#3b82f6', yOffset: 5.6, descZh: '关系型数据库、NoSQL、内存缓存、图数据库与向量数据库', descEn: 'Relational DBs, NoSQL, in-memory caches, graph and vector databases' },
  { id: 9, nameZh: '9. 容器与编排层', nameEn: '9. Containers & Orchestration', color: '#2563eb', yOffset: 7.4, descZh: 'Kubernetes控制面、Node、Pod、Container、CNI/CSI与Service Mesh', descEn: 'Kubernetes control plane, Nodes, Pods, Containers, CNI/CSI, Service Mesh' },
  { id: 10, nameZh: '10. 应用集成与API层', nameEn: '10. App Integration & API', color: '#ec4899', yOffset: 9.2, descZh: 'API网关、消息队列、发布订阅、事件总线与工作流编排', descEn: 'API Gateways, message queues, pub/sub, event buses, and workflows' },
  { id: 11, nameZh: '11. AI与数据分析层', nameEn: '11. AI & Data Analytics', color: '#a855f7', yOffset: 11.0, descZh: '大模型托管、RAG向量检索、AI Agent、数据仓库与流式处理', descEn: 'Foundation model hosting, RAG vector retrieval, AI Agents, data warehouses' },
  { id: 12, nameZh: '12. 业务应用层', nameEn: '12. Business Applications', color: '#f43f5e', yOffset: 12.8, descZh: '面向终端用户的SaaS门户、企业业务系统与跨云监控平台', descEn: 'End-user SaaS portals, enterprise workloads, and unified monitoring apps' },
];

export interface CrossCuttingMeta {
  id: CrossCuttingCapability;
  nameZh: string;
  nameEn: string;
  color: string;
  descZh: string;
  descEn: string;
}

/** Independent Cross-Cutting Capabilities (NOT mixed into the 12 functional layers) */
export const CROSS_CUTTING_CAPABILITIES: CrossCuttingMeta[] = [
  { id: 'iam', nameZh: 'IAM身份认证与授权', nameEn: 'IAM & Identity Governance', color: '#ef4444', descZh: '身份联邦、STS临时凭证、RBAC/ABAC最小权限策略', descEn: 'Identity federation, STS short-lived tokens, RBAC/ABAC least privilege' },
  { id: 'network-security', nameZh: '网络安全', nameEn: 'Network Security', color: '#f97316', descZh: 'Security Group、NACL、WAF、DDoS防护、NetworkPolicy与零信任', descEn: 'Security Groups, NACLs, WAF, DDoS shield, NetworkPolicy & zero-trust' },
  { id: 'data-security', nameZh: '数据安全', nameEn: 'Data Security & KMS', color: '#eab308', descZh: 'KMS密钥托管、静态/传输TLS加密、Secret管理与数据脱敏', descEn: 'KMS key lifecycle, encryption at rest/TLS in transit, secrets management' },
  { id: 'observability', nameZh: '监控与可观测性', nameEn: 'Observability & Telemetry', color: '#06b6d4', descZh: 'Metrics指标、Logs日志、Distributed Tracing、SNMP/Syslog与告警', descEn: 'Metrics, structured logs, distributed traces, SNMP/Syslog & alerting' },
  { id: 'devops-iac', nameZh: 'DevOps与IaC', nameEn: 'DevOps & IaC', color: '#8b5cf6', descZh: 'Terraform声明式编排、CI/CD流水线、GitOps与不可变基础设施', descEn: 'Terraform declarative IaC, CI/CD pipelines, GitOps & immutable infra' },
  { id: 'cost-management', nameZh: '成本管理', nameEn: 'FinOps & Cost Management', color: '#10b981', descZh: '资源标签分账、Spot/预留实例、NAT流量优化与预算告警', descEn: 'Tag allocation, Spot/Reserved capacity, egress optimization & budgets' },
  { id: 'ha-dr', nameZh: '高可用与灾难恢复', nameEn: 'High Availability & DR', color: '#3b82f6', descZh: '多AZ冗余、跨Region复制、RPO/RTO演练与自动故障转移', descEn: 'Multi-AZ redundancy, cross-Region replication, RPO/RTO & auto failover' },
  { id: 'compliance-governance', nameZh: '合规与治理', nameEn: 'Compliance & Governance', color: '#64748b', descZh: '审计日志、组织策略SCP/Compartment、配置合规基线', descEn: 'Audit trails, Organization SCPs/Compartments, and policy guardrails' },
];

export const OSI_LAYERS: { id: OsiLayer; nameZh: string; nameEn: string; examples: string }[] = [
  { id: 7, nameZh: 'L7 应用层', nameEn: 'L7 Application', examples: 'HTTP/3, gRPC, DNS, TLS/HTTPS, SNMP, Syslog' },
  { id: 6, nameZh: 'L6 表示层', nameEn: 'L6 Presentation', examples: 'TLS/SSL Encryption, JSON, Protobuf, Base64' },
  { id: 5, nameZh: 'L5 会话层', nameEn: 'L5 Session', examples: 'TLS Session Resumption, RPC Sessions, Sticky Sessions' },
  { id: 4, nameZh: 'L4 传输层', nameEn: 'L4 Transport', examples: 'TCP, UDP, QUIC, NLB, Security Group Port Filtering' },
  { id: 3, nameZh: 'L3 网络层', nameEn: 'L3 Network', examples: 'IPv4/IPv6, CIDR, BGP, Route Table, NAT, IPSec, VPC Routing' },
  { id: 2, nameZh: 'L2 数据链路层', nameEn: 'L2 Data Link', examples: 'Ethernet, 802.1Q VLAN, ARP, VXLAN/Geneve Encapsulation' },
  { id: 1, nameZh: 'L1 物理层', nameEn: 'L1 Physical', examples: 'Single-Mode Fiber, 10G/100G Direct Connect / FastConnect Ports' },
];

export const TCP_IP_LAYERS: { id: TcpIpLayer; nameZh: string; nameEn: string; osiMap: OsiLayer[] }[] = [
  { id: 'application', nameZh: '应用层 (Application)', nameEn: 'Application Layer', osiMap: [5, 6, 7] },
  { id: 'transport', nameZh: '传输层 (Transport)', nameEn: 'Transport Layer', osiMap: [4] },
  { id: 'internet', nameZh: '网际层 (Internet)', nameEn: 'Internet Layer', osiMap: [3] },
  { id: 'link', nameZh: '网络接口层 (Link)', nameEn: 'Link / Physical Layer', osiMap: [1, 2] },
];

export const ARCHITECTURE_PLANES: { id: ArchitecturePlane; nameZh: string; nameEn: string; descZh: string; descEn: string }[] = [
  { id: 'management', nameZh: '管理平面 (Management Plane)', nameEn: 'Management Plane', descZh: '资源创建、IAM策略、Terraform/CLI API调用与审计治理', descEn: 'Resource provisioning, IAM policies, Terraform/CLI APIs & governance' },
  { id: 'control', nameZh: '控制平面 (Control Plane)', nameEn: 'Control Plane', descZh: '路由计算(BGP/SDN)、K8s调度器、服务发现与健康状态协调', descEn: 'Routing (BGP/SDN), K8s scheduling, service discovery & reconciliation' },
  { id: 'data', nameZh: '数据平面 (Data Plane)', nameEn: 'Data Plane', descZh: '实际业务流量转发、负载均衡数据包处理、磁盘与数据库读写', descEn: 'Live workload traffic forwarding, packet processing, storage & DB I/O' },
];

export const CONNECTION_RELATION_META: Record<
  ConnectionRelationType,
  { labelZh: string; labelEn: string; color: string }
> = {
  network: { labelZh: '网络连接', labelEn: 'Network Link', color: '#38bdf8' },
  routing: { labelZh: '路由关系', labelEn: 'Routing Path', color: '#2dd4bf' },
  dependency: { labelZh: '资源依赖', labelEn: 'Dependency', color: '#94a3b8' },
  iam: { labelZh: '权限授权', labelEn: 'IAM AuthZ', color: '#f87171' },
  api: { labelZh: 'API请求', labelEn: 'API Request', color: '#f472b6' },
  'data-transfer': { labelZh: '数据传输', labelEn: 'Data Transfer', color: '#4ade80' },
  'db-access': { labelZh: '数据库存取', labelEn: 'DB Access', color: '#60a5fa' },
  messaging: { labelZh: '消息发送', labelEn: 'Messaging', color: '#fbbf24' },
  'event-trigger': { labelZh: '事件触发', labelEn: 'Event Trigger', color: '#c084fc' },
  logging: { labelZh: '日志采集', labelEn: 'Log Ingestion', color: '#a3e635' },
  monitoring: { labelZh: '监控指标', labelEn: 'Telemetry/Metrics', color: '#22d3ee' },
  'control-plane': { labelZh: '控制平面指令', labelEn: 'Control Plane', color: '#818cf8' },
};

export const MODEL_TYPE_VISUALS: Record<
  ResourceModelType,
  { color: string; shortCode: string; labelZh: string; labelEn: string }
> = {
  region: { color: '#0284c7', shortCode: 'REG', labelZh: '区域 Region', labelEn: 'Region' },
  az: { color: '#0ea5e9', shortCode: 'AZ', labelZh: '可用区 AZ', labelEn: 'Availability Zone' },
  vpc: { color: '#14b8a6', shortCode: 'VPC', labelZh: '虚拟私有云', labelEn: 'VPC / VNet / VCN' },
  subnet: { color: '#0d9488', shortCode: 'SUB', labelZh: '子网 Subnet', labelEn: 'Subnet' },
  router: { color: '#06b6d4', shortCode: 'RTR', labelZh: '路由器', labelEn: 'Router' },
  gateway: { color: '#0891b2', shortCode: 'GW', labelZh: '网关', labelEn: 'Gateway' },
  'load-balancer': { color: '#8b5cf6', shortCode: 'LB', labelZh: '负载均衡', labelEn: 'Load Balancer' },
  firewall: { color: '#ef4444', shortCode: 'FW', labelZh: '防火墙/安全组', labelEn: 'Firewall / SG' },
  vm: { color: '#f59e0b', shortCode: 'VM', labelZh: '虚拟机', labelEn: 'Virtual Machine' },
  serverless: { color: '#f97316', shortCode: 'FN', labelZh: '无服务器函数', labelEn: 'Serverless Function' },
  database: { color: '#3b82f6', shortCode: 'DB', labelZh: '数据库', labelEn: 'Database' },
  'object-storage': { color: '#22c55e', shortCode: 'OBJ', labelZh: '对象存储', labelEn: 'Object Storage' },
  'block-storage': { color: '#16a34a', shortCode: 'BLK', labelZh: '块存储', labelEn: 'Block Storage' },
  'file-storage': { color: '#15803d', shortCode: 'FS', labelZh: '文件存储', labelEn: 'File Storage' },
  'api-gateway': { color: '#ec4899', shortCode: 'API', labelZh: 'API网关', labelEn: 'API Gateway' },
  'message-queue': { color: '#eab308', shortCode: 'MQ', labelZh: '消息队列', labelEn: 'Message Queue' },
  'k8s-cluster': { color: '#2563eb', shortCode: 'K8S', labelZh: 'K8s集群', labelEn: 'K8s Cluster' },
  'k8s-node': { color: '#3b82f6', shortCode: 'NOD', labelZh: 'K8s节点', labelEn: 'K8s Node' },
  'k8s-pod': { color: '#60a5fa', shortCode: 'POD', labelZh: 'K8s Pod', labelEn: 'K8s Pod' },
  'k8s-container': { color: '#93c5fd', shortCode: 'CTR', labelZh: '容器', labelEn: 'Container' },
  iam: { color: '#dc2626', shortCode: 'IAM', labelZh: '身份权限', labelEn: 'IAM / Identity' },
  monitoring: { color: '#06b6d4', shortCode: 'MON', labelZh: '监控可观测', labelEn: 'Monitoring' },
  dns: { color: '#38bdf8', shortCode: 'DNS', labelZh: '域名解析', labelEn: 'DNS' },
  'ai-service': { color: '#a855f7', shortCode: 'AI', labelZh: 'AI与智能体', labelEn: 'AI & Agent' },
  carrier: { color: '#64748b', shortCode: 'ISP', labelZh: '运营商专线', labelEn: 'Carrier Network' },
};
