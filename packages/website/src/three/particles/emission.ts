import type { Texture } from "three";
import type { BlitzkitParticleEffectDef, ParticleLayerDef } from "./types";

// When a layer spawns, in the time of the scene
export interface EmissionWindow {
  // Which of the effect's repeats it's in
  run: number;
  from: number;
  to: number;
}

export function runLength({
  effectDuration,
  startFromTime,
}: BlitzkitParticleEffectDef<Texture>) {
  return effectDuration - startFromTime;
}

// Ports the timing of ParticleEffectSystem::UpdateEffect: effects repeat, and
// their layers spawn for a part of that, over and over if they loop
// TODO: port layers that go on past a restart, without clearOnRestart
export function* emissionWindows(
  effect: BlitzkitParticleEffectDef<Texture>,
  layer: ParticleLayerDef<Texture>,
) {
  const length = runLength(effect);
  const end = effect.delay + (effect.duration ?? Infinity);
  const activeTime = layer.endTime - layer.startTime;

  if (length <= 0) throw new Error(`Particle effect lasts ${length} seconds`);

  for (let run = 0; effect.delay + run * length < end; run++) {
    const start = effect.delay + run * length;
    const origin = start - effect.startFromTime;
    const layerEnd = Math.min(
      origin + (layer.looped ? layer.loopEndTime : layer.endTime),
      start + length,
      end,
    );
    let from = origin + layer.startTime;
    let to = from + activeTime;

    while (from < layerEnd) {
      yield { run, from, to: Math.min(to, layerEnd) } satisfies EmissionWindow;

      if (!layer.looped) break;

      const previousFrom = from;

      from = to + layer.deltaTime + layer.deltaVariation * Math.random();
      to = from + activeTime + layer.loopVariation * Math.random();

      if (from <= previousFrom) break;
    }
  }
}
