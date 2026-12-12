// Resolved by Preflight, which follows both the setting and the device
export function reducesMotion() {
  return document.documentElement.dataset.reduceMotion === "true";
}
