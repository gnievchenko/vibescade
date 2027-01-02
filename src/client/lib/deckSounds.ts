import ejectUrl from "../audio/tape-eject.mp3";
import insertUrl from "../audio/tape-insert.mp3";

/** Recordings of a real cassette player: the tape going in, and the door springing open. */
const URLS = { insert: insertUrl, eject: ejectUrl };
export type DeckSound = keyof typeof URLS;

/** When the door clunks shut in the insert recording, in seconds. The door in index.css matches. */
export const DOOR_SHUT_S = 0.5;

const LEVEL = 0.8;

const clips: Partial<Record<DeckSound, AudioBuffer>> = {};
let loading = false;

/** Gets the sounds ready, so they play the moment they are needed. */
export function loadDeckSounds() {
  if (loading) return;
  loading = true;
  // Unlike the one that plays, this kind of context can decode before the visitor's first click
  const decoder = new OfflineAudioContext(1, 1, 44100);
  for (const sound of Object.keys(URLS) as DeckSound[]) {
    fetch(URLS[sound])
      .then((response) => response.arrayBuffer())
      .then((file) => decoder.decodeAudioData(file))
      .then((clip) => void (clips[sound] = clip))
      .catch(() => {
        // The player works the same without its sounds
      });
  }
}

export function playDeckSound(context: AudioContext, sound: DeckSound) {
  const clip = clips[sound];
  if (!clip) return;
  const source = context.createBufferSource();
  source.buffer = clip;
  const gain = context.createGain();
  gain.gain.value = LEVEL;
  source.connect(gain).connect(context.destination);
  source.start();
}
