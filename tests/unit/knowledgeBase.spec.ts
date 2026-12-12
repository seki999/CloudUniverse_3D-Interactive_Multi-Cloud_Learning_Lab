import { describe, it, expect } from 'vitest';
import {
  getAllServices,
  getServiceById,
  getServiceCountsByPlatform,
  getServicesByPlatform,
  searchServices,
} from '@/data/knowledgeBase';
import { MULTI_CLOUD_COMPARISON_MATRIX } from '@/data/multiCloudComparison';
import { getPlatformBlueprint } from '@/engine/layout/platformBlueprints';
import type { CloudPlatform } from '@/types/cloud';

describe('Cloud Service Knowledge Base (150+ Services)', () => {
  const allServices = getAllServices();

  it('contains at least 150 substantive cloud service knowledge nodes across all 6 platforms', () => {
    expect(allServices.length).toBeGreaterThanOrEqual(150);

    const counts = getServiceCountsByPlatform();
    const platforms: CloudPlatform[] = ['aws', 'azure', 'gcp', 'oci', 'kubernetes', 'multi-cloud'];
    for (const p of platforms) {
      expect(counts[p]).toBeGreaterThanOrEqual(10);
      expect(getServicesByPlatform(p).length).toBe(counts[p]);
    }
  });

  it('enforces complete required schema fields and rejects placeholders or TODOs', () => {
    const uniqueIds = new Set<string>();
    const forbidden = /\b(TODO|TBD|Lorem Ipsum|placeholder text)\b/i;

    for (const svc of allServices) {
      expect(uniqueIds.has(svc.id)).toBe(false);
      uniqueIds.add(svc.id);

      expect(svc.nameEn.trim().length).toBeGreaterThan(2);
      expect(svc.nameZh.trim().length).toBeGreaterThan(1);
      expect(svc.nameJa.trim().length).toBeGreaterThan(1);
      expect(svc.definition.zh.length).toBeGreaterThan(10);
      expect(svc.definition.en.length).toBeGreaterThan(10);
      expect(svc.workingPrinciple.zh.length).toBeGreaterThan(15);
      expect(svc.workingPrinciple.en.length).toBeGreaterThan(15);
      expect(svc.internalStructure.zh.length).toBeGreaterThan(10);
      expect(svc.internalStructure.en.length).toBeGreaterThan(10);
      expect(svc.keyFeatures.zh.length).toBeGreaterThanOrEqual(2);
      expect(svc.useCases.zh.length).toBeGreaterThanOrEqual(2);
      expect(svc.commonErrors.zh.length).toBeGreaterThanOrEqual(1);
      expect(svc.troubleshooting.length).toBeGreaterThanOrEqual(1);
      expect(svc.interviewQuestions.length).toBeGreaterThanOrEqual(1);

      expect(svc.terraformExample.code.length).toBeGreaterThan(20);
      expect(svc.terraformExample.costNoteZh.length).toBeGreaterThan(5);
      expect(svc.cliExample.code.length).toBeGreaterThan(5);
      expect(svc.speechZh.length).toBeGreaterThan(15);
      expect(svc.speechEn.length).toBeGreaterThan(15);
      expect(svc.officialDocsUrl).toMatch(/^https:\/\//);
      expect(svc.verifiedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      const serialized = JSON.stringify(svc);
      expect(forbidden.test(serialized)).toBe(false);
    }
  });

  it('supports search and multi-cloud comparison mappings', () => {
    const vpcHits = searchServices('VPC');
    expect(vpcHits.length).toBeGreaterThan(0);
    expect(vpcHits.some((s) => s.id === 'aws-vpc')).toBe(true);

    expect(MULTI_CLOUD_COMPARISON_MATRIX.length).toBeGreaterThanOrEqual(12);
    for (const row of MULTI_CLOUD_COMPARISON_MATRIX) {
      if (row.aws) expect(getServiceById(row.aws)).toBeDefined();
      if (row.azure) expect(getServiceById(row.azure)).toBeDefined();
      if (row.gcp) expect(getServiceById(row.gcp)).toBeDefined();
      if (row.oci) expect(getServiceById(row.oci)).toBeDefined();
      if (row.kubernetes) expect(getServiceById(row.kubernetes)).toBeDefined();
    }
  });

  it('enforces regional VPC architecture (spanning AZs) and 4-level K8s nesting in 3D blueprints', () => {
    const awsBp = getPlatformBlueprint('aws');
    const vpcNode = awsBp.nodes.find((n) => n.id === 'aws-vpc-main');
    const azA = awsBp.nodes.find((n) => n.id === 'aws-az-a');
    const azB = awsBp.nodes.find((n) => n.id === 'aws-az-b');
    expect(vpcNode).toBeDefined();
    expect(azA).toBeDefined();
    expect(azB).toBeDefined();
    // VPC must be a child of Region, NOT confined inside a single AZ
    expect(vpcNode!.parentId).toBe('aws-region-box');
    expect(vpcNode!.parentId).not.toBe('aws-az-a');
    expect(vpcNode!.parentId).not.toBe('aws-az-b');

    // Kubernetes 4-level nesting: Cluster -> Node -> Pod -> Container
    const k8sBp = getPlatformBlueprint('kubernetes');
    const cluster = k8sBp.nodes.find((n) => n.modelType === 'k8s-cluster');
    const node = k8sBp.nodes.find((n) => n.modelType === 'k8s-node');
    const pod = k8sBp.nodes.find((n) => n.modelType === 'k8s-pod');
    const container = k8sBp.nodes.find((n) => n.modelType === 'k8s-container');
    expect(cluster).toBeDefined();
    expect(node?.parentId).toBe(cluster?.id);
    expect(pod?.parentId).toBe(node?.id);
    expect(container?.parentId).toBe(pod?.id);

    // Multi-cloud interconnect: AWS VPC -> VGW -> DXGW -> Direct Connect (Port+VIF) -> Carrier -> FastConnect -> DRG -> VCN -> OKE
    const mcBp = getPlatformBlueprint('multi-cloud');
    const ids = new Set(mcBp.nodes.map((n) => n.id));
    for (const requiredId of [
      'mc-aws-vpc',
      'mc-aws-vgw',
      'mc-aws-dxgw',
      'mc-aws-dx',
      'mc-carrier',
      'mc-oci-fc',
      'mc-oci-drg',
      'mc-oci-vcn',
      'mc-oci-oke',
    ]) {
      expect(ids.has(requiredId)).toBe(true);
    }
    const dxNode = mcBp.nodes.find((n) => n.id === 'mc-aws-dx');
    expect(dxNode?.internalComponents?.length).toBeGreaterThanOrEqual(3);
  });
});
