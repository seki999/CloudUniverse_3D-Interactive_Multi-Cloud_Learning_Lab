import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  CloudflareD1SyncAdapter,
  createDefaultLearningData,
  exportLearningDataToJson,
  loadLearningData,
  parseImportedLearningData,
  saveLearningData,
} from '@/utils/storage';
import { SpeechNarrator } from '@/speech/SpeechNarrator';
import type { SpeechQueueItem } from '@/types/speech';

describe('IndexedDB Learning Progress Persistence & Sync Adapter', () => {
  it('saves, reloads, exports, and imports user learning records cleanly', async () => {
    const profile = createDefaultLearningData();
    profile.learnedServices.push('aws-vpc', 'k8s-pod');
    profile.completedScenarios.push('sc-01-ec2-internet');
    profile.bookmarkedServices.push('mc-hybrid-dx-fc');
    profile.notes['aws-vpc'] = 'VPC spans all AZs inside a Region.';
    profile.faultScores.push({
      scenarioId: 'sc-01-ec2-internet',
      faultId: 'f-no-igw-route',
      resolved: true,
      attempts: 1,
      resolvedAt: '2026-04-01T00:00:00.000Z',
    });

    await saveLearningData(profile);
    const loaded = await loadLearningData();

    expect(loaded.learnedServices).toEqual(['aws-vpc', 'k8s-pod']);
    expect(loaded.completedScenarios).toEqual(['sc-01-ec2-internet']);
    expect(loaded.notes['aws-vpc']).toBe('VPC spans all AZs inside a Region.');
    expect(loaded.faultScores.length).toBe(1);

    const exported = exportLearningDataToJson(loaded);
    const reimported = parseImportedLearningData(exported);
    expect(reimported.learnedServices).toEqual(['aws-vpc', 'k8s-pod']);
    expect(reimported.bookmarkedServices).toEqual(['mc-hybrid-dx-fc']);
  });

  it('rejects malformed import JSON and exposes reserved Cloudflare Workers + D1 adapter', async () => {
    expect(() => parseImportedLearningData('{"invalid": true}')).toThrow();

    const adapter = new CloudflareD1SyncAdapter();
    expect(adapter.isConfigured()).toBe(false);
    const pushRes = await adapter.push(createDefaultLearningData());
    expect(pushRes.ok).toBe(false);
    expect(await adapter.pull()).toBeNull();
  });
});

