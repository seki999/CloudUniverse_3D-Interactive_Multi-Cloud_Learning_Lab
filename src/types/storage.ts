import type { CloudPlatform, LanguageCode, QualityPreset, ThemeMode } from './cloud';
import type { SavedCameraPreset, Vec3 } from './scene';
import type { SpeechLanguageMode } from './speech';

export interface FaultScoreRecord {
  scenarioId: string;
  faultId: string;
  resolved: boolean;
  attempts: number;
  resolvedAt?: string;
}

export interface UserLearningData {
  version: number;
  updatedAt: string;
  learnedServices: string[];
  completedCourses: string[];
  bookmarkedServices: string[];
  completedScenarios: string[];
  faultScores: FaultScoreRecord[];
  notes: Record<string, string>;
  customLayouts: Record<CloudPlatform, Record<string, Vec3>>;
  savedCameraPresets: SavedCameraPreset[];
  speechProgress: {
    lastServiceId?: string;
    lastPlatform?: CloudPlatform;
    completedCount: number;
  };
  settings: {
    language: LanguageCode;
    theme: ThemeMode;
    quality: QualityPreset;
    speechLanguageMode: SpeechLanguageMode;
    speechRate: number;
    speechVolume: number;
    speechVoiceURI: string;
    autoFocusOnSpeech: boolean;
  };
}

/** Reserved interface for future Cloudflare Workers + D1 remote sync */
export interface CloudSyncAdapter {
  readonly name: string;
  isConfigured(): boolean;
  push(data: UserLearningData): Promise<{ ok: boolean; message?: string }>;
  pull(): Promise<UserLearningData | null>;
}
