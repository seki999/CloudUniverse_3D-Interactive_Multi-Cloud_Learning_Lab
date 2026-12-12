import type { SpeechLanguageMode, SpeechQueueItem, SpeechState } from '@/types/speech';

export interface SpeechNarratorCallbacks {
  onStateChange?: (state: SpeechState) => void;
  onFocusItem?: (item: SpeechQueueItem) => void;
  onItemFinished?: (item: SpeechQueueItem) => void;
}

/**
 * Splits a narration script into natural spoken clauses/sentences so subtitles
 * dynamically follow along as each phrase is spoken without overflowing or truncating.
 */
export function splitNarrationSegments(text: string, lang: 'zh' | 'en' | 'ja'): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const maxLen = lang === 'en' ? 140 : 58;

  // Step 1: Split on sentence-ending punctuation while preserving punctuation
  const sentenceRegex = /[^。！？；.!?;]+[。！？；.!?;]*/g;
  const rawSentences = (cleaned.match(sentenceRegex) || [cleaned])
    .map((s) => s.trim())
    .filter(Boolean);

  const segments: string[] = [];
  for (const sentence of rawSentences) {
    if (sentence.length <= maxLen) {
      segments.push(sentence);
      continue;
    }

    // Step 2: Split overly long sentences at natural comma/colon pauses
    const clauseRegex = /[^，、,;：:]+[，、,;：:]*/g;
    const clauses = (sentence.match(clauseRegex) || [sentence])
      .map((c) => c.trim())
      .filter(Boolean);

    let buffer = '';
    for (const clause of clauses) {
      if (!buffer) {
        buffer = clause;
      } else if (buffer.length + (lang === 'en' ? 1 : 0) + clause.length <= maxLen) {
        buffer = lang === 'en' ? `${buffer} ${clause}` : `${buffer}${clause}`;
      } else {
        segments.push(buffer);
        buffer = clause;
      }
    }
    if (buffer) segments.push(buffer);
  }

  return segments.length > 0 ? segments : [cleaned];
}

/**
 * Web Speech API narration engine with sentence-by-sentence real `utterance.onend`
 * progression, live `utterance.onboundary` progress tracking, and an automatic
 * text-subtitle fallback when speechSynthesis or target voices are unavailable.
 */
export class SpeechNarrator {
  private state: SpeechState;
  private callbacks: SpeechNarratorCallbacks;
  private voices: SpeechSynthesisVoice[] = [];
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;
  private activeSessionToken = 0;
  private activeSegments: string[] = [];
  private activeSegmentIdx = 0;

