import type { CloudSyncAdapter, UserLearningData } from '@/types/storage';

const DB_NAME = 'cloud-universe-3d-db';
const DB_VERSION = 1;
const STORE_NAME = 'learning_state';
const RECORD_KEY = 'primary_profile';

export function createDefaultLearningData(): UserLearningData {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    learnedServices: [],
    completedCourses: [],
    bookmarkedServices: [],
    completedScenarios: [],
    faultScores: [],
    notes: {},
    customLayouts: {
      aws: {},
      azure: {},
      gcp: {},
      oci: {},
      kubernetes: {},
      'multi-cloud': {},
    },
    savedCameraPresets: [],
    speechProgress: {
      completedCount: 0,
    },
    settings: {
      language: 'zh',
      theme: 'light',
      quality: 'medium',
      speechLanguageMode: 'zh',
      speechRate: 1.0,
      speechVolume: 0.9,
      speechVoiceURI: '',
      autoFocusOnSpeech: true,
    },
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadLearningData(): Promise<UserLearningData> {
  const fallback = createDefaultLearningData();
  try {
    const db = await openDatabase();
    return await new Promise<UserLearningData>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => {
        const raw = req.result as Partial<UserLearningData> | undefined;
        if (!raw) {
          resolve(fallback);
          return;
        }
        resolve(mergeWithDefaults(raw));
      };
      req.onerror = () => resolve(fallback);
    });
  } catch {
    return fallback;
  }
}

export async function saveLearningData(data: UserLearningData): Promise<void> {
  const payload: UserLearningData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(JSON.parse(JSON.stringify(payload)), RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    });
  } catch {
    // Graceful no-op in restricted browser storage modes
  }
}

export function mergeWithDefaults(partial: Partial<UserLearningData>): UserLearningData {
  const def = createDefaultLearningData();
  return {
    ...def,
    ...partial,
    customLayouts: {
      ...def.customLayouts,
      ...(partial.customLayouts || {}),
    },
    speechProgress: {
      ...def.speechProgress,
      ...(partial.speechProgress || {}),
    },
    settings: {
      ...def.settings,
      ...(partial.settings || {}),
    },
  };
}

export function exportLearningDataToJson(data: UserLearningData): string {
  return JSON.stringify(data, null, 2);
}

export function parseImportedLearningData(jsonText: string): UserLearningData {
  const parsed = JSON.parse(jsonText) as Partial<UserLearningData>;
  if (!parsed || typeof parsed !== 'object' || typeof parsed.version !== 'number') {
    throw new Error('Invalid CloudUniverse 3D learning backup JSON format.');
  }
  return mergeWithDefaults(parsed);
}

/**
 * Reserved adapter for future Cloudflare Workers + D1 remote sync.
 * v1 operates 100% locally in IndexedDB with zero backend dependency.
 */
export class CloudflareD1SyncAdapter implements CloudSyncAdapter {
  readonly name = 'Cloudflare Workers + D1 (Reserved)';
  private endpoint: string;

  constructor(endpoint = '') {
    this.endpoint = endpoint;
  }

  isConfigured(): boolean {
    return this.endpoint.trim().length > 0;
  }

  async push(_data: UserLearningData): Promise<{ ok: boolean; message?: string }> {
    if (!this.isConfigured()) {
      return { ok: false, message: 'Local IndexedDB mode active; remote Workers+D1 endpoint not configured.' };
    }
    return { ok: false, message: 'Reserved for v2 Cloudflare Workers + D1 integration.' };
  }

  async pull(): Promise<UserLearningData | null> {
    return null;
  }
}
