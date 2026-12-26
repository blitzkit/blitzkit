#ifdef CAMOUFLAGE_BLEND_NORMAL
{
  vec3 camouflageNormal =
    texture2D(camouflageNormalMap, camouflageUv).xyz * 2.0 - 1.0;
  vec3 camouflageBlended =
    normalize(vec3(mapN.xy + camouflageNormal.xy, mapN.z));
  float camouflageNormalAmount = camouflageNormalBlend * camouflageAmount;

  mapN = mix(mapN, camouflageBlended, saturate(2.0 * camouflageNormalAmount));
  mapN = mix(
    mapN,
    camouflageNormal,
    saturate(2.0 * (camouflageNormalAmount - 0.5))
  );
}
#endif