  constructor(callbacks: SpeechNarratorCallbacks = {}) {
    this.callbacks = callbacks;
    const supported =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined';

    this.state = {
      supported,
      fallbackMode: !supported,
      playing: false,
      paused: false,
      loop: false,
      languageMode: 'zh',
      voiceURI: '',
      rate: 1.0,
      volume: 0.9,
      autoFocusCamera: true,
      queue: [],
      currentIndex: -1,
      currentSubLang: 'zh',
      currentSubtitle: '',
      currentSegmentIndex: 0,
      totalSegments: 0,
      spokenCharIndex: 0,
      statusMessage: supported ? 'Web Speech Ready' : 'Text-Subtitle Fallback Active',
    };

    if (supported) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => this.refreshVoices());
    }
  }

  refreshVoices(): SpeechSynthesisVoice[] {
    if (!this.state.supported) return [];
    this.voices = window.speechSynthesis.getVoices() || [];
    return this.voices;
  }

  getVoices(): SpeechSynthesisVoice[] {
    if (this.voices.length === 0 && this.state.supported) {
      this.refreshVoices();
    }
    return this.voices;
  }

  getState(): SpeechState {
    return { ...this.state, queue: [...this.state.queue] };
  }

  private emit(): void {
    this.callbacks.onStateChange?.(this.getState());
  }

  configure(
    partial: Partial<
      Pick<SpeechState, 'languageMode' | 'voiceURI' | 'rate' | 'volume' | 'loop' | 'autoFocusCamera'>
    >
  ): void {
    Object.assign(this.state, partial);
    this.emit();
  }

  startQueue(items: SpeechQueueItem[], startIndex = 0): void {
    this.stop();
    if (items.length === 0) return;
    this.state.queue = [...items];
    this.state.currentIndex = Math.max(0, Math.min(items.length - 1, startIndex));
    this.state.playing = true;
    this.state.paused = false;
    this.state.currentSubLang = this.resolveFirstSubLang();
    this.speakCurrent();
  }

  reorderQueue(fromIdx: number, toIdx: number): void {
    if (
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= this.state.queue.length ||
      toIdx >= this.state.queue.length
    ) {
      return;
    }
    const [moved] = this.state.queue.splice(fromIdx, 1);
    this.state.queue.splice(toIdx, 0, moved);
    this.emit();
  }

  pause(): void {
    if (!this.state.playing || this.state.paused) return;
    this.state.paused = true;
    this.clearFallbackTimer();
    if (this.state.supported && !this.state.fallbackMode) {
      try {
        window.speechSynthesis.pause();
      } catch {
        // Ignore browser quirk
      }
    }
    this.state.statusMessage = 'Paused';
    this.emit();
  }

  resume(): void {
    if (!this.state.playing || !this.state.paused) return;
    this.state.paused = false;
    if (this.state.supported && !this.state.fallbackMode) {
      try {
        window.speechSynthesis.resume();
      } catch {
        const item = this.state.queue[this.state.currentIndex];
        if (item) this.speakActiveSegment(item, ++this.activeSessionToken, true);
      }
    } else {
      const item = this.state.queue[this.state.currentIndex];
      if (item) this.speakActiveSegment(item, ++this.activeSessionToken, true);
    }
    this.state.statusMessage = this.state.fallbackMode ? 'Text Fallback Playing' : 'Speaking';
    this.emit();
  }

  skipNext(): void {
    if (!this.state.playing || this.state.queue.length === 0) return;
    this.cancelActiveUtterance();
    this.advanceItem(true);
  }

  stop(): void {
    this.activeSessionToken += 1;
    this.cancelActiveUtterance();
    this.activeSegments = [];
    this.activeSegmentIdx = 0;
    this.state.playing = false;
    this.state.paused = false;
    this.state.currentIndex = -1;
    this.state.currentSubtitle = '';
    this.state.currentSegmentIndex = 0;
    this.state.totalSegments = 0;
    this.state.spokenCharIndex = 0;
    this.state.statusMessage = 'Stopped';
    this.emit();
  }

  private resolveFirstSubLang(): 'zh' | 'en' | 'ja' {
    if (this.state.languageMode === 'en') return 'en';
    if (this.state.languageMode === 'ja') return 'ja';
    return 'zh';
  }

  private pickVoiceForLang(lang: 'zh' | 'en' | 'ja'): SpeechSynthesisVoice | null {
    const voices = this.getVoices();
    if (voices.length === 0) return null;

    if (this.state.voiceURI && this.state.languageMode !== 'zh-en') {
      const exact = voices.find((v) => v.voiceURI === this.state.voiceURI);
      if (exact) return exact;
    }

    const prefix = lang === 'zh' ? 'zh' : lang === 'ja' ? 'ja' : 'en';
    return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) || null;
  }

  private speakCurrent(): void {
    const item = this.state.queue[this.state.currentIndex];
    if (!item) {
      this.stop();
      return;
    }

    const token = ++this.activeSessionToken;
    const subLang = this.state.currentSubLang;
    const fullText =
      subLang === 'en'
        ? item.textEn
        : subLang === 'ja'
          ? item.textJa || item.textEn
          : item.textZh;

    this.activeSegments = splitNarrationSegments(fullText, subLang);
    this.activeSegmentIdx = 0;
    this.callbacks.onFocusItem?.(item);

    this.speakActiveSegment(item, token, true);
  }

  private speakActiveSegment(item: SpeechQueueItem, token: number, cancelPrevious: boolean): void {
    if (token !== this.activeSessionToken || !this.state.playing) return;

    const segmentText = this.activeSegments[this.activeSegmentIdx];
    if (!segmentText) {
      this.handleUtteranceCompleted(item, token);
      return;
    }

    const subLang = this.state.currentSubLang;
    this.state.currentSubtitle = segmentText;
    this.state.currentSegmentIndex = this.activeSegmentIdx;
    this.state.totalSegments = this.activeSegments.length;
    this.state.spokenCharIndex = 0;

    const matchedVoice = this.state.supported ? this.pickVoiceForLang(subLang) : null;
    const useFallback = !this.state.supported || !matchedVoice;
    this.state.fallbackMode = useFallback;

    if (useFallback) {
      this.state.statusMessage = !this.state.supported
        ? 'Browser lacks SpeechSynthesis — Text Subtitle Fallback'
        : `No ${subLang.toUpperCase()} voice found — Text Subtitle Fallback`;
      this.emit();

      // Calculate reading duration dynamically from segment length & playback rate
      const charsPerSec = subLang === 'en' ? 16 : 6.5;
      const estimatedMs = Math.max(
        1800,
        Math.min(10000, Math.round((segmentText.length / (charsPerSec * this.state.rate)) * 1000))
      );
      this.clearFallbackTimer();
      this.fallbackTimer = setTimeout(() => {
        if (token !== this.activeSessionToken || !this.state.playing || this.state.paused) return;
        this.advanceSegmentOrItem(item, token);
      }, estimatedMs);
      return;
    }

    this.state.statusMessage = `Speaking (${subLang.toUpperCase()} · ${matchedVoice.name})`;
    this.emit();

    try {
      if (cancelPrevious) {
        window.speechSynthesis.cancel();
      }
      const utterance = new SpeechSynthesisUtterance(segmentText);
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang;
      utterance.rate = this.state.rate;
      utterance.volume = this.state.volume;

      // Track live spoken character progress when supported by the browser voice
      utterance.onboundary = (ev: SpeechSynthesisEvent) => {
        if (token !== this.activeSessionToken || !this.state.playing) return;
        const nextChar =
          typeof ev.charIndex === 'number'
            ? ev.charIndex + (typeof ev.charLength === 'number' ? ev.charLength : 0)
            : this.state.spokenCharIndex;
        if (nextChar > this.state.spokenCharIndex) {
          this.state.spokenCharIndex = Math.min(segmentText.length, nextChar);
          this.emit();
        }
      };

      // Advance strictly on genuine speechSynthesis `onend` event
      utterance.onend = () => {
        if (token !== this.activeSessionToken || !this.state.playing) return;
        this.advanceSegmentOrItem(item, token);
      };

      utterance.onerror = () => {
        if (token !== this.activeSessionToken || !this.state.playing) return;
        this.state.fallbackMode = true;
        this.state.statusMessage = 'SpeechSynthesis error — switched to Text Fallback';
        this.emit();
        this.advanceSegmentOrItem(item, token);
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      this.state.fallbackMode = true;
      this.emit();
      this.advanceSegmentOrItem(item, token);
    }
  }

  private advanceSegmentOrItem(item: SpeechQueueItem, token: number): void {
    if (token !== this.activeSessionToken || !this.state.playing) return;
    if (this.activeSegmentIdx + 1 < this.activeSegments.length) {
      this.activeSegmentIdx += 1;
      this.speakActiveSegment(item, token, false);
      return;
    }
    this.handleUtteranceCompleted(item, token);
  }

  private handleUtteranceCompleted(item: SpeechQueueItem, token: number): void {
    if (token !== this.activeSessionToken || !this.state.playing) return;
    // Handle bilingual alternating ZH -> EN mode for the same resource before advancing
    if (this.state.languageMode === 'zh-en' && this.state.currentSubLang === 'zh') {
      this.state.currentSubLang = 'en';
      this.speakCurrent();
      return;
    }
    this.callbacks.onItemFinished?.(item);
    this.advanceItem(false);
  }

  private advanceItem(forceSkip: boolean): void {
    if (forceSkip) {
      this.state.currentSubLang = this.resolveFirstSubLang();
    }
    const nextIdx = this.state.currentIndex + 1;
    if (nextIdx < this.state.queue.length) {
      this.state.currentIndex = nextIdx;
      this.state.currentSubLang = this.resolveFirstSubLang();
      this.speakCurrent();
    } else if (this.state.loop && this.state.queue.length > 0) {
      this.state.currentIndex = 0;
      this.state.currentSubLang = this.resolveFirstSubLang();
      this.speakCurrent();
    } else {
      this.state.playing = false;
      this.state.paused = false;
      this.state.statusMessage = 'Completed';
      this.emit();
    }
  }

  private cancelActiveUtterance(): void {
    this.clearFallbackTimer();
    if (this.state.supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  private clearFallbackTimer(): void {
    if (this.fallbackTimer) {
      clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }
}

export function buildSpeechModeLabel(mode: SpeechLanguageMode): string {
  switch (mode) {
    case 'zh':
      return '中文朗读';
    case 'en':
      return 'English';
    case 'zh-en':
      return '中英交替 (ZH+EN)';
    case 'ja':
      return '日本語 (扩展)';
  }
}
