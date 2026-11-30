// The game's sounds (SPEC 13.2), made in code with the browser's Web Audio, so there are
// no sound files. Browsers only allow sound after the player clicks or presses a key, so
// the sounds start working on the first click or key press.
//
// Phase 5 added the splat, shot and click sounds, phase 7 the cheer, and phase 8 the
// burst. Phase 10 adds the victory music. Phase 10 adds the M key that turns sound on and off.

/** Sounds further away than this many steps are hardly heard. */
const hearingSteps = 8;
const quietest = 0.03;

let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let soundOn = true;

/** Starts the sound system. Call this from a click or a key press. */
export function startSound(): void {
  if (context) {
    if (context.state === 'suspended') void context.resume();
    return;
  }
  context = new AudioContext();
  // Half a second of random noise. Splats and shots are made from it.
  const length = Math.floor(context.sampleRate * 0.5);
  noise = context.createBuffer(1, length, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
}

/** Turns all sound on or off. */
export function setSoundOn(on: boolean): void {
  soundOn = on;
}

/** How loud a sound is, from 1 (right here) towards 0 (far away). */
export function loudnessAt(distanceSteps: number): number {
  return 1 / (1 + distanceSteps / hearingSteps);
}

/** A sound that fades out quickly after it starts. */
function envelope(ctx: AudioContext, loudness: number, seconds: number): GainNode {
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(loudness, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  gain.connect(ctx.destination);
  return gain;
}

/** A short burst of noise through a filter. */
function noiseBurst(
  ctx: AudioContext,
  buffer: AudioBuffer,
  filter: BiquadFilterType,
  frequency: number,
  loudness: number,
  seconds: number,
): void {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const shape = ctx.createBiquadFilter();
  shape.type = filter;
  shape.frequency.value = frequency;
  source.connect(shape).connect(envelope(ctx, loudness, seconds));
  source.start();
  source.stop(ctx.currentTime + seconds);
}

/** A tone that slides from one pitch to another. */
function tone(
  ctx: AudioContext,
  wave: OscillatorType,
  from: number,
  to: number,
  loudness: number,
  seconds: number,
): void {
  const osc = ctx.createOscillator();
  osc.type = wave;
  osc.frequency.setValueAtTime(from, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + seconds);
  osc.connect(envelope(ctx, loudness, seconds));
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

function ready(loudness: number): { ctx: AudioContext; buffer: AudioBuffer } | null {
  if (!soundOn || !context || !noise || loudness < quietest) return null;
  return { ctx: context, buffer: noise };
}

/** A paintball gun fires: a sharp puff of air. */
export function playShot(loudness: number): void {
  const r = ready(loudness);
  if (!r) return;
  noiseBurst(r.ctx, r.buffer, 'highpass', 1200, 0.25 * loudness, 0.07);
  tone(r.ctx, 'sine', 160, 60, 0.3 * loudness, 0.08);
}

/** A paintball hits something: a wet splat. */
export function playSplat(loudness: number): void {
  const r = ready(loudness);
  if (!r) return;
  noiseBurst(r.ctx, r.buffer, 'lowpass', 900, 0.5 * loudness, 0.14);
  tone(r.ctx, 'sine', 220, 70, 0.3 * loudness, 0.1);
}

/** A gun with no paintballs: a small dry click. */
export function playClick(): void {
  const r = ready(1);
  if (!r) return;
  tone(r.ctx, 'square', 2200, 1800, 0.08, 0.025);
}

/** A team captures a flag: a crowd cheering, made of rising noise and a few voices. */
export function playCheer(): void {
  const r = ready(1);
  if (!r) return;
  const { ctx, buffer } = r;
  const seconds = 1.6;
  // The crowd: noise that swells up and fades away.
  const crowd = ctx.createBufferSource();
  crowd.buffer = buffer;
  crowd.loop = true;
  const shape = ctx.createBiquadFilter();
  shape.type = 'bandpass';
  shape.frequency.value = 1500;
  shape.Q.value = 0.8;
  const swell = ctx.createGain();
  const now = ctx.currentTime;
  swell.gain.setValueAtTime(0.001, now);
  swell.gain.exponentialRampToValueAtTime(0.35, now + 0.25);
  swell.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  crowd.connect(shape).connect(swell).connect(ctx.destination);
  crowd.start();
  crowd.stop(now + seconds);
  // A few happy voices, each sliding up.
  for (const [from, to] of [
    [300, 520],
    [380, 640],
    [450, 760],
  ] as const) {
    tone(ctx, 'triangle', from, to, 0.06, seconds * 0.6);
  }
}

/** A paint grenade bursts: a big, low splat. */
export function playBurst(loudness: number): void {
  const r = ready(loudness);
  if (!r) return;
  noiseBurst(r.ctx, r.buffer, 'lowpass', 600, 0.9 * loudness, 0.45);
  tone(r.ctx, 'sine', 140, 40, 0.6 * loudness, 0.35);
}
