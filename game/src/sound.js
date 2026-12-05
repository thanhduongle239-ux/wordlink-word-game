// WORDLINK sound — one clear job: tiny WebAudio bleeps, no audio files.
// Good move: two rising notes. Bad move: one low buzz. Category switch:
// a quick three-note chime. Created lazily on the first user gesture so
// browsers never block it, and silenced entirely when muted (M key).

let audioCtx = null;

function ensureAudio() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = AC ? new AC() : null;
  } catch (e) { audioCtx = null; }
  return audioCtx;
}

function playTone(freq, startAt, dur) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startAt);
  gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startAt);
  osc.stop(ctx.currentTime + startAt + dur + 0.05);
}

function playSound(kind, muted) {
  if (muted) return;
  if (kind === "good") { playTone(523, 0, 0.12); playTone(784, 0.09, 0.18); }
  else if (kind === "bad") { playTone(160, 0, 0.25); }
  else if (kind === "switch") { playTone(523, 0, 0.1); playTone(659, 0.08, 0.1); playTone(784, 0.16, 0.16); }
  else if (kind === "over") { playTone(392, 0, 0.15); playTone(311, 0.14, 0.15); playTone(233, 0.28, 0.3); }
}
