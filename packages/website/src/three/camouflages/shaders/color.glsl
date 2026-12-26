// TODO: port spreading (TILED_DECAL_SPREADING)
float camouflageAmount = 0.0;
vec2 camouflageUv = vec2(0.0);
vec3 camouflageEmission = vec3(0.0);

#ifdef USE_MAP
  // the game's UV0 times decalTileCoordScale, then a row vector times the
  // tile transform around 0.5
  camouflageUv =
    (vec3(vMapUv * camouflageScale - 0.5, 1.0) * camouflageTransform).xy + 0.5;

  // still sRGB, which the game animates in
  vec4 camouflageColor = vec4(
    texture2D(camouflageColorMap, camouflageUv).rgb,
    texture2D(camouflageAlphaMap, camouflageUv).r
  );

  #ifndef CAMOUFLAGE_PBR
    // TODO: port the gamma space lighting of lit-materials-fp.sl
    camouflageColor *= camouflageTileColor;
  #endif

  // maskMap.r * maskMap.a, or decalmask without PBR, baked into red
  float camouflageMaskValue = texture2D(camouflageMask, vMapUv).r;

  camouflageAmount = camouflageMaskValue;

  // the color's alpha lights it up or masks its animation instead of
  // masking it
  #if defined(CAMOUFLAGE_EMISSIVE_COLOR)
    camouflageEmission +=
      camouflageMaskValue * camouflageColor.a * camouflageEmissiveColor;
  #elif !defined(CAMOUFLAGE_ANIM_MASK)
    camouflageAmount *= camouflageColor.a;
  #endif

  #ifdef CAMOUFLAGE_ANIMATED
  {
    float camouflageBrightness = dot(camouflageColor.rgb, vec3(1.0 / 3.0));
    float camouflageSelector =
      saturate(
        camouflageBrightness * vCamouflageAnimation.z - vCamouflageAnimation.x
      ) -
      saturate(
        camouflageBrightness * vCamouflageAnimation.z - vCamouflageAnimation.y
      );

    #if defined(CAMOUFLAGE_PBR) && defined(CAMOUFLAGE_ANIM_MASK)
      float camouflageAnimationMask = camouflageColor.a;
    #elif defined(CAMOUFLAGE_ANIM_MASK)
      float camouflageAnimationMask = camouflageColor.a * camouflageAmount;
    #else
      float camouflageAnimationMask = camouflageAmount;
    #endif

    vec3 camouflageAnimation = camouflageColor.rgb * (
      camouflageAnimationMask * vCamouflageAnimation.w * camouflageSelector
    );

    // lit-materials-fp.sl adds it to the lit color instead of the albedo
    #ifdef CAMOUFLAGE_PBR
      camouflageColor.rgb += camouflageAnimation;
    #else
      camouflageEmission +=
        sRGBTransferEOTF(vec4(camouflageAnimation, 1.0)).rgb;
    #endif
  }
  #endif

  #ifdef CAMOUFLAGE_PBR
    diffuseColor.rgb = mix(
      diffuseColor.rgb,
      sRGBTransferEOTF(vec4(camouflageColor.rgb, 1.0)).rgb,
      camouflageAmount
    );
  #else
    // lit-materials-fp.sl blends the albedo in gamma space
    diffuseColor.rgb = sRGBTransferEOTF(vec4(
      mix(
        sRGBTransferOETF(vec4(diffuseColor.rgb, 1.0)).rgb,
        camouflageColor.rgb,
        camouflageAmount
      ),
      1.0
    )).rgb;
  #endif
#endif
