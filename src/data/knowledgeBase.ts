import type { CloudPlatform, CloudServiceKnowledge } from '@/types/cloud';

// Load all 173 individual JSON knowledge definitions strictly decoupled from the 3D engine
const awsModules = import.meta.glob<CloudServiceKnowledge>('./aws/*.json', { eager: true, import: 'default' });
const azureModules = import.meta.glob<CloudServiceKnowledge>('./azure/*.json', { eager: true, import: 'default' });
const gcpModules = import.meta.glob<CloudServiceKnowledge>('./gcp/*.json', { eager: true, import: 'default' });
const ociModules = import.meta.glob<CloudServiceKnowledge>('./oci/*.json', { eager: true, import: 'default' });
const k8sModules = import.meta.glob<CloudServiceKnowledge>('./kubernetes/*.json', { eager: true, import: 'default' });
const mcModules = import.meta.glob<CloudServiceKnowledge>('./multi-cloud/*.json', { eager: true, import: 'default' });

const ALL_SERVICES: CloudServiceKnowledge[] = [
  ...Object.values(awsModules),
  ...Object.values(azureModules),
  ...Object.values(gcpModules),
  ...Object.values(ociModules),
  ...Object.values(k8sModules),
  ...Object.values(mcModules),
].sort((a, b) => a.layer - b.layer || a.nameEn.localeCompare(b.nameEn));

const SERVICE_MAP = new Map<string, CloudServiceKnowledge>(ALL_SERVICES.map((s) => [s.id, s]));

export function getAllServices(): CloudServiceKnowledge[] {
  return ALL_SERVICES;
}

export function getServiceById(id: string): CloudServiceKnowledge | undefined {
  return SERVICE_MAP.get(id);
}

export function getServicesByPlatform(platform: CloudPlatform): CloudServiceKnowledge[] {
  return ALL_SERVICES.filter((s) => s.platform === platform);
}

export function searchServices(query: string, platform?: CloudPlatform): CloudServiceKnowledge[] {
  const q = query.trim().toLowerCase();
  const base = platform ? getServicesByPlatform(platform) : ALL_SERVICES;
  if (!q) return base;
  return base.filter(
    (s) =>
      s.id.toLowerCase().includes(q) ||
      s.nameEn.toLowerCase().includes(q) ||
      s.nameZh.toLowerCase().includes(q) ||
      s.nameJa.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.definition.zh.toLowerCase().includes(q) ||
      s.definition.en.toLowerCase().includes(q)
  );
}

export function getServiceCountsByPlatform(): Record<CloudPlatform, number> {
  const counts: Record<CloudPlatform, number> = {
    aws: 0,
    azure: 0,
    gcp: 0,
    oci: 0,
    kubernetes: 0,
    'multi-cloud': 0,
  };
  for (const svc of ALL_SERVICES) {
    counts[svc.platform] = (counts[svc.platform] || 0) + 1;
  }
  return counts;
}
