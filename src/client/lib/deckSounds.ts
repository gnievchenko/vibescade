/**
 * The sounds of the cassette player's mechanics, made on the spot instead of from recordings.
 * Each is a few knocks and scrapes, timed to the tape sliding and the door turning on screen.
 */
export type DeckSound = "insert" | "eject";

/** How long the tape takes to go in and the door to close, in seconds. */
export const INSERT_S = 0.36;

const LEVEL = 0.4;

function noise(context: BaseAudioContext, seconds: number) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  return source;
}

/** One part hitting another: a snap of noise, and the tones that the plastic rings with. */
function knock(out: AudioNode, at: number, snap: number, tones: [hz: number, ring: number, level: number][]) {
  const { context } = out;
  const click = noise(context, 0.03);
  const bright = context.createBiquadFilter();
  bright.type = "bandpass";
  bright.frequency.value = 3200;
  bright.Q.value = 0.6;
  const clickGain = context.createGain();
  clickGain.gain.setValueAtTime(snap, at);
  clickGain.gain.exponentialRampToValueAtTime(0.001, at + 0.025);
  click.connect(bright).connect(clickGain).connect(out);
  click.start(at);

  for (const [hz, ring, level] of tones) {
    const tone = context.createOscillator();
    tone.frequency.setValueAtTime(hz * 1.15, at);
    tone.frequency.exponentialRampToValueAtTime(hz, at + 0.015);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + ring);
    tone.connect(gain).connect(out);
    tone.start(at);
    tone.stop(at + ring);
  }
}

/** Plastic sliding along plastic. */
function scrape(out: AudioNode, at: number, seconds: number, fromHz: number, toHz: number, level: number) {
  const { context } = out;
  const source = noise(context, seconds);
  const band = context.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 1.4;
  band.frequency.setValueAtTime(fromHz, at);
  band.frequency.exponentialRampToValueAtTime(toHz, at + seconds);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + seconds * 0.6);
  gain.gain.linearRampToValueAtTime(0, at + seconds);
  source.connect(band).connect(gain).connect(out);
  source.start(at);
}

export function playDeckSound(context: BaseAudioContext, sound: DeckSound) {
  const out = context.createGain();
  out.gain.value = LEVEL;
  out.connect(context.destination);
  const at = context.currentTime + 0.01;

  if (sound === "insert") {
    scrape(out, at, 0.17, 1100, 2100, 0.55);
    // The tape lands on the spindles, with a small bounce
    knock(out, at + 0.16, 0.9, [[190, 0.09, 0.3], [820, 0.05, 0.12], [1730, 0.03, 0.06]]);
    knock(out, at + 0.2, 0.32, [[940, 0.03, 0.06]]);
    // The door shuts and its latch catches
    knock(out, at + INSERT_S - 0.03, 1.62, [[125, 0.14, 0.52], [310, 0.08, 0.22], [1250, 0.03, 0.09]]);
    knock(out, at + INSERT_S, 0.9, [[2300, 0.02, 0.08]]);
  } else {
    // The latch lets go, and the spring throws the door open
    knock(out, at, 1.62, [[170, 0.09, 0.45], [640, 0.05, 0.19], [2100, 0.02, 0.09]]);
    scrape(out, at + 0.03, 0.22, 2300, 900, 0.45);
    // The door reaches its stop and rattles once
    knock(out, at + 0.26, 0.9, [[145, 0.12, 0.38], [480, 0.06, 0.15], [1100, 0.03, 0.08]]);
    knock(out, at + 0.33, 0.27, [[520, 0.04, 0.07]]);
  }
}
