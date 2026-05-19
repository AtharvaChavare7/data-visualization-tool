// Synthesized UI sound effects using Web Audio API
// Each sound is carefully designed to feel tactile and match the interaction

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

// Helper: play a note with gain envelope
function playTone(
  freq: number,
  duration: number,
  opts: {
    type?: OscillatorType;
    gain?: number;
    attack?: number;
    decay?: number;
    detune?: number;
    delay?: number;
  } = {}
) {
  const ctx = getCtx();
  const now = ctx.currentTime + (opts.delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = opts.type || "sine";
  osc.frequency.setValueAtTime(freq, now);
  if (opts.detune) osc.detune.setValueAtTime(opts.detune, now);

  const vol = opts.gain ?? 0.08;
  const attack = opts.attack ?? 0.005;
  const decay = opts.decay ?? duration;

  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(vol, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.001, now + attack + decay);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + attack + decay + 0.05);
}

// --- THEME TOGGLE SOUNDS ---

/** Light mode ON — warm sunrise: ascending chime with shimmer */
export function soundLightMode() {
  // Bright ascending chord: C5 → E5 → G5 with shimmer
  playTone(523, 0.3, { type: "sine", gain: 0.07, attack: 0.01, decay: 0.25 });
  playTone(659, 0.25, { type: "sine", gain: 0.06, attack: 0.01, decay: 0.22, delay: 0.06 });
  playTone(784, 0.3, { type: "sine", gain: 0.07, attack: 0.01, decay: 0.28, delay: 0.12 });
  // Soft sparkle overtone
  playTone(1568, 0.15, { type: "sine", gain: 0.025, attack: 0.005, decay: 0.14, delay: 0.15 });
  // Warm sub
  playTone(262, 0.2, { type: "sine", gain: 0.04, attack: 0.01, decay: 0.18, delay: 0.03 });
}

/** Dark mode ON — cool descending tone with depth */
export function soundDarkMode() {
  // Descending: G4 → Eb4 → C4 with a deep resonance
  playTone(392, 0.3, { type: "triangle", gain: 0.07, attack: 0.01, decay: 0.25 });
  playTone(311, 0.25, { type: "triangle", gain: 0.06, attack: 0.01, decay: 0.22, delay: 0.06 });
  playTone(262, 0.35, { type: "sine", gain: 0.07, attack: 0.01, decay: 0.32, delay: 0.12 });
  // Deep sub hum
  playTone(131, 0.3, { type: "sine", gain: 0.045, attack: 0.02, decay: 0.28, delay: 0.08 });
  // Subtle high shimmer
  playTone(784, 0.1, { type: "sine", gain: 0.015, attack: 0.005, decay: 0.09, delay: 0.1 });
}

// --- TAB SWITCH ---
/** Soft click/tick for tab navigation */
export function soundTabSwitch() {
  playTone(880, 0.06, { type: "sine", gain: 0.05, attack: 0.003, decay: 0.055 });
  playTone(1320, 0.04, { type: "sine", gain: 0.025, attack: 0.003, decay: 0.035, delay: 0.015 });
}

// --- CHART TYPE SELECT ---
/** Satisfying pop when selecting a chart type */
export function soundChartSelect() {
  playTone(600, 0.08, { type: "sine", gain: 0.06, attack: 0.003, decay: 0.07 });
  playTone(900, 0.06, { type: "sine", gain: 0.04, attack: 0.003, decay: 0.05, delay: 0.03 });
  playTone(1200, 0.05, { type: "sine", gain: 0.025, attack: 0.003, decay: 0.04, delay: 0.05 });
}

// --- FRAME SELECT / DESELECT ---
/** Click-select the chart frame */
export function soundFrameSelect() {
  playTone(700, 0.07, { type: "sine", gain: 0.05, attack: 0.003, decay: 0.06 });
  playTone(1050, 0.05, { type: "sine", gain: 0.03, attack: 0.003, decay: 0.04, delay: 0.025 });
}

/** Deselect — soft release */
export function soundFrameDeselect() {
  playTone(800, 0.06, { type: "sine", gain: 0.03, attack: 0.003, decay: 0.05 });
  playTone(500, 0.08, { type: "sine", gain: 0.025, attack: 0.005, decay: 0.07, delay: 0.02 });
}

// --- SIDEBAR TOGGLE ---
/** Sidebar expand — whoosh open */
export function soundSidebarOpen() {
  playTone(300, 0.12, { type: "sine", gain: 0.04, attack: 0.005, decay: 0.11 });
  playTone(500, 0.08, { type: "sine", gain: 0.03, attack: 0.005, decay: 0.07, delay: 0.04 });
}

/** Sidebar collapse — whoosh close */
export function soundSidebarClose() {
  playTone(500, 0.1, { type: "sine", gain: 0.035, attack: 0.005, decay: 0.09 });
  playTone(300, 0.12, { type: "sine", gain: 0.03, attack: 0.005, decay: 0.1, delay: 0.03 });
}

// --- EXPORT / COPY ---
/** Copy SVG — confirmation ping */
export function soundCopy() {
  playTone(880, 0.06, { type: "sine", gain: 0.05, attack: 0.003, decay: 0.05 });
  playTone(1100, 0.08, { type: "sine", gain: 0.04, attack: 0.003, decay: 0.07, delay: 0.05 });
  playTone(1320, 0.1, { type: "sine", gain: 0.04, attack: 0.003, decay: 0.09, delay: 0.09 });
}

/** Export/Download — deeper confirmation */
export function soundExport() {
  playTone(440, 0.08, { type: "sine", gain: 0.05, attack: 0.005, decay: 0.07 });
  playTone(660, 0.07, { type: "sine", gain: 0.04, attack: 0.005, decay: 0.06, delay: 0.04 });
  playTone(880, 0.12, { type: "sine", gain: 0.05, attack: 0.005, decay: 0.1, delay: 0.08 });
  playTone(1320, 0.08, { type: "sine", gain: 0.025, attack: 0.003, decay: 0.07, delay: 0.12 });
}

// --- RESIZE START ---
/** Subtle grab sound when starting a resize */
export function soundResizeStart() {
  playTone(600, 0.04, { type: "sine", gain: 0.03, attack: 0.002, decay: 0.035 });
}

// --- STYLE TRANSFER SUCCESS ---
/** AI style applied — magical ascending sparkle */
export function soundStyleTransfer() {
  playTone(523, 0.15, { type: "sine", gain: 0.05, attack: 0.005, decay: 0.13 });
  playTone(659, 0.12, { type: "sine", gain: 0.04, attack: 0.005, decay: 0.1, delay: 0.07 });
  playTone(784, 0.12, { type: "sine", gain: 0.04, attack: 0.005, decay: 0.1, delay: 0.14 });
  playTone(1047, 0.18, { type: "sine", gain: 0.05, attack: 0.005, decay: 0.16, delay: 0.2 });
  playTone(1568, 0.1, { type: "sine", gain: 0.02, attack: 0.003, decay: 0.09, delay: 0.26 });
}
