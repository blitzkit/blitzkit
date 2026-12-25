// The names the game's scripts know modules by, from `extras` in
// Data/XML/item_defs/vehicles/common/vehicle.xml
// TODO: when the modules branch is merged in, maybe this'll be useless
export enum ModuleExtra {
  Engine = "engineHealth",
  AmmoBay = "ammoBayHealth",
  FuelTank = "fuelTankHealth",
  LeftTrack = "leftTrackHealth",
  RightTrack = "rightTrackHealth",
  Gun = "gunHealth",
  TurretRotator = "turretRotatorHealth",
  SurveyingDevice = "surveyingDeviceHealth",
}
