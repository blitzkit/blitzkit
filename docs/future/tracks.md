# Dynamic tracks

How the World of Tanks Blitz client moves wheels over terrain and bends the
tracks around them, reverse engineered from client 12.0.0. BlitzKit has the
wheels spinning, and on high graphics the sagging and laying of step 2, see
[What BlitzKit has](#what-blitzkit-has). Addresses are of `wotblitz.exe` 12.0.0.6852. Anything marked
**unconfirmed** is a reading of the data or the code that wasn't proven.

## Overview

The tracks aren't simulated. Each one is a closed chain of 2D points, seen from
the side of the tank, that is rebuilt from the wheels every frame. A short piece
of track is then drawn between every two neighboring points.

| Step | System                   | Address    | What it does                                                          |
| ---- | ------------------------ | ---------- | --------------------------------------------------------------------- |
| 1    | `SuspensionWheelsSystem` | `0x8b2d90` | Moves each wheel up and down to rest on the ground                    |
| 2    | `SuspensionSystem`       | `0x8b2bc0` | Moves the chain with the wheels, then sags its free spans             |
| 3    | `SuspensionTrackSystem`  | `0x8b2c80` | Sends the chain to the shader, or falls back to the static track mesh |
| 4    | `TankVisual`             | `0x872a00` | Spins the wheels and scrolls the track texture, even without 1 to 3   |

## Data

`Data/3d/Tanks/Parameters/<nation>/<tank>.yaml`, typed in
`packages/core/src/types/tankParameters.ts`. 748 of the 782 files have a
`suspension`.

| Key                                   | Meaning                                                                          |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| `chassis.textureScale`                | Track texture heights per meter. Negative on 547 tanks                           |
| `enabled`                             | Whether the tank has a dynamic suspension                                        |
| `wheelsReactionSpeed`                 | How fast wheels move toward the ground                                           |
| `chunkPrototypeExtending`             | Extra length on each drawn piece, presumably to hide the seams (**unconfirmed**) |
| `wheels`                              | Travel of each wheel (727 tanks)                                                 |
| `physicalWheels`                      | The same for the 21 tanks with a physical suspension                             |
| `leftTrackChain`, `rightTrackChain`   | The chain at rest, older format (85 tanks)                                       |
| `leftTrackChains`, `rightTrackChains` | The chain at rest, keyed by track index (663 tanks). 4 tanks have two            |
| `trackBendingInfo`                    | How much free spans sag                                                          |
| `trackLayingInfo`                     | How the upper span rests on wheels                                               |

### Binary fields

Base64, little endian, 12 bytes per entry.

- `wheels`: `uint32 movable`, `float up`, `float down`. The travel is in meters
  from the wheel's rest position. The order is the one of the model's wheel
  nodes, and the client refuses to continue if the counts differ.
- `*TrackChain(s)`: `float position` along the tank, `float height`, `uint32
onWheel`. Points with the flag are carried by their nearest wheel. The others
  hang between those.

### Example: T-34

```yaml
wheelsReactionSpeed: 1
chunkPrototypeExtending: 0.1
# up and down are both 0.13
trackBendingInfo:
  upperMin: 0.115226
  upperFactor: 0.59
  frontFactor: 0.4
  backFactor: 0.305085
  lengthPower: 0.5
  speed: 1
trackLayingInfo:
  primaryPower: 0.67
  bendingFactor: 0.744
  lengthPower: 0.92
  pointCountPower: 0.918
  pressurePower: 0.26
```

## Setup

`SuspensionUtils::AddSuspension` (`0x861300`), called when a quality setting and
`suspension.enabled` allow it (`0x861be0`).

1. Collects the wheels: position, radius (half the mesh's height), travel, joint
   (`GetSuspensionWheelsInfo`, `0x8694e0`).
2. Per track, takes the original track mesh and cuts one straight, flat piece out
   of it (`TrackChunkGenerator::GenerateChunk`, `0x8677e0`). All pieces of a
   track are instances of this chunk. There are at most 64 per tank, shared
   between its tracks.
3. Assigns every chain point to its nearest wheel, measured to the wheel's rim,
   and stores the offset from the wheel's center
   (`GenerateSuspensionSegments`, `0x868080`).
4. Groups the points without the `onWheel` flag into hanging segments. For upper
   segments it also stores which wheels can support which points
   (`GenerateUpperPointsSupportWheels`, `0x8683d0`, and
   `GenerateWheelsClosestUpperPoints`, `0x8686c0`).

A hanging segment has a start and end point, the points in between, and a type:

| Type | Meaning                                                                         |
| ---- | ------------------------------------------------------------------------------- |
| 1    | Upper, between the drive wheel and the idler                                    |
| 2    | Front, from the front wheel down to the ground                                  |
| 3    | Back, from the ground up to the rear wheel                                      |
| 4    | Part of an upper segment between two contacts. Only made while laying the track |

## Every frame

### 1. Wheels

`0x8b3fd0`, only for visible tanks and movable wheels.

1. Three vertical segments are cast against the ground through the wheel's
   travel: at its center and at ±45° on its rim (`0x8bba50`).
2. The target height is the highest contact plus the radius, clamped to the
   travel.
3. The wheel moves toward it by at most `wheelsReactionSpeed * dt`. The first
   contact snaps instead.
4. The height is written to the wheel's joint (`0x8b63f0`).

### 2. Chain

`0x8b42a0`, in the side plane of the tank.

1. **Carried points** go to `wheel center + stored offset`.
2. **Hanging points** are spread evenly on the straight line between the
   segment's ends (`0x8b9950`).
3. **Bending** (`0x8b3990`) sags each segment as a parabola.
4. **Laying** (`0x8b3bc0`) rests upper segments on the wheels beneath them.

#### Bending

A single value `bend` from 0 to 1 per track says which side of the drive wheel
is slack. It drifts as the track moves:

```
step = |track movement| * dt * speed * 100
bend = clamp01(movingForward == frontDriveWheel ? bend - step : bend + step)
```

`bend` starts at 0.5 (`0x7d2530`). The movement is in meters since the last frame,
the same value that scrolls the texture (`0x872a00`). Multiplying it by `dt`
again makes the bend depend on the frame rate. That a positive movement is forward
is **unconfirmed**, but it matches how a drive wheel tightens a track.

The sag of a segment (`0x8ad6b0`), where `length` is the distance
between its ends:

```
slack = (type == Front) == frontDriveWheel ? 1 - bend : bend   # front and back

upper: sag = (upperMin + bend * upperFactor) * length ^ lengthPower
front: sag = slack * frontFactor * length ^ lengthPower
back:  sag = slack * backFactor * length ^ lengthPower
```

Each point then moves along the segment's downward normal (`0x8abb50`):

```
t = distance(start, point) / length
point += normal * sag * (t - t ^ 2)
```

The middle therefore drops by a quarter of `sag`.

#### Laying

1. A wheel can support an upper segment if it is `movable`, no `onWheel` point
   above its center is already carried by it, and it is at least half a point
   spacing inside the segment's ends. Its points are those less than its radius
   away along the tank, nearest first. Both are found once, at setup.
   For every such wheel, the first of its points that is more than 5 mm inside
   the wheel's top is moved onto it, to the wheel's center along the tank and
   half a track's thickness above it (**unconfirmed**, it is a constant from the
   chunk's info). How deep it was is kept as the pressure (`0x8aff70`).
2. The segment is split at these contacts into segments of type 4 (`0x8b95d0`),
   whose points are laid out straight again.
3. Without a contact, they sag from the bending info again. With contacts, every
   part sags by (`0x8bc080`):

   ```
   sag = primaryPower * length ^ lengthPower / contacts ^ pointCountPower
       * greatestPressure ^ pressurePower * originalSag ^ bendingFactor
   ```

4. A sagging point that ends up inside a wheel is pushed onto its rim:
   `height = wheel height + sqrt(radius ^ 2 - dx ^ 2) + thickness`.
5. No point moves by more than `1.2 * dt` per frame, so 1.2 meters per second.
   On the first frame `dt` is taken as 1000, so it snaps into place.

As the bend drifts, wheels gain and lose contact one at a time, and the shape
between them changes at once. The speed limit is all that smooths it, so tracks
that hang over many wheels move in visible steps. On the VK 72.01 (K) BlitzKit's
port steps four times between taut and slack, by up to 7 cm.

Points also slide along the track when that happens, by up to 40 cm. The texture
offsets of [step 3](#3-drawing) hide it in the client. BlitzKit's mesh keeps its
distance along the hanging segment instead of following the points.

### 3. Drawing

`0x8bb490`. The shader gets the number of points, the points and a texture offset
per point, and draws one chunk from each point to the next. The last one closes
the loop. The offsets (`0x8ad940`) keep the texture continuous:

```
offset[0] = 0
offset[i] = offset[i - 1] + distance(i - 1, i) / chunkLength * chunkTextureLength
```

With a negative texture length, `(distance(i, i + 1) / chunkLength - 1) *
chunkTextureLength` is added to every offset.

The regular scrolling is added on top. When the suspension is inactive, the
original track mesh is drawn instead.

### 4. Spinning

`0x872a00`. This is the part BlitzKit already has, in `useWheelRotation`:

```
wheel angle  += distance / radius
track offset += distance * textureScale
```

Wheels only spin at the highest level of detail.

## Physical suspension

21 tanks set `usePhysicalSuspension`. Their `physicalWheels` have `up`, `down`,
`movable`, `outside`, `trackIndex` and `trackOffset`. They also have
`relaxedForce` (5), `stressedForce` (20), `stateTransitionTime` (0.2) and
`overrideRelaxedForce`. `SuspensionSystem` takes a different branch for them
(`0x8ac0a0`), which wasn't looked into.

## What BlitzKit has

`core/suspension` simulates the chain and `core/three/TrackDeformer` bends the
track mesh along it. The data is served per tank as `suspension.pb` next to
`model.glb`, so only high graphics loads it.

It differs from the client on purpose:

- The client's tracks are pulled by the drive wheel against the ground. In the
  sandbox a hand pulls them anywhere, against the ground by the drive wheel, so
  there is no single `bend`. Every segment has its own slack: taut between there
  and the hand, slack past it.
- The bend per meter is the client's at 60 frames per second.
- The AS-XX 40 t and the Hirschkäfer were resized after their chains were made
  (to 0.9 and 0.93), so `fitChain` scales the chains to the mesh. Both have a
  physical suspension, so how the client copes is unknown.

And it leaves out:

- Terrain and wheel travel (step 1), so wheels stay at rest.
- The chunk. The original mesh is sliced at the chain's points and deformed
  instead of drawing pieces along the chain (step 3). The track's thickness is
  measured from the gap between the wheels and the chain.
- The physical suspension's own branch. Its tanks use the regular one.

## Not known yet

- Everything about the physical suspension.
- How the chunk is cut and cleaned up (`ShrinkPointToYBound`,
  `CreateHorizontalPieceBatch`), and its shader.
