let audioContext;

export async function playBudgetAlertChime() {
  if (typeof window === 'undefined') return false;

  try {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return false;

    audioContext ??= new AudioContextConstructor();
    if (audioContext.state === 'suspended') await audioContext.resume();
    if (audioContext.state !== 'running') return false;

    const startTime = audioContext.currentTime;
    const notes = [
      { frequency: 880, offset: 0 },
      { frequency: 1174.66, offset: 0.12 },
      { frequency: 1567.98, offset: 0.24 },
    ];

    for (const note of notes) {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const noteStart = startTime + note.offset;
      const noteEnd = noteStart + 0.16;

      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(note.frequency, noteStart);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.12, noteStart + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteEnd);
    }

    return true;
  } catch (error) {
    if (error?.name !== 'NotAllowedError') {
      console.warn('Budget alert sound could not be played.', error);
    }
    return false;
  }
}
