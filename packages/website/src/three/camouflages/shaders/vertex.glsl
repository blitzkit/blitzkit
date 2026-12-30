// pbr-vp.sl's aniCamoParams. The game's models are z up, so its y is -z here
#ifdef CAMOUFLAGE_ANIMATED
{
  float camouflageWindow =
    camouflageAnimationAmplitude * sin(camouflageTime * camouflageAnimationSpeed);

  vCamouflageAnimation.z = 1.0 / camouflageAnimationSmooth;
  vCamouflageAnimation.x =
    camouflageAnimationMiddle - 0.5 * camouflageAnimationWidth +
    camouflageWindow - camouflageAnimationSmooth;
  vCamouflageAnimation.y =
    camouflageAnimationMiddle + 0.5 * camouflageAnimationWidth +
    camouflageWindow;
  vCamouflageAnimation.xy *= vCamouflageAnimation.z;
  vCamouflageAnimation.w =
    camouflageAnimationPower * 0.5 * (
      1.0 + cos(
        -position.z * camouflageAnimationWaveLength +
        camouflageTime * camouflageAnimationWaveSpeed
      )
    );
}
#endif
