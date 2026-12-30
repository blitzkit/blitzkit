import {
  TEXTURE_ENCODER_CACHE,
  TEXTURE_ENCODER_LEVEL,
  TEXTURE_ENCODER_WORKERS,
} from "../../config/textures";
import type { TextureEncodingRequest } from "../../types/textureEncoding";

interface Job {
  request: TextureEncodingRequest;
  resolve: (encoded: Uint8Array<ArrayBuffer>) => void;
  reject: (error: Error) => void;
}

const queue: Job[] = [];
let workerCount = 0;

function work(worker: Worker) {
  const job = queue.shift();

  if (job === undefined) {
    worker.terminate();
    workerCount--;

    return;
  }

  worker.onmessage = ({ data }) => {
    job.resolve(data);
    work(worker);
  };
  worker.onerror = ({ message }) => {
    job.reject(new Error(message));
    work(worker);
  };
  worker.postMessage(job.request);
}

function encode(request: TextureEncodingRequest) {
  const { promise, resolve, reject } =
    Promise.withResolvers<Uint8Array<ArrayBuffer>>();

  queue.push({ request, resolve, reject });

  if (workerCount < TEXTURE_ENCODER_WORKERS) {
    workerCount++;
    // Relative to the working directory, which is a package of ours
    work(new Worker("../website/src/core/textures/worker.ts"));
  }

  return promise;
}

function cacheKey({ layers, ...settings }: TextureEncodingRequest) {
  const hasher = new Bun.CryptoHasher("sha256");

  hasher.update(JSON.stringify(settings));

  for (const layer of layers) hasher.update(layer);

  return hasher.digest("hex");
}

// A KTX2 file that GPUs keep compressed, with a layer per image
export async function encodeTexture(
  options: Omit<TextureEncodingRequest, "level">,
) {
  const request = {
    ...options,

    level: TEXTURE_ENCODER_LEVEL,
  } satisfies TextureEncodingRequest;
  const cached = Bun.file(`${TEXTURE_ENCODER_CACHE}/${cacheKey(request)}.ktx2`);

  if (await cached.exists()) return await cached.bytes();

  const encoded = await encode(request);

  await Bun.write(cached, encoded);

  return encoded;
}