describe('Web Speech Narrator (Real onend Queue + Fallback)', () => {
  const sampleQueue: SpeechQueueItem[] = [
    {
      id: 'item-1',
      nodeId: 'n1',
      serviceId: 'aws-vpc',
      titleZh: 'Amazon VPC',
      titleEn: 'Amazon VPC',
      textZh: 'VPC 是跨可用区的区域级虚拟私有网络。',
      textEn: 'Amazon VPC is a regional isolated virtual network spanning Availability Zones.',
    },
    {
      id: 'item-2',
      nodeId: 'n2',
      serviceId: 'aws-igw',
      titleZh: 'Internet Gateway',
      titleEn: 'Internet Gateway',
      textZh: '互联网网关提供 VPC 与公网的双向路由入口。',
      textEn: 'Internet Gateway connects public subnets to the public internet.',
    },
  ];

  const originalSpeechSynthesis = window.speechSynthesis;
  const originalUtterance = globalThis.SpeechSynthesisUtterance;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(window, 'speechSynthesis', {
      value: originalSpeechSynthesis,
      configurable: true,
      writable: true,
    });
    if (originalUtterance) {
      globalThis.SpeechSynthesisUtterance = originalUtterance;
    } else {
      delete (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;
    }
  });

  it('advances queue strictly on utterance.onend when browser voices are available', () => {
    const spokenUtterances: Array<{ text: string; onend: (() => void) | null }> = [];

    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      volume = 1;
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    const mockVoice = {
      name: 'Mock ZH Voice',
      lang: 'zh-CN',
      voiceURI: 'mock-zh',
      default: true,
      localService: true,
    } as SpeechSynthesisVoice;

    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: MockUtterance,
      configurable: true,
      writable: true,
    });

    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [mockVoice],
        speak: (u: MockUtterance) => {
          spokenUtterances.push(u);
        },
        cancel: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
      writable: true,
    });

    const finishedIds: string[] = [];
    const narrator = new SpeechNarrator({
      onItemFinished: (item) => finishedIds.push(item.id),
    });
    narrator.configure({ languageMode: 'zh' });
    narrator.startQueue(sampleQueue);

    expect(narrator.getState().fallbackMode).toBe(false);
    expect(narrator.getState().currentIndex).toBe(0);
    expect(spokenUtterances.length).toBe(1);

    // Advancing timers alone must NOT skip to next item when real speechSynthesis is active
    vi.advanceTimersByTime(60_000);
    expect(narrator.getState().currentIndex).toBe(0);

    // Firing real utterance.onend advances cleanly to item 2
    spokenUtterances[0].onend?.();
    expect(finishedIds).toEqual(['item-1']);
    expect(narrator.getState().currentIndex).toBe(1);
    expect(spokenUtterances.length).toBe(2);

    // Firing second utterance.onend completes queue
    spokenUtterances[1].onend?.();
    expect(finishedIds).toEqual(['item-1', 'item-2']);
    expect(narrator.getState().playing).toBe(false);
  });

  it('activates text-subtitle fallback mode cleanly when no matching browser voices exist', () => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [],
        speak: vi.fn(),
        cancel: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
      writable: true,
    });

    const narrator = new SpeechNarrator();
    narrator.configure({ languageMode: 'zh' });
    narrator.startQueue(sampleQueue);

    expect(narrator.getState().fallbackMode).toBe(true);
    expect(narrator.getState().playing).toBe(true);
    expect(narrator.getState().currentSubtitle).toContain('VPC');

    narrator.skipNext();
    expect(narrator.getState().currentIndex).toBe(1);
    expect(narrator.getState().currentSubtitle).toContain('互联网网关');

    narrator.stop();
    expect(narrator.getState().playing).toBe(false);
  });

  it('dynamically updates subtitles sentence-by-sentence and tracks onboundary progress', () => {
    const utterances: Array<{
      text: string;
      onend: (() => void) | null;
      onboundary: ((ev: SpeechSynthesisEvent) => void) | null;
    }> = [];

    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      volume = 1;
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onboundary: ((ev: SpeechSynthesisEvent) => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    const mockVoice = {
      name: 'Mock ZH Voice',
      lang: 'zh-CN',
      voiceURI: 'mock-zh',
      default: true,
      localService: true,
    } as SpeechSynthesisVoice;

    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: MockUtterance,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [mockVoice],
        speak: (u: MockUtterance) => utterances.push(u),
        cancel: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
      writable: true,
    });

    const narrator = new SpeechNarrator();
    narrator.configure({ languageMode: 'zh' });
    narrator.startQueue([
      {
        id: 'tgw-long',
        titleZh: 'AWS Transit Gateway',
        titleEn: 'AWS Transit Gateway',
        textZh:
          'AWS Transit Gateway是云端中心路由器，采用星型拓扑集中连接大量VPC、VPN与Direct Connect专线。支持多路由表隔离与传递路由，彻底告别网状对等连接的运维噩梦。',
        textEn: 'AWS Transit Gateway is a regional hub router. It simplifies multi-VPC routing.',
      },
    ]);

    expect(narrator.getState().totalSegments).toBeGreaterThanOrEqual(2);
    const firstSubtitle = narrator.getState().currentSubtitle;
    expect(firstSubtitle).toContain('Transit Gateway');

    // Simulate live browser word boundary highlight
    utterances[0].onboundary?.({ charIndex: 4, charLength: 7 } as SpeechSynthesisEvent);
    expect(narrator.getState().spokenCharIndex).toBe(11);

    // Finishing segment 1 dynamically advances subtitle to segment 2 while staying on same item
    utterances[0].onend?.();
    expect(narrator.getState().currentSegmentIndex).toBe(1);
    expect(narrator.getState().currentSubtitle).not.toBe(firstSubtitle);
    expect(narrator.getState().playing).toBe(true);
  });
});
