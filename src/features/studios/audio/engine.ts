"use client";

/**
 * Sounds generated in the browser with the Web Audio API: a soft bell and a
 * few noise-based soundscapes. Nothing is downloaded or recorded, and the
 * soundscapes are named for what they are (shaped noise), not as recordings.
 *
 * Audio is routed through an <audio> element where the browser allows it, so
 * the operating system treats it as media (lock-screen controls via the
 * Media Session API, and playback that continues with the screen off where supported).
 */

export const soundscapes = [
  { key: "brown", name: "Deep hush", description: "Low, soft brown noise. Good for masking sound." },
  { key: "pink", name: "Gentle hush", description: "Balanced pink noise, softer than white noise." },
  { key: "swell", name: "Slow swell", description: "Low noise that rises and falls like distant waves." },
  { key: "airy", name: "Airy hush", description: "Lighter, higher noise, a little like steady rain." },
] as const;

export type SoundscapeKey = (typeof soundscapes)[number]["key"];

type Engine = { ctx: AudioContext; master: GainNode; element: HTMLAudioElement | null };
let engine: Engine | null = null;

/** Must be called from a user gesture (click) the first time. */
export async function getEngine(): Promise<Engine> {
  if (!engine) {
    const Ctx =
      window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 1;
    let element: HTMLAudioElement | null = null;
    try {
      const destination = ctx.createMediaStreamDestination();
      master.connect(destination);
      element = new Audio();
      element.srcObject = destination.stream;
      await element.play();
    } catch {
      // Fall back to direct output (no lock-screen controls).
      element = null;
      master.disconnect();
      master.connect(ctx.destination);
    }
    engine = { ctx, master, element };
  }
  if (engine.ctx.state === "suspended") await engine.ctx.resume();
  if (engine.element?.paused) await engine.element.play().catch(() => undefined);
  return engine;
}

/** A soft singing-bowl-like bell: a few inharmonic sine partials with a long decay. */
export async function playBell(volume = 0.35) {
  const { ctx, master } = await getEngine();
  const now = ctx.currentTime;
  const partials = [
    { ratio: 1, gain: 1, decay: 7 },
    { ratio: 2.76, gain: 0.45, decay: 4.5 },
    { ratio: 5.4, gain: 0.2, decay: 2.5 },
    { ratio: 8.93, gain: 0.08, decay: 1.5 },
  ];
  for (const p of partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 220 * p.ratio;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume * p.gain, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + p.decay + 0.1);
  }
}

/** A short, quiet tone used to mark breathing phase changes. */
export async function playCue(kind: "in" | "out" | "hold" | "rest") {
  const { ctx, master } = await getEngine();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = kind === "in" ? 392 : kind === "out" ? 294 : 330;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
  osc.connect(gain).connect(master);
  osc.start(now);
  osc.stop(now + 0.7);
}

function noiseBuffer(ctx: AudioContext, colour: "white" | "pink" | "brown") {
  const length = ctx.sampleRate * 8;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0,
      last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (colour === "white") data[i] = white * 0.5;
      else if (colour === "pink") {
        // Paul Kellet's refined pink noise filter.
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      } else {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      }
    }
    // Crossfade the loop point so it doesn't click.
    const fade = Math.floor(ctx.sampleRate * 0.5);
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[length - fade + i] = data[length - fade + i] * (1 - t) + data[i] * t;
    }
  }
  return buffer;
}

export type SoundscapeHandle = {
  setVolume: (volume: number) => void;
  /** Fade to silence over `seconds`, then stop. */
  fadeOut: (seconds: number) => Promise<void>;
  stop: () => void;
};

export async function startSoundscape(key: SoundscapeKey, volume = 0.6): Promise<SoundscapeHandle> {
  const { ctx, master } = await getEngine();
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, key === "brown" || key === "swell" ? "brown" : key === "pink" ? "pink" : "white");
  source.loop = true;

  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, ctx.currentTime);
  out.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0001), ctx.currentTime + 2);
  const nodes: AudioNode[] = [];

  let chainEnd: AudioNode = source;
  if (key === "airy") {
    const high = ctx.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 500;
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 6000;
    chainEnd.connect(high).connect(low);
    chainEnd = low;
    nodes.push(high, low);
  } else if (key === "swell") {
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 900;
    const swell = ctx.createGain();
    swell.gain.value = 0.6;
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 0.09;
    depth.gain.value = 0.4;
    lfo.connect(depth).connect(swell.gain);
    lfo.start();
    chainEnd.connect(low).connect(swell);
    chainEnd = swell;
    nodes.push(low, swell, lfo, depth);
  }
  chainEnd.connect(out).connect(master);
  source.start();

  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    try {
      source.stop();
    } catch {
      /* already stopped */
    }
    for (const node of nodes) node.disconnect();
    out.disconnect();
  };

  return {
    setVolume(v) {
      out.gain.setTargetAtTime(Math.max(v, 0.0001), ctx.currentTime, 0.2);
    },
    fadeOut(seconds) {
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), ctx.currentTime);
      out.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      return new Promise((resolve) =>
        setTimeout(() => {
          stop();
          resolve();
        }, seconds * 1000),
      );
    },
    stop,
  };
}

/** Lock-screen / headphone controls where the browser supports them. */
export function setMediaSession(
  title: string,
  handlers: { play?: () => void; pause?: () => void; stop?: () => void } | null,
) {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
  const session = navigator.mediaSession;
  if (!handlers) {
    session.metadata = null;
    session.playbackState = "none";
    for (const action of ["play", "pause", "stop"] as const) session.setActionHandler(action, null);
    return;
  }
  session.metadata = new MediaMetadata({ title, artist: "myhealing" });
  session.playbackState = "playing";
  for (const action of ["play", "pause", "stop"] as const) {
    try {
      session.setActionHandler(action, handlers[action] ?? null);
    } catch {
      /* action unsupported */
    }
  }
}
