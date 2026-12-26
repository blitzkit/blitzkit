#ifdef CAMOUFLAGE_OVERRIDE_ROUGHNESS_METALLIC
  vec4 camouflageRoughnessMetallic =
    texture2D(camouflageRoughnessMetallicMap, camouflageUv);

  roughnessFactor =
    mix(roughnessFactor, camouflageRoughnessMetallic.g, camouflageAmount);
  metalnessFactor =
    mix(metalnessFactor, camouflageRoughnessMetallic.b, camouflageAmount);
#endif
