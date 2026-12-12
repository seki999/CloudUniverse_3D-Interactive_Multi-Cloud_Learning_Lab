export type SpeechLanguageMode = 'zh' | 'en' | 'zh-en' | 'ja';

export type SpeechQueueScope =
  | 'single'
  | 'selected'
  | 'layer'
  | 'vpc'
  | 'k8s-zone'
  | 'full-architecture'
  | 'custom';

export interface SpeechQueueItem {
  id: string;
  nodeId?: string;
  serviceId?: string;
  titleZh: string;
  titleEn: string;
  textZh: string;
  textEn: string;
  textJa?: string;
}

export interface SpeechState {
  supported: boolean;
  fallbackMode: boolean;
  playing: boolean;
  paused: boolean;
  loop: boolean;
  languageMode: SpeechLanguageMode;
  voiceURI: string;
  rate: number;
  volume: number;
  autoFocusCamera: boolean;
  queue: SpeechQueueItem[];
  currentIndex: number;
  currentSubLang: 'zh' | 'en' | 'ja';
  currentSubtitle: string;
  currentSegmentIndex: number;
  totalSegments: number;
  spokenCharIndex: number;
  statusMessage: string;
}
