// How fingerprints and digests are written in file names
export function toHex(hash: bigint) {
  return hash.toString(16).padStart(16, "0");
}
