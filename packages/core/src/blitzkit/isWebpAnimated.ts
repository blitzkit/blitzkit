// A WebP's start up to its VP8X flags byte, at offset 20
const WEBP_HEADER_BYTES = 21;
const WEBP_FLAGS_OFFSET = 20;
const WEBP_ANIMATION_FLAG = 0b10;

const latin1 = new TextDecoder("latin1");

// Fetches only the header, so the server must serve byte ranges
export async function isWebpAnimated(url: string) {
  const response = await fetch(url, {
    headers: { Range: `bytes=0-${WEBP_HEADER_BYTES - 1}` },
  });

  if (!response.ok) {
    throw new Error(`${url} responded with ${response.status}`);
  }

  const buffer = await response.arrayBuffer();
  const header = new Uint8Array(buffer);
  const text = latin1.decode(header);

  if (!text.startsWith("RIFF")) throw new Error(`${url} is not a WebP`);

  // Simple (VP8 or VP8L) WebPs hold a single frame
  return (
    text.slice(12, 16) === "VP8X" &&
    (header[WEBP_FLAGS_OFFSET] & WEBP_ANIMATION_FLAG) !== 0
  );
}
