export const OMITTED_MESH_NAMES = {
  start: [
    "chassis_chassis_",
    "chassis_track_crash_",
    "HP_",
    // mastery marks a new tank doesn't have yet
    "custom_gun_marks_",
  ],
  end: ["_POINT"],
};

// TODO: port the HullSkeleton of only the mounted modules; this one merges all
export const HULL_SKELETON_PART = /^(hull|turret_\d+|gun_\d+(_mask)?)$/;
