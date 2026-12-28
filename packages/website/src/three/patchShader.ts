// a three.js update can move what the patches hook into
export function replaceChunk(
  shader: string,
  chunk: string,
  replacement: string,
) {
  if (!shader.includes(chunk)) {
    throw new Error(`three.js shader has no "${chunk}" to patch`);
  }

  return shader.replace(chunk, replacement);
}

export function patchShader(shader: string, patches: Map<string, string>) {
  let patched = shader;

  for (const [chunk, replacement] of patches) {
    patched = replaceChunk(patched, chunk, replacement);
  }

  return patched;
}
