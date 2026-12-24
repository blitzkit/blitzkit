import { AnimationMixer, type AnimationClip, type Object3D } from "three";

// every exported clip loops in the garage
export function playAnimations(scene: Object3D, clips: AnimationClip[]) {
  if (clips.length === 0) return;

  const mixer = new AnimationMixer(scene);

  for (const clip of clips) mixer.clipAction(clip).play();

  return mixer;
}
