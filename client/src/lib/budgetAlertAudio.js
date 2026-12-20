let audioContext;
let masterGain;
let unlockPromise;
let removeUnlockListeners;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (audioContext) return audioContext;

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;

  const context = new AudioContextConstructor();
  const gain = context.createGain();
  gain.gain.value = 0.35;
  gain.connect(context.destination);
  audioContext = context;
  masterGain = gain;
  return audioContext;
}

function reportAudioError(error) {
  if (error?.name !== 'NotAllowedError') {
    console.warn('Budget alert sound could not be played.', error);
  }
}

function resumeAudioContext(context) {
  if (context.state === 'running') return Promise.resolve(true);
  if (unlockPromise) return unlockPromise;

  try {
    unlockPromise = context
      .resume()
      .then(() => context.state === 'running')
      .catch((error) => {
        reportAudioError(error);
        return false;
      })
      .finally(() => {
        unlockPromise = undefined;
      });
    return unlockPromise;
  } catch (error) {
    reportAudioError(error);
    return Promise.resolve(false);
  }
}

export function unlockAudio() {
  try {
    const context = getAudioContext();
    return context ? resumeAudioContext(context) : Promise.resolve(false);
  } catch (error) {
    reportAudioError(error);
    return Promise.resolve(false);
  }
}

export function installAudioUnlockListeners() {
  if (typeof window === 'undefined' || removeUnlockListeners) return () => {};

  let active = true;
  const cleanup = () => {
    active = false;
    window.removeEventListener('pointerdown', handleGesture);
    window.removeEventListener('keydown', handleGesture);
    if (removeUnlockListeners === cleanup) removeUnlockListeners = undefined;
  };
  const armListeners = () => {
    if (!active) return;
    window.addEventListener('pointerdown', handleGesture, { once: true, passive: true });
    window.addEventListener('keydown', handleGesture, { once: true });
  };
  const handleGesture = () => {
    void unlockAudio().then((unlocked) => {
      if (unlocked) cleanup();
      else armListeners();
    });
  };

  removeUnlockListeners = cleanup;
  armListeners();
  return cleanup;
}

export async function playBudgetAlertChime() {
  if (typeof window === 'undefined') return false;

  try {
    if (typeof navigator !== 'undefined') {
      try {
        navigator.vibrate?.([200, 100, 200]);
      } catch (error) {
        console.warn('Budget alert haptics could not be triggered.', error);
      }
    }

    const context = getAudioContext();
    if (!context) return false;
    if (context.state === 'suspended' && !(await resumeAudioContext(context))) return false;
    if (context.state !== 'running') return false;

    const startTime = context.currentTime;
    const notes = [
      { frequency: 880, offset: 0 },
      { frequency: 1174.66, offset: 0.12 },
      { frequency: 1567.98, offset: 0.24 },
    ];

    for (const note of notes) {
      const oscillator = context.createOscillator();
      const noteGain = context.createGain();
      const noteStart = startTime + note.offset;
      const noteEnd = noteStart + 0.16;

      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(note.frequency, noteStart);
      noteGain.gain.setValueAtTime(0.0001, noteStart);
      noteGain.gain.exponentialRampToValueAtTime(0.85, noteStart + 0.015);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
      oscillator.connect(noteGain);
      noteGain.connect(masterGain);
      oscillator.start(noteStart);
      oscillator.stop(noteEnd);
    }

    return true;
  } catch (error) {
    reportAudioError(error);
    return false;
  }
}
