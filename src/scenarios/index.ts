import type { CloudPlatform } from '@/types/cloud';
import type { SimulationScenario } from '@/types/simulation';
import { NETWORK_AND_SECURITY_SCENARIOS } from './networkAndSecurityScenarios';
import { COMPUTE_AND_MULTICLOUD_SCENARIOS } from './computeAndServerlessScenarios';
import { KUBERNETES_SCENARIOS } from './kubernetesScenarios';

export const ALL_SCENARIOS: SimulationScenario[] = [
  ...NETWORK_AND_SECURITY_SCENARIOS,
  ...COMPUTE_AND_MULTICLOUD_SCENARIOS,
  ...KUBERNETES_SCENARIOS,
].sort((a, b) => a.number - b.number);

export function getScenarioById(id: string): SimulationScenario | undefined {
  return ALL_SCENARIOS.find((s) => s.id === id);
}

export function getScenariosForPlatform(platform: CloudPlatform): SimulationScenario[] {
  const direct = ALL_SCENARIOS.filter((s) => s.platform === platform);
  if (direct.length > 0) return direct;
  // For Azure/GCP/OCI spaces, surface directly comparable architecture scenarios cleanly
  if (platform === 'azure') {
    return ALL_SCENARIOS.filter((s) =>
      ['sc-02-public-private-subnet', 'sc-03-nat-gateway', 'sc-08-dns-resolution', 'sc-09-tls-handshake', 'sc-11-alb-nlb', 'sc-24-k8s-rbac'].includes(s.id)
    );
  }
  if (platform === 'gcp') {
    return ALL_SCENARIOS.filter((s) =>
      ['sc-03-nat-gateway', 'sc-08-dns-resolution', 'sc-11-alb-nlb', 'sc-15-sqs-sns', 'sc-20-k8s-hpa', 'sc-30-rag-ai-agent'].includes(s.id)
    );
  }
  if (platform === 'oci') {
    return ALL_SCENARIOS.filter((s) =>
      ['sc-06-dx-fastconnect', 'sc-28-snmp-syslog-tcpping', 'sc-29-aws-oci-crosscloud', 'sc-23-pv-pvc', 'sc-25-network-policy'].includes(s.id)
    );
  }
  return ALL_SCENARIOS;
}
