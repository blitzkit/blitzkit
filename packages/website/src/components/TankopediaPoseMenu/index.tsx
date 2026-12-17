import { EyeOpenIcon } from "@radix-ui/react-icons";
import { useCallback } from "react";
import { Pose, poseEvent } from "../../core/blitzkit/pose";
import { useStrings } from "../../hooks/useStrings";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";

export function TankopediaPoseMenu() {
  const strings = useStrings();

  const hullDown = useCallback(() => poseEvent.emit(Pose.HullDown), []);
  const faceHug = useCallback(() => poseEvent.emit(Pose.FaceHug), []);
  const reset = useCallback(() => poseEvent.emit(Pose.Default), []);

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <IconButton color="gray" variant="soft" highContrast>
          <EyeOpenIcon />
        </IconButton>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content side="top">
          <DropdownMenu.Label>{strings.tanks.poses.label}</DropdownMenu.Label>
          <DropdownMenu.Item onClick={hullDown}>
            {strings.tanks.poses.hull_down}
          </DropdownMenu.Item>
          <DropdownMenu.Item onClick={faceHug}>
            {strings.tanks.poses.face_hug}
          </DropdownMenu.Item>
          <DropdownMenu.Item onClick={reset}>
            {strings.tanks.poses.default}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
