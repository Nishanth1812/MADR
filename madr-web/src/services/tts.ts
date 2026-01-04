/**
 * Text-to-Speech Service
 * Uses Web Speech API for audio narration
 */

// Singleton for speech synthesis
let speaking = false;
let utterance: SpeechSynthesisUtterance | null = null;

/**
 * Get preferred voice for TTS
 */
function getPreferredVoice(): SpeechSynthesisVoice | null {
  const voices = speechSynthesis.getVoices();
  
  // Prefer high-quality English voices
  const preferredVoices = [
    'Google US English',
    'Google UK English Female',
    'Microsoft David',
    'Microsoft Zira',
    'Samantha',
    'Alex',
  ];
  
  for (const preferred of preferredVoices) {
    const voice = voices.find(v => v.name.includes(preferred));
    if (voice) return voice;
  }
  
  // Fallback to first English voice
  const englishVoice = voices.find(v => v.lang.startsWith('en'));
  if (englishVoice) return englishVoice;
  
  // Last resort: first available voice
  return voices[0] || null;
}

/**
 * Initialize voices (some browsers need this)
 */
function initVoices(): Promise<void> {
  return new Promise((resolve) => {
    const voices = speechSynthesis.getVoices();
    
    if (voices.length > 0) {
      resolve();
      return;
    }
    
    // Wait for voices to load
    speechSynthesis.onvoiceschanged = () => {
      resolve();
    };
    
    // Timeout fallback
    setTimeout(resolve, 1000);
  });
}

/**
 * Speak text aloud
 */
export async function speak(
  text: string,
  options: {
    rate?: number;
    pitch?: number;
    volume?: number;
    onEnd?: () => void;
    onError?: (error: Error) => void;
  } = {}
): Promise<void> {
  if (!('speechSynthesis' in window)) {
    console.warn('Speech synthesis not supported');
    options.onError?.(new Error('Speech synthesis not supported in this browser'));
    return;
  }
  
  // Stop any current speech
  stopSpeaking();
  
  // Wait for voices to be ready
  await initVoices();
  
  return new Promise((resolve, reject) => {
    utterance = new SpeechSynthesisUtterance(text);
    
    const voice = getPreferredVoice();
    if (voice) {
      utterance.voice = voice;
    }
    
    utterance.rate = options.rate ?? 1.0;
    utterance.pitch = options.pitch ?? 1.0;
    utterance.volume = options.volume ?? 1.0;
    utterance.lang = 'en-US';
    
    utterance.onstart = () => {
      speaking = true;
    };
    
    utterance.onend = () => {
      speaking = false;
      utterance = null;
      options.onEnd?.();
      resolve();
    };
    
    utterance.onerror = (event) => {
      speaking = false;
      utterance = null;
      
      // Ignore 'interrupted' errors (caused by stopping)
      if (event.error !== 'interrupted') {
        const error = new Error(`Speech error: ${event.error}`);
        options.onError?.(error);
        reject(error);
      } else {
        resolve();
      }
    };
    
    speechSynthesis.speak(utterance);
  });
}

/**
 * Stop current speech
 */
export function stopSpeaking(): void {
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
    speaking = false;
    utterance = null;
  }
}

/**
 * Pause current speech
 */
export function pauseSpeaking(): void {
  if ('speechSynthesis' in window && speaking) {
    speechSynthesis.pause();
  }
}

/**
 * Resume paused speech
 */
export function resumeSpeaking(): void {
  if ('speechSynthesis' in window) {
    speechSynthesis.resume();
  }
}

/**
 * Check if currently speaking
 */
export function isSpeaking(): boolean {
  return speaking || speechSynthesis.speaking;
}

/**
 * Get available voices
 */
export function getVoices(): SpeechSynthesisVoice[] {
  if (!('speechSynthesis' in window)) {
    return [];
  }
  return speechSynthesis.getVoices();
}

/**
 * Check if TTS is supported
 */
export function isTTSSupported(): boolean {
  return 'speechSynthesis' in window;
}

/**
 * Speak with highlighting callback (for word-by-word highlighting)
 */
export async function speakWithHighlight(
  text: string,
  onWord?: (word: string, charIndex: number) => void,
  options: {
    rate?: number;
    pitch?: number;
    volume?: number;
  } = {}
): Promise<void> {
  if (!('speechSynthesis' in window)) {
    return;
  }
  
  stopSpeaking();
  await initVoices();
  
  return new Promise((resolve, reject) => {
    utterance = new SpeechSynthesisUtterance(text);
    
    const voice = getPreferredVoice();
    if (voice) {
      utterance.voice = voice;
    }
    
    utterance.rate = options.rate ?? 1.0;
    utterance.pitch = options.pitch ?? 1.0;
    utterance.volume = options.volume ?? 1.0;
    utterance.lang = 'en-US';
    
    utterance.onboundary = (event) => {
      if (event.name === 'word' && onWord) {
        const word = text.substring(event.charIndex).split(/\s/)[0];
        onWord(word, event.charIndex);
      }
    };
    
    utterance.onstart = () => {
      speaking = true;
    };
    
    utterance.onend = () => {
      speaking = false;
      utterance = null;
      resolve();
    };
    
    utterance.onerror = (event) => {
      speaking = false;
      utterance = null;
      if (event.error !== 'interrupted') {
        reject(new Error(`Speech error: ${event.error}`));
      } else {
        resolve();
      }
    };
    
    speechSynthesis.speak(utterance);
  });
}

/**
 * Announce to screen readers (without TTS)
 */
export function announceToScreenReader(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
  const announcement = document.createElement('div');
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-live', priority);
  announcement.setAttribute('aria-atomic', 'true');
  announcement.className = 'sr-only';
  announcement.textContent = message;
  
  document.body.appendChild(announcement);
  
  // Remove after announcement is made
  setTimeout(() => {
    document.body.removeChild(announcement);
  }, 1000);
}
