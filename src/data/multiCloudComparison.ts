export interface MultiCloudComparisonRow {
  domainZh: string;
  domainEn: string;
  capabilityZh: string;
  capabilityEn: string;
  aws?: string;
  azure?: string;
  gcp?: string;
  oci?: string;
  kubernetes?: string;
  architectNoteZh: string;
  architectNoteEn: string;
}

export const MULTI_CLOUD_COMPARISON_MATRIX: MultiCloudComparisonRow[] = [
  {
    domainZh: '全球基础设施', domainEn: 'Global Infrastructure',
    capabilityZh: '区域与物理故障隔离域', capabilityEn: 'Region & Physical Fault Domains',
    aws: 'aws-region', azure: 'azure-region', gcp: 'gcp-region', oci: 'oci-region',
    architectNoteZh: 'AWS/Azure/GCP使用多AZ；OCI单AD区域也具备3个独立机架/电力Fault Domains。',
    architectNoteEn: 'AWS/Azure/GCP isolate via AZs; OCI adds 3 hardware Fault Domains inside every AD.',
  },
  {
    domainZh: '虚拟私有网络', domainEn: 'Virtual Networking',
    capabilityZh: '软件定义虚拟网络 (VPC/VNet/VCN)', capabilityEn: 'SDN Virtual Network',
    aws: 'aws-vpc', azure: 'azure-vnet', gcp: 'gcp-vpc', oci: 'oci-vcn',
    architectNoteZh: 'AWS VPC、Azure VNet与OCI VCN均为区域级跨AZ；唯独GCP VPC是全球级(Global)资源。',
    architectNoteEn: 'AWS VPC, Azure VNet, and OCI VCN are Regional across AZs; GCP VPC is uniquely Global.',
  },
  {
    domainZh: '子网划分', domainEn: 'Subnets',
    capabilityZh: '子网与可用区绑定关系', capabilityEn: 'Subnet Scope',
    aws: 'aws-subnet', azure: 'azure-subnet', gcp: 'gcp-subnet', oci: 'oci-subnet',
    architectNoteZh: 'AWS子网严格绑定单AZ；Azure/GCP/OCI子网均默认跨整个Region全部AZ/AD。',
    architectNoteEn: 'AWS subnets pin to a single AZ; Azure, GCP, and OCI subnets span all AZs regionally.',
  },
  {
    domainZh: '私有出网', domainEn: 'Outbound NAT',
    capabilityZh: '托管出站 NAT 网关', capabilityEn: 'Managed Outbound NAT',
    aws: 'aws-nat-gateway', azure: 'azure-nat-gateway', gcp: 'gcp-cloud-nat', oci: 'oci-nat-gateway',
    architectNoteZh: 'AWS需每AZ部署且按时/按GB收费；GCP软件定义分布式；OCI VCN级区域高可用且完全免费。',
    architectNoteEn: 'AWS NAT is zonal and metered; GCP Cloud NAT is software-distributed; OCI NAT Gateway is Regional and free.',
  },
  {
    domainZh: '中心路由与专线汇聚', domainEn: 'Hub Routing',
    capabilityZh: '多VPC中转与BGP动态路由', capabilityEn: 'Hub Router / BGP Control',
    aws: 'aws-transit-gateway', azure: 'azure-vpn-gateway', gcp: 'gcp-cloud-router', oci: 'oci-drg',
    architectNoteZh: 'AWS TGW按附件小时+流量计费；GCP Cloud Router纯控制面免费；OCI DRG v2集TGW+VGW且完全免费。',
    architectNoteEn: 'AWS TGW bills per attachment/GB; GCP Cloud Router is free control-plane; OCI DRG v2 is a free hub.',
  },
  {
    domainZh: '物理专线', domainEn: 'Dedicated Fiber',
    capabilityZh: '绕开公网的企业物理专线', capabilityEn: 'Private Fiber Interconnect',
    aws: 'aws-direct-connect', azure: 'azure-expressroute', gcp: 'gcp-cloud-interconnect', oci: 'oci-fastconnect',
    architectNoteZh: 'Azure单电路自带双物理冗余；OCI FastConnect无按GB出站流量费，是跨云流量成本利器。',
    architectNoteEn: 'Azure ExpressRoute bundles dual links; OCI FastConnect charges $0/GB egress.',
  },
  {
    domainZh: '加密隧道', domainEn: 'IPSec VPN',
    capabilityZh: '站点到站点 IPSec IKEv2 VPN', capabilityEn: 'Site-to-Site IPSec VPN',
    aws: 'aws-site-to-site-vpn', azure: 'azure-vpn-gateway', gcp: 'gcp-cloud-vpn', oci: 'oci-drg',
    architectNoteZh: 'GCP HA VPN双接口强制BGP享99.99% SLA；OCI IPSec VPN免费；AWS双隧道搭配TGW支持ECMP。',
    architectNoteEn: 'GCP HA VPN offers 99.99% SLA; OCI IPSec is free; AWS supports ECMP over TGW.',
  },
  {
    domainZh: '虚拟防火墙', domainEn: 'Virtual Firewall',
    capabilityZh: '网卡/子网有状态访问控制', capabilityEn: 'Stateful L3/L4 Micro-Segmentation',
    aws: 'aws-security-group', azure: 'azure-nsg', gcp: 'gcp-vpc-firewall', oci: 'oci-nsg', kubernetes: 'k8s-network-policy',
    architectNoteZh: 'AWS SG仅Allow无优先级；Azure/GCP支持Allow+Deny与Priority；GCP可绑定IAM Service Account；OCI需同时查OS firewalld。',
    architectNoteEn: 'AWS SG is allow-only; Azure/GCP support priority Allow/Deny; GCP targets Service Accounts; OCI pairs NSGs with guest firewalld.',
  },
  {
    domainZh: '七层负载均衡', domainEn: 'L7 Load Balancing',
    capabilityZh: 'HTTP/HTTPS/gRPC 应用均衡', capabilityEn: 'Application Load Balancing',
    aws: 'aws-alb', azure: 'azure-app-gateway', gcp: 'gcp-cloud-lb', oci: 'oci-load-balancer', kubernetes: 'k8s-ingress',
    architectNoteZh: 'GCP单一全球Anycast IP横跨多Region；Azure AppGW与OCI Flexible LB原生集成WAF。',
    architectNoteEn: 'GCP uses a single global Anycast IP across Regions; Azure AppGW & OCI LB integrate WAF natively.',
  },
  {
    domainZh: '四层负载均衡', domainEn: 'L4 Load Balancing',
    capabilityZh: '超低延迟 TCP/UDP 四层均衡', capabilityEn: 'L4 TCP/UDP Load Balancing',
    aws: 'aws-nlb', azure: 'azure-load-balancer', gcp: 'gcp-cloud-lb', oci: 'oci-load-balancer', kubernetes: 'k8s-service',
    architectNoteZh: '均支持透传客户端真实源IP；OCI L4 Network Load Balancer完全免费。',
    architectNoteEn: 'All preserve client source IP; OCI L4 Network Load Balancer is 100% free.',
  },
  {
    domainZh: '域名解析', domainEn: 'DNS',
    capabilityZh: '全球 Anycast 权威与私有 DNS', capabilityEn: 'Global & Private DNS',
    aws: 'aws-route53', azure: 'azure-dns', gcp: 'gcp-cloud-dns', oci: 'oci-vcn', kubernetes: 'k8s-coredns',
    architectNoteZh: 'AWS/Azure/GCP公有DNS均提供100% SLA；GCP混合云转发免ENI小时费；Azure Private DNS是Private Endpoint核心。',
    architectNoteEn: '100% SLA across AWS/Azure/GCP; GCP hybrid forwarding avoids ENI hourly fees; Azure Private DNS anchors Private Endpoints.',
  },
  {
    domainZh: '虚拟计算', domainEn: 'Virtual Compute',
    capabilityZh: '弹性虚拟机与裸金属', capabilityEn: 'VMs & Bare Metal',
    aws: 'aws-ec2', azure: 'azure-vm', gcp: 'gcp-compute-engine', oci: 'oci-compute', kubernetes: 'k8s-node',
    architectNoteZh: 'AWS基于Nitro；GCP独有宿主机Live Migration热迁移与Custom机型；OCI Flex自由配OCPU/RAM且含4核免费ARM。',
    architectNoteEn: 'AWS runs Nitro; GCP features Live Migration & Custom shapes; OCI offers Flex shapes and Off-Box Bare Metal.',
  },
  {
    domainZh: '弹性扩缩', domainEn: 'Autoscaling',
    capabilityZh: '虚拟机自动扩缩与自愈', capabilityEn: 'Managed Fleet Autoscaling',
    aws: 'aws-auto-scaling', azure: 'azure-vmss', gcp: 'gcp-mig', oci: 'oci-compute', kubernetes: 'k8s-hpa',
    architectNoteZh: '均支持跨AZ自愈与滚动刷新；K8s层使用HPA+Karpenter/Cluster Autoscaler双层联动。',
    architectNoteEn: 'All provide Multi-AZ self-healing; Kubernetes pairs HPA for Pods with Karpenter/CA for Nodes.',
  },
  {
    domainZh: '无服务器函数', domainEn: 'Serverless FaaS',
    capabilityZh: '事件驱动按毫秒计费函数', capabilityEn: 'Event-Driven Functions',
    aws: 'aws-lambda', azure: 'azure-functions', gcp: 'gcp-cloud-functions', oci: 'oci-functions',
    architectNoteZh: 'AWS Firecracker生态最全；Azure Durable支持代码状态机；GCP 2nd Gen融合Cloud Run；OCI基于开源Fn直入VCN。',
    architectNoteEn: 'AWS leads ecosystem breadth; Azure adds Durable workflows; GCP runs on Cloud Run; OCI uses open-source Fn in VCN.',
  },
  {
    domainZh: '托管 Kubernetes', domainEn: 'Managed Kubernetes',
    capabilityZh: 'CNCF 认证托管 K8s 平台', capabilityEn: 'Managed K8s Engine',
    aws: 'aws-eks', azure: 'azure-aks', gcp: 'gcp-gke', oci: 'oci-oke', kubernetes: 'k8s-cluster',
    architectNoteZh: 'EKS/OKE支持原生VPC/VCN Pod IP；AKS/GKE强推Cilium eBPF；GKE Autopilot与OKE Virtual Nodes提供无服务器Pod体验。',
    architectNoteEn: 'EKS/OKE offer native VPC/VCN Pod IPs; AKS/GKE highlight Cilium eBPF; GKE Autopilot & OKE Virtual Nodes abstract nodes.',
  },
  {
    domainZh: '对象存储', domainEn: 'Object Storage',
    capabilityZh: '11个9持久性非结构化存储', capabilityEn: 'Durable Object Storage',
    aws: 'aws-s3', azure: 'azure-blob-storage', gcp: 'gcp-cloud-storage', oci: 'oci-object-storage',
    architectNoteZh: 'GCS Archive支持即时毫秒读取免解冻；OCI原生提供S3兼容API与10TB免费公网出站。',
    architectNoteEn: 'GCS Archive reads instantaneously without restore delays; OCI offers S3 Compatibility API and 10 TB free egress.',
  },
  {
    domainZh: '块存储', domainEn: 'Block Storage',
    capabilityZh: '持久化高速网络块磁盘', capabilityEn: 'Persistent Block Volumes',
    aws: 'aws-ebs', azure: 'azure-managed-disks', gcp: 'gcp-persistent-disk', oci: 'oci-block-volume', kubernetes: 'k8s-pv-pvc',
    architectNoteZh: 'Azure ZRS与GCP Regional PD支持跨AZ块级同步复制；OCI支持VPU自动性能调优且底价极低。',
    architectNoteEn: 'Azure ZRS & GCP Regional PD replicate synchronously across zones; OCI Auto-Tuning scales VPUs dynamically.',
  },
  {
    domainZh: '共享文件存储', domainEn: 'Shared File Storage',
    capabilityZh: '多节点并发读写 NFS/SMB', capabilityEn: 'Shared POSIX / SMB Storage',
    aws: 'aws-efs', azure: 'azure-files', gcp: 'gcp-filestore', oci: 'oci-file-storage', kubernetes: 'k8s-pv-pvc',
    architectNoteZh: 'AWS EFS/OCI FSS按实际写入字节计费；Azure Files同时原生支持SMB与NFSv4.1；GCP Filestore最小1TB但支持Multishare。',
    architectNoteEn: 'EFS & OCI FSS bill strictly by used bytes; Azure Files supports both SMB & NFSv4.1; Filestore offers GKE Multishare.',
  },
  {
    domainZh: '关系型数据库', domainEn: 'Relational Databases',
    capabilityZh: '托管 SQL 与云原生关系库', capabilityEn: 'Managed Relational & Cloud-Native SQL',
    aws: 'aws-aurora', azure: 'azure-sql', gcp: 'gcp-spanner', oci: 'oci-autonomous-db',
    architectNoteZh: 'AWS Aurora 3AZ-6副本；GCP Spanner原子钟全球强一致ACID；OCI Autonomous DB自动驾驶+23ai向量融合。',
    architectNoteEn: 'Aurora uses 3-AZ 6-copy storage; Spanner provides TrueTime global ACID; Autonomous DB self-tunes with 23ai vector search.',
  },
  {
    domainZh: 'NoSQL 与多模库', domainEn: 'NoSQL & Distributed',
    capabilityZh: '低延迟分布式键值/文档库', capabilityEn: 'Serverless NoSQL',
    aws: 'aws-dynamodb', azure: 'azure-cosmos-db', gcp: 'gcp-spanner', oci: 'oci-autonomous-db',
    architectNoteZh: 'DynamoDB与Lambda绝配毫秒响应；Cosmos DB提供5级一致性模型与全球多主写入。',
    architectNoteEn: 'DynamoDB excels with stateless Lambda; Cosmos DB adds 5 tunable consistency levels and DiskANN vectors.',
  },
  {
    domainZh: 'API 网关', domainEn: 'API Gateway',
    capabilityZh: '认证、限流与路由统一入口', capabilityEn: 'Managed API Front Door',
    aws: 'aws-api-gateway', azure: 'azure-api-management', gcp: 'gcp-apigee', oci: 'oci-api-gateway',
    architectNoteZh: 'AWS HTTP API与OCI API GW低成本按量计费；Azure APIM与GCP Apigee提供企业全生命周期治理与LLM Token限流。',
    architectNoteEn: 'AWS & OCI offer lightweight pay-per-call gateways; Azure APIM & Apigee deliver enterprise lifecycle & AI gateway policies.',
  },
  {
    domainZh: '消息与事件流', domainEn: 'Messaging & Streaming',
    capabilityZh: '异步解耦队列与发布订阅', capabilityEn: 'Queues, Pub/Sub & Streams',
    aws: 'aws-sqs', azure: 'azure-service-bus', gcp: 'gcp-pubsub', oci: 'oci-streaming',
    architectNoteZh: 'AWS拆分为SQS/SNS/EventBridge/Kinesis各司其职；Azure Service Bus合Queue+Topic；GCP Pub/Sub全球统一；OCI Streaming原生兼容Kafka。',
    architectNoteEn: 'AWS separates SQS/SNS/EventBridge/Kinesis; Service Bus unites Queue+Topic; Pub/Sub is global; OCI Streaming is Kafka-native.',
  },
  {
    domainZh: '身份与权限', domainEn: 'Identity & IAM',
    capabilityZh: '统一身份认证与最小权限', capabilityEn: 'IAM & Workload Identity',
    aws: 'aws-iam', azure: 'azure-entra-id', gcp: 'gcp-iam', oci: 'oci-iam', kubernetes: 'k8s-rbac',
    architectNoteZh: '四大云现代铁律一致：彻底淘汰静态AK/SK和JSON私钥，全面使用OIDC Workload Identity / Instance Principal短期令牌。',
    architectNoteEn: 'Universal best practice across all 4 clouds + K8s: banish static keys in favor of OIDC Workload Identity and short-lived tokens.',
  },
  {
    domainZh: '密钥与加密', domainEn: 'KMS & Vault',
    capabilityZh: 'HSM 密钥管理与凭据轮转', capabilityEn: 'HSM KMS & Secrets Vault',
    aws: 'aws-kms', azure: 'azure-key-vault', gcp: 'gcp-cloud-kms', oci: 'oci-vault', kubernetes: 'k8s-secret',
    architectNoteZh: 'Azure Key Vault与OCI Vault单服务整合KMS与Secrets；AWS细分为KMS + Secrets Manager + ACM。',
    architectNoteEn: 'Azure Key Vault & OCI Vault consolidate KMS + Secrets; AWS splits KMS, Secrets Manager, and ACM.',
  },
  {
    domainZh: 'AI 与可观测性', domainEn: 'GenAI & Observability',
    capabilityZh: '企业 RAG/Agent 与统一监控', capabilityEn: 'GenAI RAG/Agents & Telemetry',
    aws: 'aws-bedrock', azure: 'azure-monitor', gcp: 'gcp-vertex-ai', oci: 'oci-monitoring', kubernetes: 'k8s-daemonset',
    architectNoteZh: 'Bedrock与Vertex AI提供无服务器多模型RAG/Agent护栏；跨云观测统一采用OpenTelemetry + SNMP/Syslog/TCP拨测。',
    architectNoteEn: 'Bedrock & Vertex AI deliver managed RAG/Agent guardrails; OpenTelemetry unifies cross-cloud metrics, logs, and traces.',
  },
];
