// Kemu 3 (科目三) road driving assessment module — pure logic, no DOM.
// World frame: flat y = 0, metres, car nose (-sin(a), -cos(a)), right (+cos(a), -sin(a)).
// Road: 14 m curb-to-curb, double yellow center, lanes at ±1.75 m (inner) and ±5.25 m (outer).
// Route (~3.47 km):
//   Stretch 1: North along x = 0, z = 0 -> -1050 (crosswalk -265, school -490, light -720, bus -920)
//   Right turn at (0, -1050) -> Stretch 2: East along z = -1050, x = 0 -> 620
//     (stay outer lane z = -1044.75, lane change left x = 130..360, oncoming bus x = 400..500 at z = -1055.25)
//   Left turn at (620, -1050) -> Stretch 3: North along x = 620, z = -1050 -> -2050
//     (enter inner lane x = 621.75, straight test -1150..-1300, gear test -1310..-1660)
//   Left U-turn from outer lane x = 625.25, z = -2050 around broad bulb -> southbound outer x = 614.75
//   Stretch 4: South along x = 620, z = -2050 -> -1250
//     (overtake slow car around z = -1640, pull over z = -1400..-1250 at right curb x = 613)

const {abs, atan2, cos, hypot, max, min, PI, round, sin} = Math

const KMH = 3.6
const MS = 1 / 3.6

// Vehicle & road geometry (metres)
const CAR_W = 1.704
const CAR_L = 4.501
const HALF_W = CAR_W * 0.5
const HALF_L = CAR_L * 0.5

const ROAD_HALF = 7.0
const LANE_INNER = 1.75
const LANE_OUTER = 5.25
const LANE_DIV = 3.5

// Key route coordinates
const S1_X = 0
const S2_Z = -1050
const S3_X = 620
const UTURN_Z = -2050
const FINISH_Z = -1250
const PULLOVER_START_Z = -1400
const FINISH_CURB_X = S3_X - ROAD_HALF // 613.0

// Landmark coordinates
const CROSSWALK_Z = -265
const SCHOOL_Z = -490
const LIGHT_Z = -720
const BUS_Z = -920
const ONCOMING_BUS_Z = S2_Z - LANE_OUTER // -1055.25
const SLOW_CAR_X = S3_X - LANE_OUTER // 614.75
const STRAIGHT_START_Z = -1150
const STRAIGHT_END_Z = -1300
const GEAR_START_Z = -1310
const GEAR_END_Z = -1660

// Traffic vehicle half-sizes
const BUS_HALF_L = 5.0
const BUS_HALF_W = 1.25
const SLOW_HALF_L = 2.25
const SLOW_HALF_W = 0.88
const PED_RADIUS = 0.35

// Rules vs training tolerances
const SIG_MIN_SEC = 3 - 1e-8      // allow only floating-point roundoff
const PARK_STOP_SEC = 0.995       // 1.0 s full-stop requirement in pull-over zone
const STOP_V = 0.08               // m/s considered stopped
const LOOK_MIN = 0.25             // rad (~14.3 deg) intentional left/right glance
const LOOK_AWAY_ANGLE = 0.48      // rad (~27.5 deg) eyes off forward road
const LOOK_AWAY_LIMIT = 2 + 1e-8  // longer than 2 seconds
const ZONE_SPEED_LIMIT = 30 * MS - 1e-8 // below 30 km/h in designated zones
const ROAD_SPEED_LIMIT = 62.0 * MS // 60 km/h max road limit + 2 km/h tolerance
const ONCOMING_SPEED_LIMIT = 36.0 * MS // 35 km/h max when passing oncoming bus
const UTURN_SPEED_LIMIT = 25.0 * MS    // low-speed U-turn limit
const GEAR5_TARGET_V = 40 * MS + 1e-8 // strictly above 40 km/h in 5th
const C2_HIGH_V = GEAR5_TARGET_V
const C2_LOW_V = 30 * MS
const STRAIGHT_MAX_DRIFT = 0.50   // 50 cm lateral drift allowance over 150 m
const STRAIGHT_MAX_YAW = 0.13     // ~7.5 deg heading sway allowance
const STRADDLE_LIMIT_SEC = 6.5    // prolonged straddling of dashed divider
const CURB_TOUCH_EPS = 1e-8      // boundary included, crossing the curb fails
const CURB_WARN_GAP = 0.30 + 1e-8        // > 30 cm: -10 pts
const OVERTAKE_RETURN_GAP = 10.0  // centre-to-centre (~5.5 m bumper gap) before returning right
const UTURN_BULB_CX = S3_X
const UTURN_BULB_CZ = UTURN_Z - 4.0 // -2054
const UTURN_BULB_R = 15.5

// C1 manual gear speed envelopes [minKmh, maxKmh] (with training margin)
const GEAR_RANGE_KMH = {
  1: [0, 25],
  2: [5, 38],
  3: [15, 48],
  4: [22, 58],
  5: [30, 72]
}

export const ROAD_SPEC = Object.freeze({
  carWidth: CAR_W,
  carLength: CAR_L,
  roadWidth: ROAD_HALF * 2,
  lanes: Object.freeze({inner: LANE_INNER, outer: LANE_OUTER, divider: LANE_DIV}),
  landmarks: Object.freeze({
    crosswalkZ: CROSSWALK_Z,
    schoolZ: SCHOOL_Z,
    lightZ: LIGHT_Z,
    busZ: BUS_Z,
    rightTurn: Object.freeze({x: S1_X, z: S2_Z, exitZ: S2_Z + LANE_OUTER}),
    laneChangeX: Object.freeze([130, 360]),
    oncomingX: Object.freeze([400, 500]),
    oncomingBusZ: ONCOMING_BUS_Z,
    leftTurn: Object.freeze({x: S3_X, z: S2_Z, exitX: S3_X + LANE_INNER}),
    straightZ: Object.freeze([STRAIGHT_START_Z, STRAIGHT_END_Z]),
    gearZ: Object.freeze([GEAR_START_Z, GEAR_END_Z]),
    uTurn: Object.freeze({startX: S3_X + LANE_OUTER, z: UTURN_Z, exitX: SLOW_CAR_X}),
    overtakeZ: -1640,
    pullOverZ: Object.freeze([PULLOVER_START_Z, FINISH_Z]),
    finishCurbX: FINISH_CURB_X
  })
})

function clamp(v, lo, hi) {
  return max(lo, min(hi, v))
}

function angleDiff(a, b) {
  return atan2(sin(a - b), cos(a - b))
}

// Compute car's 4 world corners and axis-aligned extrema without heap allocation.
function fillCorners(out, x, z, a) {
  const fx = -sin(a), fz = -cos(a)
  const rx = cos(a), rz = -sin(a)
  const flx = HALF_L * fx, flz = HALF_L * fz
  const wrx = HALF_W * rx, wrz = HALF_W * rz

  out.fx = fx; out.fz = fz; out.rx = rx; out.rz = rz
  // Front-right, front-left, rear-right, rear-left
  out.frX = x + flx + wrx; out.frZ = z + flz + wrz
  out.flX = x + flx - wrx; out.flZ = z + flz - wrz
  out.rrX = x - flx + wrx; out.rrZ = z - flz + wrz
  out.rlX = x - flx - wrx; out.rlZ = z - flz - wrz

  out.minX = min(out.frX, out.flX, out.rrX, out.rlX)
  out.maxX = max(out.frX, out.flX, out.rrX, out.rlX)
  out.minZ = min(out.frZ, out.flZ, out.rrZ, out.rlZ)
  out.maxZ = max(out.frZ, out.flZ, out.rrZ, out.rlZ)
}

// Exact 2D OBB vs circle overlap (car vs pedestrian).
function carHitsCircle(x, z, c, px, pz, radius) {
  const dx = px - x, dz = pz - z
  const lf = dx * c.fx + dz * c.fz
  const lr = dx * c.rx + dz * c.rz
  const cf = clamp(lf, -HALF_L, HALF_L)
  const cr = clamp(lr, -HALF_W, HALF_W)
  const df = lf - cf, dr = lr - cr
  return df * df + dr * dr < radius * radius
}

// Exact 2D SAT OBB vs axis-aligned box overlap (car vs traffic vehicle).
function carHitsBox(x, z, c, bx, bz, bHalfX, bHalfZ) {
  const dx = bx - x, dz = bz - z
  const afx = abs(c.fx), afz = abs(c.fz), arx = abs(c.rx), arz = abs(c.rz)
  if (abs(dx) >= bHalfX + HALF_L * afx + HALF_W * arx) return false
  if (abs(dz) >= bHalfZ + HALF_L * afz + HALF_W * arz) return false
  if (abs(dx * c.fx + dz * c.fz) >= HALF_L + bHalfX * afx + bHalfZ * afz) return false
  if (abs(dx * c.rx + dz * c.rz) >= HALF_W + bHalfX * arx + bHalfZ * arz) return false
  return true
}

// Check if a world point (px, pz) lies inside the paved road surface (including fillets & U-turn bulb).
function onPavement(px, pz, pad = 0.08) {
  const rh = ROAD_HALF + pad
  // Stretch 1 corridor: x in [-7, 7], z in [-1057, 12]
  if (px >= S1_X - rh && px <= S1_X + rh && pz <= 12 && pz >= S2_Z - rh) return true
  // Stretch 2 corridor: z in [-1057, -1043], x in [-7, 627]
  if (pz >= S2_Z - rh && pz <= S2_Z + rh && px >= S1_X - rh && px <= S3_X + rh) return true
  // Stretch 3 & 4 corridor: x in [613, 627], z in [-2050, -1043]
  if (px >= S3_X - rh && px <= S3_X + rh && pz >= UTURN_Z - pad && pz <= S2_Z + rh) return true
  // Right-turn corner fillet at SE of (0, -1050)
  const filletR = 5.5
  if (px >= S1_X + ROAD_HALF && px <= S1_X + ROAD_HALF + filletR &&
      pz >= S2_Z + ROAD_HALF && pz <= S2_Z + ROAD_HALF + filletR) {
    const cx = S1_X + ROAD_HALF + filletR
    const cz = S2_Z + ROAD_HALF + filletR
    if (hypot(px - cx, pz - cz) >= filletR - pad) return true
  }
  // Left-turn corner fillets around (620, -1050)
  if (px >= S3_X - ROAD_HALF - filletR && px <= S3_X - ROAD_HALF &&
      pz >= S2_Z - ROAD_HALF - filletR && pz <= S2_Z - ROAD_HALF) {
    const cx = S3_X - ROAD_HALF - filletR
    const cz = S2_Z - ROAD_HALF - filletR
    if (hypot(px - cx, pz - cz) >= filletR - pad) return true
  }
  if (px >= S3_X - ROAD_HALF - filletR && px <= S3_X - ROAD_HALF &&
      pz >= S2_Z + ROAD_HALF && pz <= S2_Z + ROAD_HALF + filletR) {
    const cx = S3_X - ROAD_HALF - filletR
    const cz = S2_Z + ROAD_HALF + filletR
    if (hypot(px - cx, pz - cz) >= filletR - pad) return true
  }
  // Broad paved U-turn bulb at z = -2050
  if (pz <= UTURN_Z + 10 && hypot(px - UTURN_BULB_CX, pz - UTURN_BULB_CZ) <= UTURN_BULB_R + pad) {
    return true
  }
  return false
}

// Estimate canonical progress (m) along the 3.47 km route for fallback on teleport/display.
function estimateRouteS(stage, x, z) {
  if (stage <= 5 && x < 18) return clamp(-z, 0, 1050)
  if (stage <= 8 && z > -1068) return 1050 + clamp(x, 0, 620)
  if (stage <= 11) return 1670 + clamp(-(z - S2_Z), 0, 1000)
  return 2670 + clamp(z - UTURN_Z, 0, 850)
}

function fmtDist(d) {
  const m = max(0, round(d))
  return m >= 100 ? round(m / 5) * 5 : m
}

export function makeRoadJudge(opts = {}) {
  const onPenalty = typeof opts.penalty === 'function' ? opts.penalty : () => {}
  const manual = !!opts.manual

  const fired = new Set()
  const corners = {
    fx: 0, fz: -1, rx: 1, rz: 0,
    frX: 0, frZ: 0, flX: 0, flZ: 0, rrX: 0, rrZ: 0, rlX: 0, rlZ: 0,
    minX: 0, maxX: 0, minZ: 0, maxZ: 0
  }

  // Emit each violation key at most once to prevent spam while allowing continued practice.
  function violate(key, zh, points, en) {
    if (fired.has(key)) return
    fired.add(key)
    onPenalty(zh, points, en)
  }

  // Core state
  let stage = 0
  let parked = false
  let distance = 0
  let prevX = null
  let prevZ = null

  // Signal tracking (including brief 0.25 s release grace)
  let sigDir = 0
  let sigDur = 0
  let lastSigDir = 0
  let lastSigDur = 0
  let lastSigAgo = 99

  function activeSigDur(dir) {
    if (sigDir === dir) return sigDur
    if (lastSigDir === dir && lastSigAgo <= 0.25) return lastSigDur
    return 0
  }
  function hasSignal(dir) {
    return sigDir === dir || (lastSigDir === dir && lastSigAgo <= 0.25)
  }

  // Global continuous rule trackers
  let lookAwayTimer = 0
  let speedOverTimer = 0
  let neutralTimer = 0
  let gearMismatchTimer = 0
  let straddleTimer = 0
  let pedalConflictTimer = 0
  let handbrakeDriveTimer = 0
  let reverseTimer = 0
  let wrongWayTimer = 0
  let offRoadCooldown = 0
  let centerLineCooldown = 0
  let lastLookLeftTime = -99
  let lastLookRightTime = -99

  // Scripted traffic & signal state
  let pedX = 7.4
  let pedActive = false
  let lightTriggered = false
  let lightStartT = 0
  let lightStopWait = 0
  let lightGreenEarlyT = null
  let red = false
  let oncomingX = 595
  let busActive = false
  let passZ = -2600
  let slowCarActive = false

  // Per-stage trackers
  // Stage 1: Crosswalk
  const cw = {sawL: false, sawR: false, maxV: 0, stopOnTime: 0, yielded: false}
  // Stage 2: School
  const sch = {sawL: false, sawR: false, maxV: 0}
  // Stage 3: Traffic light intersection
  const tli = {sawL: false, sawR: false, maxV: 0, stopInBoxTime: 0}
  // Stage 4: Bus stop
  const bus = {sawL: false, sawR: false, maxV: 0}
  // Stage 5: Right turn
  const rt = {sawL: false, sawR: false, maxV: 0, initiated: false, wrongApproach: false, exitChecked: false}
  // Stage 6: Lane change left
  const lc = {initiated: false, completed: false, sawL: false}
  // Stage 7: Pass oncoming traffic
  const onc = {maxV: 0, closeCenter: false}
  // Stage 8: Left turn
  const lt = {sawL: false, sawR: false, maxV: 0, initiated: false, wrongApproach: false, wideWarn: false, cutWarn: false, exitChecked: false}
  // Stage 9: Straight driving
  const str = {entered: false, refX: S3_X + LANE_INNER, maxDrift: 0, maxYaw: 0, straddleTime: 0}
  // Stage 10: Gear shift test
  // C1 phases: 0=reach G2, 1=hold G2, 2=G3, 3=G4, 4=G5 (>40km/h), 5=down G4, 6=down G3, 7=down G2, 8=done
  // C2 phases: 0=reach >40km/h, 1=slow <=30km/h, 2=done
  const gr = {phase: 0, hold: 0, done: false, peakKmh: 0}
  // Stage 11: Pre-U-turn merge + Left U-turn
  const ut = {
    mergedRight: false, rightMergeInitiated: false, rightMergeSawR: false,
    reachedBulb: false, initiated: false, wrongStartLane: false,
    sawL: false, sawR: false, maxApexV: 0, badLowGear: false
  }
  // Stage 12: Overtake slow car
  // phase: 0=behind slow car, 1=pulling out/passing in left lane, 2=ahead & returning right, 3=done
  const ov = {
    phase: 0, pulledOut: false, sawL: false, sawR: false, reachedLeftLane: false,
    returnInitiated: false, illegalRightPass: false, unsafeSideGap: false,
    earlyReturn: false, completed: false, wasInOuter: false
  }
  // Stage 13: Pull over
  const po = {
    enteredZone: false, moveInitiated: false, sawR: false,
    stopTimer: 0, overshot: false, curbGapCm: 0, sigChecked: false
  }

  function currentStretch() {
    if (stage <= 4) return 1
    if (stage === 5) return 12
    if (stage <= 7) return 2
    if (stage === 8) return 23
    if (stage <= 10) return 3
    if (stage === 11) return 34
    return 4
  }

  function updateTrafficLight(z, v, dt, time) {
    if (!lightTriggered && stage <= 3 && z <= -655) {
      lightTriggered = true
      lightStartT = time
    }
    if (!lightTriggered) {
      red = (time % 20) < 8
      return
    }
    const elapsed = time - lightStartT
    if (lightGreenEarlyT === null) {
      // Waiting cleanly behind stop line lets green arrive smoothly after 2.5 s stop (min 4 s red).
      if (z <= -692 && z >= -711.5 && abs(v) < 0.25) {
        lightStopWait += dt
      } else {
        lightStopWait = 0
      }
      if (elapsed >= 8.0 || (elapsed >= 4.0 && lightStopWait >= 2.5)) {
        lightGreenEarlyT = time
        red = false
      } else {
        red = true
      }
    } else {
      const sinceGreen = time - lightGreenEarlyT
      const cycle = sinceGreen % 25
      red = cycle >= 16 // 16 s green, then 9 s red
    }
  }

  function updatePedestrian(z, dt) {
    if (!pedActive && stage <= 1 && z <= -225) {
      pedActive = true
    }
    if (pedActive && pedX > -7.6) {
      let walkV = 1.45
      if (pedX > 4.0) {
        walkV = 1.25
      } else if (z > -253 && stage <= 1) {
        // Hold pace gently in the carriageway while car is still approaching.
        walkV = 0.72
      } else {
        walkV = 1.55
      }
      pedX = max(-7.6, pedX - walkV * dt)
    }
  }

  function updateOncomingBus(x, dt) {
    if (!busActive && stage >= 6 && stage <= 8 && x >= 315) {
      busActive = true
    }
    if (busActive && oncomingX > -40) {
      const busV = (x < 375 && oncomingX < 515) ? 4.5 : 10.0
      oncomingX = max(-40, oncomingX - busV * dt)
    }
  }

  function updateSlowCar(x, z, v, dt) {
    if (!slowCarActive) return
    const gap = passZ - z // >0 when slow car is south (ahead) of player
    let slowV = 3.8
    if (stage >= 13 && gap > 0) {
      // Clear out ahead if player already moved into pull-over stage without overtaking.
      slowV = 8.0
    } else if (gap > 135) {
      slowV = 1.8
    } else if (gap > 25 && passZ < -1680) {
      // Scale-invariant pacing lands the overtake right near z = -1640 across 20-40 km/h.
      slowV = clamp(max(v, 5.2) * 0.76, 3.6, 7.2)
    } else if (gap >= -6) {
      if (passZ > -1520 && gap > 0) {
        slowV = 1.8
      } else {
        slowV = min(3.8, max(2.2, max(v, 3.8) * 0.62))
      }
    } else {
      // Player is ahead of slow car: keep defensive following distance if in same lane.
      const aheadDist = z - passZ
      if (x < S3_X - LANE_DIV + 0.4 && aheadDist < 18) {
        slowV = max(0, min(3.8, v - 0.6))
      } else {
        slowV = 3.8
      }
    }
    passZ = min(-1190, passZ + slowV * dt)
  }

  function checkGlobalRules(x, z, a, v, gear, gas, brake, clutch, park, look, dt, time) {
    const absV = abs(v)
    const moving = absV > 1.0
    const stretch = currentStretch()

    // 1. Eyes off road > 2 s while driving
    if (absV > 1.5 && abs(look) > LOOK_AWAY_ANGLE) {
      lookAwayTimer += dt
      if (lookAwayTimer >= LOOK_AWAY_LIMIT) {
        violate(`lookAway:${stretch}`, '行驶中视线离开前方超过2秒', 100, 'Looked away from road over 2 s')
      }
    } else {
      lookAwayTimer = 0
    }

    // 2. General speed limit (> 60 km/h)
    if (absV > ROAD_SPEED_LIMIT) {
      speedOverTimer += dt
      if (speedOverTimer >= 1.0) {
        violate(`speeding:${stretch}`, '超速行驶（超过 60 km/h）', 100, 'Exceeded 60 km/h speed limit')
      }
    } else {
      speedOverTimer = 0
    }

    // 3. Neutral coasting while moving (allow 2.0 s grace for normal shifting)
    if (gear === 'N' && absV > 1.5 && clutch < 0.5) {
      neutralTimer += dt
      if (neutralTimer >= 2.0) {
        violate(`neutral:${stretch}`, '行驶中空挡滑行', 100, 'Coasting in neutral')
      }
    } else {
      neutralTimer = 0
    }

    // 4. C1 manual speed-to-gear matching
    if (manual && clutch < 0.5 && absV > 1.0 && gear >= '1' && gear <= '5') {
      const kmh = absV * KMH
      const range = GEAR_RANGE_KMH[gear]
      if (range && (kmh < range[0] || kmh > range[1])) {
        gearMismatchTimer += dt
        if (gearMismatchTimer >= 2.6) {
          violate(`gearMatch10:${stretch}:${gear}`, '挡位与车速不匹配', 10, 'Gear and speed mismatch')
        }
        if (gearMismatchTimer >= 5.5) {
          violate(`gearMatch100:${stretch}`, '长时间挡位与车速不匹配', 100, 'Prolonged gear-speed mismatch')
        }
      } else {
        gearMismatchTimer = 0
      }
    } else {
      gearMismatchTimer = 0
    }

    // 5. Simultaneous gas + brake pedal misuse
    if (moving && gas > 0.35 && brake > 0.35) {
      pedalConflictTimer += dt
      if (pedalConflictTimer >= 0.6) {
        violate(`pedals:${stretch}`, '制动与加速踏板同时踩踏', 10, 'Throttle and brake pressed together')
      }
    } else {
      pedalConflictTimer = 0
    }

    // 6. Driving with handbrake engaged
    if (park && absV > 1.0) {
      handbrakeDriveTimer += dt
      if (handbrakeDriveTimer >= 2.0) {
        violate(`handbrake10:${stretch}`, '行车未松驻车制动器', 10, 'Driving with handbrake engaged')
      }
      if (handbrakeDriveTimer >= 5.0) {
        violate(`handbrake100:${stretch}`, '长时间拉手刹行驶', 100, 'Prolonged driving with handbrake on')
      }
    } else {
      handbrakeDriveTimer = 0
    }

    // 7. Illegal reversing on main road
    if (v < -0.5) {
      reverseTimer += dt
      if (reverseTimer >= 1.2) {
        violate(`reverse:${stretch}`, '道路上违规倒车', 100, 'Illegal reversing on road')
      }
    } else {
      reverseTimer = 0
    }

    // 8. Pavement / curb boundary check (all 4 corners; finer curb check at pull-over handled on stop)
    if (offRoadCooldown > 0) offRoadCooldown = max(0, offRoadCooldown - dt)
    const inPullOverZone = stage >= 13 && z >= PULLOVER_START_Z
    const pad = inPullOverZone ? 0.18 : 0.06
    const allOnRoad =
      onPavement(corners.frX, corners.frZ, pad) &&
      onPavement(corners.flX, corners.flZ, pad) &&
      onPavement(corners.rrX, corners.rrZ, pad) &&
      onPavement(corners.rlX, corners.rlZ, pad)
    if (!allOnRoad && offRoadCooldown <= 0) {
      violate(`offRoad:${stretch}`, '车身压路沿石或偏离路线', 100, 'Over curb or off route')
      offRoadCooldown = 5.0
    }

    // 9. Double yellow center line check (skip during left-turn intersection box and U-turn bulb)
    if (centerLineCooldown > 0) centerLineCooldown = max(0, centerLineCooldown - dt)
    let crossedCenter = false
    if (stage <= 4 && z <= -12 && z >= S2_Z + 12) {
      // Stretch 1 northbound: center x = 0
      if (corners.minX < S1_X - 0.05) crossedCenter = true
    } else if (stage === 5 && z > S2_Z + 12) {
      if (corners.minX < S1_X - 0.05) crossedCenter = true
    } else if ((stage === 6 || stage === 7) && x >= 15 && x <= S3_X - 12) {
      // Stretch 2 eastbound: center z = -1050
      if (corners.minZ < S2_Z - 0.05) crossedCenter = true
    } else if (stage === 8 && x < S3_X - 12) {
      if (corners.minZ < S2_Z - 0.05) crossedCenter = true
    } else if ((stage === 9 || stage === 10 || (stage === 11 && z > UTURN_Z + 12)) && z <= S2_Z - 15) {
      // Stretch 3 northbound: center x = 620
      if (corners.minX < S3_X - 0.05) crossedCenter = true
    } else if (stage >= 12 && z >= UTURN_Z + 12) {
      // Stretch 4 southbound: center x = 620 (east/left edge must stay <= 620)
      if (corners.maxX > S3_X + 0.05) crossedCenter = true
    }
    if (crossedCenter && centerLineCooldown <= 0) {
      violate(`centerLine:${stretch}`, '骑轧双黄中心实线', 100, 'Crossed double yellow center line')
      centerLineCooldown = 5.0
    }

    // 10. Prolonged straddling of dashed lane divider (outside start merge, intersections, U-turn, pull-over)
    let straddling = false
    if (moving) {
      if (stage <= 4 && z <= -35 && z >= S2_Z + 20) {
        straddling = abs(x - (S1_X + LANE_DIV)) < HALF_W - 0.12
      } else if ((stage === 6 || stage === 7) && x >= 25 && x <= S3_X - 20) {
        straddling = abs(z - (S2_Z + LANE_DIV)) < HALF_W - 0.12
      } else if ((stage === 9 || stage === 10 || stage === 11) && z <= S2_Z - 25 && z >= UTURN_Z + 25) {
        straddling = abs(x - (S3_X + LANE_DIV)) < HALF_W - 0.12
      } else if (stage === 12 && z >= UTURN_Z + 25 && z <= PULLOVER_START_Z - 10) {
        straddling = abs(x - (S3_X - LANE_DIV)) < HALF_W - 0.12
      }
    }
    if (straddling) {
      straddleTimer += dt
      if (straddleTimer >= STRADDLE_LIMIT_SEC) {
        violate(`straddle:${stretch}`, '长时间骑轧车道分界线行驶', 100, 'Straddled lane divider too long')
      }
    } else {
      straddleTimer = 0
    }

    // 11. Wrong-way heading check on straight corridors
    let expectedA = null
    if (stage <= 4 && z <= -15 && z >= S2_Z + 20) expectedA = 0
    else if ((stage === 6 || stage === 7) && x >= 25 && x <= S3_X - 20) expectedA = -PI / 2
    else if ((stage === 9 || stage === 10) && z <= S2_Z - 25 && z >= UTURN_Z + 30) expectedA = 0
    else if (stage >= 12 && z >= UTURN_Z + 25) expectedA = PI
    if (expectedA !== null && v > 1.0 && abs(angleDiff(a, expectedA)) > 2.0) {
      wrongWayTimer += dt
      if (wrongWayTimer >= 1.5) {
        violate(`wrongWay:${stretch}`, '车辆逆行或偏离行驶方向', 100, 'Driving wrong way')
      }
    } else {
      wrongWayTimer = 0
    }

    // 12. Traffic & pedestrian collisions
    if (stage <= 2 && pedActive && abs(z - CROSSWALK_Z) < 12) {
      if (carHitsCircle(x, z, corners, pedX, CROSSWALK_Z, PED_RADIUS)) {
        violate('hitPed', '撞到人行横道行人', 100, 'Hit pedestrian on crosswalk')
      }
    }
    if (busActive && stage >= 6 && stage <= 8 && abs(x - oncomingX) < 12) {
      if (carHitsBox(x, z, corners, oncomingX, ONCOMING_BUS_Z, BUS_HALF_L, BUS_HALF_W)) {
        violate('hitBus', '与对向车辆发生碰撞', 100, 'Collided with oncoming bus')
      }
    }
    if (slowCarActive && stage >= 12 && abs(z - passZ) < 10) {
      if (carHitsBox(x, z, corners, SLOW_CAR_X, passZ, SLOW_HALF_W, SLOW_HALF_L)) {
        violate('hitSlowCar', '与前车发生碰撞', 100, 'Collided with slow vehicle')
      }
    }
  }

  function sigPromptZh(dir, label) {
    if (sigDir === dir) {
      if (sigDur >= SIG_MIN_SEC) return `${label}已满3s`
      return `${label} ${sigDur.toFixed(1)}/3.0s`
    }
    return `开${label}满3s`
  }

  function sigPromptEn(dir, label) {
    if (sigDir === dir) {
      if (sigDur >= SIG_MIN_SEC) return `${label} 3s OK`
      return `${label} ${sigDur.toFixed(1)}/3.0s`
    }
    return `${label} signal 3s`
  }

  function evaluatePullOver(x, z, a) {
    // Check pull-over signal if not already triggered via lateral drift
    if (!po.sigChecked) {
      po.sigChecked = true
      if (!hasSignal(-1)) {
        violate('poSigMissing', '靠边停车未使用右转向灯', 10, 'Right indicator not used for pull-over')
      } else if (activeSigDur(-1) < SIG_MIN_SEC) {
        violate('poSigShort', '靠边停车转向灯不足3秒', 10, 'Pull-over indicator held under 3 s')
      }
    }
    if (!po.sawR) {
      violate('poLook', '靠边停车前未观察右后方交通情况', 100, 'Did not look right before pulling over')
    }
    // Check southbound alignment & right-curb gap using exact W=1.704, L=4.501 corners
    const headingErr = abs(angleDiff(a, PI))
    const gapFR = corners.frX - FINISH_CURB_X
    const gapRR = corners.rrX - FINISH_CURB_X
    const minGap = min(gapFR, gapRR)
    const maxGap = max(gapFR, gapRR)
    po.curbGapCm = round(max(0, (gapFR + gapRR) * 0.5) * 100)

    if (headingErr > 0.45 || x >= S3_X) {
      violate('poAngle', '靠边停车车身不正或位置错误', 100, 'Car not aligned parallel to right curb')
    } else if (minGap < -CURB_TOUCH_EPS) {
      violate('poCurb', '靠边停车车身压道路右侧边缘线', 100, 'Parked over right curb')
    } else if (maxGap > CURB_WARN_GAP) {
      violate('poFar30', '靠边停车距离路沿超过30厘米', 10, 'Parked over 30 cm from right curb')
    }
  }

  function step(input = {}) {
    const x = Number(input.x) || 0
    const z = Number(input.z) || 0
    const a = Number(input.a) || 0
    const v = Number(input.v) || 0
    const gear = String(input.gear ?? (manual ? '1' : 'D'))
    const gas = Number(input.gas) || 0
    const brake = Number(input.brake) || 0
    const clutch = Number(input.clutch) || 0
    const park = !!input.park
    const signal = input.signal === 1 ? 1 : input.signal === -1 ? -1 : 0
    const look = Number(input.look) || 0
    const dt = Number.isFinite(input.dt) && input.dt > 0 ? input.dt : 0
    const time = Number(input.time) || 0

    // Distance integration (odometer with teleport fallback)
    if (prevX === null) {
      prevX = x; prevZ = z
    } else {
      const ds = hypot(x - prevX, z - prevZ)
      if (ds <= 5.0) {
        distance += ds
      } else {
        distance = max(distance, estimateRouteS(stage, x, z))
      }
      prevX = x; prevZ = z
    }

    // Update car OBB corners
    fillCorners(corners, x, z, a)

    // Update turn signal hold duration
    if (signal === sigDir) {
      if (signal !== 0) sigDur += dt
      else lastSigAgo += dt
    } else {
      if (sigDir !== 0) {
        lastSigDir = sigDir
        lastSigDur = sigDur
        lastSigAgo = 0
      } else {
        lastSigAgo += dt
      }
      sigDir = signal
      sigDur = signal !== 0 ? dt : 0
    }

    // Track recent glances
    if (look >= LOOK_MIN) lastLookLeftTime = time
    if (look <= -LOOK_MIN) lastLookRightTime = time

    // Update scripted world entities (pedestrian, traffic light, oncoming bus, slow car)
    updatePedestrian(z, dt)
    updateTrafficLight(z, v, dt, time)
    updateOncomingBus(x, dt)
    updateSlowCar(x, z, v, dt)

    // Global continuous rules (only while driving, before parked handoff)
    if (!parked) {
      checkGlobalRules(x, z, a, v, gear, gas, brake, clutch, park, look, dt, time)
    }

    const absV = abs(v)
    const kmh = absV * KMH
    let zh = ''
    let en = ''

    // Stage machine & maneuver assessments
    if (stage === 0) {
      // Launch & northbound cruise toward crosswalk (-265)
      const d = max(0, z - CROSSWALK_Z)
      if (z <= -195) {
        stage = 1
      } else {
        zh = `沿右侧车道向北平稳行驶 · 前方 ${fmtDist(d)}m 人行横道`
        en = `Cruise north in right lane · Crosswalk in ${fmtDist(d)} m`
      }
    }

    if (stage === 1) {
      // Crosswalk with pedestrian at z = -265
      if (z <= -215 && z >= -271) {
        if (look >= LOOK_MIN) cw.sawL = true
        if (look <= -LOOK_MIN) cw.sawR = true
      }
      if (z <= -260 && z >= -269) {
        if (absV > cw.maxV) cw.maxV = absV
        if (absV < 0.15) {
          cw.stopOnTime += dt
          if (cw.stopOnTime >= 1.2) {
            violate('cwStopOn', '在人行横道内停车', 100, 'Stopped inside crosswalk')
          }
        } else {
          cw.stopOnTime = 0
        }
      } else {
        cw.stopOnTime = 0
      }

      const pedInNorthbound = pedX > -0.4 && pedX < 7.2
      if (pedInNorthbound && z >= -261.5 && z <= -250 && absV < 0.25) {
        cw.yielded = true
      }
      // Entering crosswalk while pedestrian occupies northbound lanes
      if (pedInNorthbound && z - HALF_L < CROSSWALK_Z + 2.5) {
        violate('cwYield', '通过人行横道未停车礼让行人', 100, 'Failed to yield to pedestrian at crosswalk')
      }

      if (z <= -274) {
        if (cw.maxV > ZONE_SPEED_LIMIT) {
          violate('cwSpeed', '通过人行横道未减速至30km/h以下', 100, 'Exceeded 30 km/h at crosswalk')
        }
        if (!cw.sawL || !cw.sawR) {
          violate('cwLook', '通过人行横道未左右观察', 100, 'Did not look both ways at crosswalk')
        }
        stage = 2
      } else {
        const d = max(0, z - CROSSWALK_Z)
        const needLook = !cw.sawL || !cw.sawR
        if (pedInNorthbound && z > -266) {
          zh = `前方 ${fmtDist(d)}m 人行横道有行人通过 · 停车礼让${needLook ? ' · 左右观察' : ''}`
          en = `Pedestrian at crosswalk (${fmtDist(d)} m) · Stop & yield${needLook ? ' · Look L/R' : ''}`
        } else {
          zh = `通过人行横道（${fmtDist(d)}m）· 控速<30km/h${needLook ? ' · 左右观察' : ' · 确认安全通过'}`
          en = `Crosswalk (${fmtDist(d)} m) · Keep <30 km/h${needLook ? ' · Look L/R' : ' · Proceed safely'}`
        }
      }
    }

    if (stage === 2) {
      // School zone at z = -490
      if (z <= -430 && z >= -506) {
        if (look >= LOOK_MIN) sch.sawL = true
        if (look <= -LOOK_MIN) sch.sawR = true
      }
      if (z <= -475 && z >= -505) {
        if (absV > sch.maxV) sch.maxV = absV
      }
      if (z <= -510) {
        if (sch.maxV > ZONE_SPEED_LIMIT) {
          violate('schSpeed', '通过学校区域未减速至30km/h以下', 100, 'Exceeded 30 km/h in school zone')
        }
        if (!sch.sawL || !sch.sawR) {
          violate('schLook', '通过学校区域未左右观察', 100, 'Did not look both ways in school zone')
        }
        stage = 3
      } else {
        const d = max(0, z - SCHOOL_Z)
        if (z > -420) {
          zh = `保持车道北行 · 前方 ${fmtDist(d)}m 学校区域`
          en = `Continue north · School zone in ${fmtDist(d)} m`
        } else {
          const needLook = !sch.sawL || !sch.sawR
          zh = `前方 ${fmtDist(d)}m 学校区域 · 减速<30km/h${needLook ? ' · 左右观察' : ' · 缓慢通过'}`
          en = `School zone (${fmtDist(d)} m) · Slow <30 km/h${needLook ? ' · Look L/R' : ' · Proceed slowly'}`
        }
      }
    }

    if (stage === 3) {
      // Signalized intersection straight through at z = -720
      if (z <= -665 && z >= -728) {
        if (look >= LOOK_MIN) tli.sawL = true
        if (look <= -LOOK_MIN) tli.sawR = true
      }
      if (z <= -711 && z >= -727) {
        if (absV > tli.maxV) tli.maxV = absV
      }
      // Red-light check: crossing stop line (z = -710) while red
      if (red && z < -709.5 && z > -726) {
        violate('redLight', '直行通过路口闯红灯', 100, 'Ran red light at intersection')
      }
      // Do not stop inside intersection box on green
      if (!red && z <= -713 && z >= -726 && absV < 0.15) {
        tli.stopInBoxTime += dt
        if (tli.stopInBoxTime >= 1.5) {
          violate('stopInInt', '在路口内停车', 100, 'Stopped inside intersection')
        }
      } else {
        tli.stopInBoxTime = 0
      }

      if (z <= -732) {
        if (tli.maxV > ZONE_SPEED_LIMIT) {
          violate('tliSpeed', '直行通过路口未减速至30km/h以下', 100, 'Exceeded 30 km/h through intersection')
        }
        if (!tli.sawL || !tli.sawR) {
          violate('tliLook', '直行通过路口未左右观察', 100, 'Did not look both ways at intersection')
        }
        stage = 4
      } else {
        const d = max(0, z - LIGHT_Z)
        if (z > -640) {
          zh = `保持直行 · 前方 ${fmtDist(d)}m 信号灯路口`
          en = `Continue straight · Traffic light in ${fmtDist(d)} m`
        } else if (red && z > -712) {
          zh = `前方 ${fmtDist(d)}m 红灯 · 减速在停止线前停车等候`
          en = `Red light in ${fmtDist(d)} m · Slow down and stop at line`
        } else {
          const needLook = !tli.sawL || !tli.sawR
          zh = `绿灯直行通过路口（${fmtDist(d)}m）· 控速<30km/h${needLook ? ' · 左右观察' : ' · 勿在路口停车'}`
          en = `Green light (${fmtDist(d)} m) · Cross <30 km/h${needLook ? ' · Look L/R' : ' · Do not stop in box'}`
        }
      }
    }

    if (stage === 4) {
      // Bus stop at z = -920
      if (z <= -860 && z >= -936) {
        if (look >= LOOK_MIN) bus.sawL = true
        if (look <= -LOOK_MIN) bus.sawR = true
      }
      if (z <= -905 && z >= -935) {
        if (absV > bus.maxV) bus.maxV = absV
      }
      if (z <= -940) {
        if (bus.maxV > ZONE_SPEED_LIMIT) {
          violate('busSpeed', '通过公交车站未减速至30km/h以下', 100, 'Exceeded 30 km/h at bus stop')
        }
        if (!bus.sawL || !bus.sawR) {
          violate('busLook', '通过公交车站未左右观察', 100, 'Did not look both ways at bus stop')
        }
        stage = 5
      } else {
        const d = max(0, z - BUS_Z)
        if (z > -850) {
          zh = `沿右侧车道北行 · 前方 ${fmtDist(d)}m 公交车站`
          en = `Drive north in right lane · Bus stop in ${fmtDist(d)} m`
        } else {
          const needLook = !bus.sawL || !bus.sawR
          zh = `前方 ${fmtDist(d)}m 公交车站 · 减速<30km/h${needLook ? ' · 左右观察' : ' · 避让通过'}`
          en = `Bus stop (${fmtDist(d)} m) · Slow <30 km/h${needLook ? ' · Look L/R' : ' · Pass carefully'}`
        }
      }
    }

    if (stage === 5) {
      // Intersection Right Turn at (0, -1050) -> Eastbound outer lane (z = -1044.75)
      if (z <= -995 || x > 2) {
        if (look >= LOOK_MIN) rt.sawL = true
        if (look <= -LOOK_MIN) rt.sawR = true
      }
      if (z <= -1032 && x <= 16) {
        if (absV > rt.maxV) rt.maxV = absV
      }
      if (!rt.initiated && (z <= -1028 || x > 7.2)) {
        const turnedRight = angleDiff(a, 0) < -0.20 || x > 7.5
        if (turnedRight) {
          rt.initiated = true
          if (x < S1_X + LANE_DIV - 0.5 && z > S2_Z + ROAD_HALF - 1) {
            rt.wrongApproach = true
            violate('rtLane', '未按导向车道（右侧）右转弯', 10, 'Did not turn right from right lane')
          }
          if (!hasSignal(-1)) {
            violate('rtSigMissing', '右转弯未使用右转向灯', 10, 'Right indicator not used for right turn')
          } else if (activeSigDur(-1) < SIG_MIN_SEC) {
            violate('rtSigShort', '右转弯转向灯不足3秒', 10, 'Right turn indicator held under 3 s')
          }
        }
      }

      if (x >= 25) {
        if (!rt.initiated) {
          // Turned straight into eastbound without hitting earlier trigger
          if (!hasSignal(-1)) {
            violate('rtSigMissing', '右转弯未使用右转向灯', 10, 'Right indicator not used for right turn')
          } else if (activeSigDur(-1) < SIG_MIN_SEC) {
            violate('rtSigShort', '右转弯转向灯不足3秒', 10, 'Right turn indicator held under 3 s')
          }
        }
        if (rt.maxV > ZONE_SPEED_LIMIT) {
          violate('rtSpeed', '路口右转弯车速超过30km/h', 100, 'Exceeded 30 km/h during right turn')
        }
        if (!rt.sawL || !rt.sawR) {
          violate('rtLook', '路口右转弯未左右观察', 100, 'Did not look both ways at right turn')
        }
        // Must settle into outer eastbound lane (z in [-1046.7, -1043.0])
        if (z < S2_Z + LANE_DIV - 0.35) {
          violate('rtExitLane', '右转弯未驶入外侧车道', 10, 'Right turn did not stay in outer lane')
        }
        stage = 6
      } else {
        const d = max(0, z - S2_Z)
        const sigZh = sigPromptZh(-1, '右灯')
        const sigEn = sigPromptEn(-1, 'Right')
        if (z > -1030 && x < 7) {
          zh = `前方 ${fmtDist(d)}m 路口右转 · 保持外侧车道 · ${sigZh} · 减速左右观察`
          en = `Right turn in ${fmtDist(d)} m · Stay outer lane · ${sigEn} · Slow & look L/R`
        } else {
          zh = `平稳右转进入东向外侧车道（<30km/h）· 左右观察`
          en = `Turn right into outer eastbound lane (<30 km/h) · Look L/R`
        }
      }
    }

    if (stage === 6) {
      // Lane change left between x = 130 and 360 (outer z=-1044.75 -> inner z=-1048.25)
      if (x >= 95 && x <= 365) {
        if (look >= LOOK_MIN) lc.sawL = true
      }
      // Crossing dashed divider z = -1046.5 northward (left of eastbound): car left edge z - HALF_W <= -1046.5
      if (!lc.initiated && x >= 110 && z <= (S2_Z + LANE_DIV) + HALF_W) {
        lc.initiated = true
        if (!hasSignal(1)) {
          violate('lcSigMissing', '变更车道未使用左转向灯', 10, 'Left indicator not used for lane change')
        } else if (activeSigDur(1) < SIG_MIN_SEC) {
          violate('lcSigShort', '变更车道转向灯不足3秒', 10, 'Lane change indicator held under 3 s')
        }
        const lookedRecently = lc.sawL || (time - lastLookLeftTime <= 8.0)
        if (!lookedRecently) {
          violate('lcLook', '变更车道前未向左观察后方交通情况', 100, 'Did not look left before lane change')
        }
      }
      if (x >= 130 && z <= S2_Z + LANE_DIV - 0.25 && z >= S2_Z) {
        lc.completed = true
      }

      if (lc.completed && x >= 145) {
        stage = 7
      } else if (x >= 365) {
        if (!lc.completed) {
          violate('lcMissed', '未在规定路段完成向左变更车道', 100, 'Did not complete left lane change')
        }
        stage = 7
      } else if (x < 90) {
        const d = max(0, 130 - x)
        zh = `沿外侧车道东行 · 前方 ${fmtDist(d)}m 向左变道`
        en = `Drive east in outer lane · Left lane change in ${fmtDist(d)} m`
      } else {
        const sigZh = sigPromptZh(1, '左灯')
        const sigEn = sigPromptEn(1, 'Left')
        const leftRem = max(0, 360 - x)
        zh = `请向左变更车道（余 ${fmtDist(leftRem)}m）· ${sigZh} · 向左观察后并入内侧车道`
        en = `Change lane left (${fmtDist(leftRem)} m left) · ${sigEn} · Look left & merge inner`
      }
    }

    if (stage === 7) {
      // Pass oncoming traffic (x = 400..500, oncoming bus heading west at z = -1055.25)
      if (x >= 400 && x <= 500) {
        if (absV > onc.maxV) onc.maxV = absV
        if (abs(x - oncomingX) < 28 && z < S2_Z + 1.05) {
          onc.closeCenter = true
        }
      }
      if (x >= 510) {
        if (onc.maxV > ONCOMING_SPEED_LIMIT) {
          violate('oncSpeed', '会车未减速慢行', 100, 'Did not slow down while passing oncoming traffic')
        }
        if (onc.closeCenter) {
          violate('oncClearance', '会车未靠车道右侧保持横向安全距离', 100, 'Too close to center line during oncoming pass')
        }
        stage = 8
      } else if (x < 350) {
        const d = max(0, 400 - x)
        const offSigZh = sigDir === 1 ? ' · 关闭左灯' : ''
        const offSigEn = sigDir === 1 ? ' · Cancel left signal' : ''
        zh = `内侧车道平稳东行${offSigZh} · 前方 ${fmtDist(d)}m 会车`
        en = `Cruise east in inner lane${offSigEn} · Oncoming bus in ${fmtDist(d)} m`
      } else {
        const d = max(0, 500 - x)
        zh = `前方会车（${fmtDist(d)}m）· 控速≤35km/h · 靠本车道右侧避让对向公交`
        en = `Pass oncoming bus (${fmtDist(d)} m) · Keep ≤35 km/h & clear of double yellow`
      }
    }

    if (stage === 8) {
      // Intersection Left Turn at (620, -1050) -> Northbound inner lane (x = 621.75)
      if (x >= 565 || z < S2_Z - 2) {
        if (look >= LOOK_MIN) lt.sawL = true
        if (look <= -LOOK_MIN) lt.sawR = true
      }
      if (x >= S3_X - 18 && z >= S2_Z - 18) {
        if (absV > lt.maxV) lt.maxV = absV
      }
      if (!lt.initiated && (x >= S3_X - 22 || z < S2_Z - 7.2)) {
        const turnedLeft = angleDiff(a, -PI / 2) > 0.20 || x > S3_X - 7.2
        if (turnedLeft) {
          lt.initiated = true
          if (z > S2_Z + LANE_DIV + 0.3 && x < S3_X - 6) {
            lt.wrongApproach = true
            violate('ltLane', '未按导向车道（内侧）左转弯', 10, 'Did not turn left from inner lane')
          }
          if (!hasSignal(1)) {
            violate('ltSigMissing', '左转弯未使用左转向灯', 10, 'Left indicator not used for left turn')
          } else if (activeSigDur(1) < SIG_MIN_SEC) {
            violate('ltSigShort', '左转弯转向灯不足3秒', 10, 'Left turn indicator held under 3 s')
          }
        }
      }
      // Track intersection center geometry & oncoming lane cut on exit
      if (x >= S3_X - 7 && x <= S3_X + 7 && z >= S2_Z - 7 && z <= S2_Z + 7) {
        if (x > S3_X + 4.8 && z > S2_Z + 1.0 && !lt.wideWarn) {
          lt.wideWarn = true
          violate('ltWide', '左转通过路口未靠路口中心点左侧转弯', 10, 'Left turn swung too wide around intersection center')
        }
        if (x < S3_X - 4.0 && z < S2_Z - 2.5 && !lt.cutWarn) {
          lt.cutWarn = true
          violate('ltCut', '左转弯切角驶入对向车道', 100, 'Cut left turn into oncoming lane')
        }
      }
      if (z < S2_Z - ROAD_HALF - 3 && corners.minX < S3_X - 0.15 && !lt.cutWarn) {
        lt.cutWarn = true
        violate('ltCut', '左转弯切角驶入对向车道', 100, 'Cut left turn into oncoming lane')
      }

      if (z <= S2_Z - 25 && x >= S3_X - 10) {
        if (!lt.initiated) {
          if (!hasSignal(1)) {
            violate('ltSigMissing', '左转弯未使用左转向灯', 10, 'Left indicator not used for left turn')
          } else if (activeSigDur(1) < SIG_MIN_SEC) {
            violate('ltSigShort', '左转弯转向灯不足3秒', 10, 'Left turn indicator held under 3 s')
          }
        }
        if (lt.maxV > ZONE_SPEED_LIMIT) {
          violate('ltSpeed', '路口左转弯车速超过30km/h', 100, 'Exceeded 30 km/h during left turn')
        }
        if (!lt.sawL || !lt.sawR) {
          violate('ltLook', '路口左转弯未左右观察', 100, 'Did not look both ways at left turn')
        }
        // Exit into inner northbound lane x = 621.75 ([620, 623.5])
        if (x > S3_X + LANE_DIV + 0.4) {
          violate('ltExitLane', '左转弯未驶入北向内侧车道', 10, 'Left turn did not enter inner northbound lane')
        }
        stage = 9
      } else {
        const d = max(0, S3_X - x)
        const sigZh = sigPromptZh(1, '左灯')
        const sigEn = sigPromptEn(1, 'Left')
        if (x < S3_X - 18) {
          zh = `前方 ${fmtDist(d)}m 路口左转 · 保持内侧车道 · ${sigZh} · 减速左右观察`
          en = `Left turn in ${fmtDist(d)} m · Stay inner lane · ${sigEn} · Slow & look L/R`
        } else {
          zh = `左转驶入北向内侧车道（<30km/h）· 左右观察`
          en = `Turn left into inner northbound lane (<30 km/h) · Look L/R`
        }
      }
    }

    if (stage === 9) {
      // Straight driving test: z = -1150..-1300 (150 m)
      if (z <= STRAIGHT_START_Z && z >= STRAIGHT_END_Z) {
        if (!str.entered) {
          str.entered = true
          // Anchor reference to entry x within current lane so straight holding is evaluated fairly
          str.refX = clamp(x, S3_X + HALF_W + 0.1, S3_X + ROAD_HALF - HALF_W - 0.1)
        }
        const drift = abs(x - str.refX)
        const yawErr = abs(angleDiff(a, 0))
        if (drift > str.maxDrift) str.maxDrift = drift
        if (yawErr > str.maxYaw) str.maxYaw = yawErr
        if (drift > STRAIGHT_MAX_DRIFT || yawErr > STRAIGHT_MAX_YAW) {
          violate('straightDrift', '直线行驶方向控制不稳、偏离直线', 100, 'Drifted or swayed during straight-line test')
        }
        // Strict no-straddling of lane divider during straight test
        if (abs(x - (S3_X + LANE_DIV)) < HALF_W - 0.05) {
          str.straddleTime += dt
          if (str.straddleTime >= 0.5) {
            violate('straightLine', '直线行驶骑压车道分界线', 100, 'Straddled lane line during straight test')
          }
        } else {
          str.straddleTime = 0
        }
      }

      if (z <= STRAIGHT_END_Z - 2) {
        stage = 10
      } else if (z > STRAIGHT_START_Z) {
        const d = max(0, z - STRAIGHT_START_Z)
        zh = `回正车身准备直线行驶（前方 ${fmtDist(d)}m）· 目视远方稳握方向盘`
        en = `Straighten car for straight-line test in ${fmtDist(d)} m · Hold steady`
      } else {
        const rem = max(0, z - STRAIGHT_END_Z)
        zh = `直线行驶中（余 ${fmtDist(rem)}m）· 目视前方勿大幅修方向`
        en = `Straight driving (${fmtDist(rem)} m left) · Keep steering steady`
      }
    }

    if (stage === 10) {
      // Gear shifting test: z = -1310..-1660 (350 m)
      if (z <= GEAR_START_Z && z >= GEAR_END_Z && !gr.done) {
        if (kmh > gr.peakKmh) gr.peakKmh = kmh
        if (manual) {
          const gNum = (gear >= '1' && gear <= '5') ? Number(gear) : 0
          const engaged = gNum > 0 && clutch < 0.5
          if (engaged) {
            if (gr.phase === 0) {
              if (gNum === 2) { gr.phase = 1; gr.hold = dt }
            } else if (gr.phase === 1) {
              if (gNum === 2) {
                gr.hold += dt
                if (gr.hold >= 0.15) { gr.phase = 2; gr.hold = 0 }
              } else if (gNum === 3) {
                gr.phase = 2; gr.hold = dt
              } else if (gNum > 3) {
                violate('gearSkipUp', '加减挡操作越级升挡', 10, 'Skipped gear while upshifting')
              }
            } else if (gr.phase === 2) {
              if (gNum === 3) {
                gr.hold += dt
                if (gr.hold >= 0.15) { gr.phase = 3; gr.hold = 0 }
              } else if (gNum === 4) {
                violate('gearSkipUp', '加减挡操作越级升挡', 10, 'Skipped gear while upshifting')
                gr.phase = 3; gr.hold = dt
              } else if (gNum > 4) {
                violate('gearSkipUp', '加减挡操作越级升挡', 10, 'Skipped gear while upshifting')
              }
            } else if (gr.phase === 3) {
              if (gNum === 4) {
                gr.hold += dt
                if (gr.hold >= 0.15) { gr.phase = 4; gr.hold = 0 }
              } else if (gNum === 5) {
                violate('gearSkipUp', '加减挡操作越级升挡', 10, 'Skipped gear while upshifting')
                gr.phase = 4; gr.hold = dt
              }
            } else if (gr.phase === 4) {
              if (gNum === 5 && absV >= GEAR5_TARGET_V) {
                gr.hold += dt
                if (gr.hold >= 0.15) { gr.phase = 5; gr.hold = 0 }
              } else {
                gr.hold = 0
              }
            } else if (gr.phase === 5) {
              if (gNum === 4) {
                gr.hold += dt
                if (gr.hold >= 0.15) { gr.phase = 6; gr.hold = 0 }
              } else if (gNum === 3 || gNum === 2) {
                violate('gearSkipDn', '加减挡操作越级降挡', 10, 'Skipped gear while downshifting')
                gr.phase = gNum === 3 ? 6 : 7; gr.hold = dt
              }
            } else if (gr.phase === 6) {
              if (gNum === 3) {
                gr.hold += dt
                if (gr.hold >= 0.15) { gr.phase = 7; gr.hold = 0 }
              } else if (gNum === 2) {
                violate('gearSkipDn', '加减挡操作越级降挡', 10, 'Skipped gear while downshifting')
                gr.phase = 7; gr.hold = dt
              }
            } else if (gr.phase === 7) {
              if (gNum === 2) {
                gr.hold += dt
                if (gr.hold >= 0.15) { gr.phase = 8; gr.done = true }
              }
            }
          }
        } else {
          // C2 automatic speed modulation: >40 km/h then slow <=30 km/h
          if (gr.phase === 0 && absV >= C2_HIGH_V) {
            gr.hold += dt
            if (gr.hold >= 0.2) { gr.phase = 1; gr.hold = 0 }
          } else if (gr.phase === 1 && absV <= C2_LOW_V) {
            gr.hold += dt
            if (gr.hold >= 0.2) { gr.phase = 2; gr.done = true }
          }
        }
      }

      if (gr.done) {
        stage = 11
      } else if (z <= GEAR_END_Z - 5) {
        if (!gr.done) {
          violate(
            'gearIncomplete',
            manual ? '未按指令完成加减挡位操作（2→5超40→2）' : '未完成加减速区操作（超40再降至30）',
            100,
            manual ? 'Did not complete 2→5 (>40 km/h)→2 gear test' : 'Did not complete >40 to ≤30 km/h speed test'
          )
        }
        stage = 11
      } else {
        const rem = max(0, z - GEAR_END_Z)
        if (manual) {
          if (gr.phase <= 1) {
            zh = `加减挡（余 ${fmtDist(rem)}m）：先挂 2 挡，再依次升至 5 挡`
            en = `Gear test (${fmtDist(rem)} m): select 2nd, then upshift sequentially to 5th`
          } else if (gr.phase === 2) {
            zh = `加减挡（余 ${fmtDist(rem)}m）：加速并升至 3 挡（当前 ${gear} 挡）`
            en = `Gear test (${fmtDist(rem)} m): accelerate and shift up to 3rd (in ${gear})`
          } else if (gr.phase === 3) {
            zh = `加减挡（余 ${fmtDist(rem)}m）：加速并升至 4 挡（当前 ${gear} 挡）`
            en = `Gear test (${fmtDist(rem)} m): accelerate and shift up to 4th (in ${gear})`
          } else if (gr.phase === 4) {
            zh = `加减挡（余 ${fmtDist(rem)}m）：升至 5 挡并超 40 km/h（当前 ${round(kmh)}）`
            en = `Gear test (${fmtDist(rem)} m): shift to 5th & exceed 40 km/h (now ${round(kmh)})`
          } else if (gr.phase === 5) {
            zh = `加减挡（余 ${fmtDist(rem)}m）：减速依次降挡 5→4（当前 ${gear} 挡）`
            en = `Gear test (${fmtDist(rem)} m): slow and downshift to 4th (in ${gear})`
          } else if (gr.phase === 6) {
            zh = `加减挡（余 ${fmtDist(rem)}m）：继续降挡至 3 挡（当前 ${gear} 挡）`
            en = `Gear test (${fmtDist(rem)} m): downshift to 3rd (in ${gear})`
          } else {
            zh = `加减挡（余 ${fmtDist(rem)}m）：降回 2 挡完成操作（当前 ${gear} 挡）`
            en = `Gear test (${fmtDist(rem)} m): downshift to 2nd to finish (in ${gear})`
          }
        } else {
          if (gr.phase === 0) {
            zh = `自动挡加减速（余 ${fmtDist(rem)}m）：加速至 40 km/h 以上（当前 ${round(kmh)}）`
            en = `Speed test (${fmtDist(rem)} m): accelerate above 40 km/h (now ${round(kmh)})`
          } else {
            zh = `自动挡加减速（余 ${fmtDist(rem)}m）：平稳减速至 30 km/h 以下（当前 ${round(kmh)}）`
            en = `Speed test (${fmtDist(rem)} m): slow smoothly below 30 km/h (now ${round(kmh)})`
          }
        }
      }
    }

    if (stage === 11) {
      // Approach U-turn & merge to outer lane x = 625.25, then left U-turn at z = -2050 to x = 614.75
      const inOuterNorth = x >= S3_X + LANE_DIV + 0.3 // >= 623.8
      if (inOuterNorth && z > UTURN_Z + 12) ut.mergedRight = true

      // Track optional right lane change (from inner 621.75 to outer 625.25 before U-turn)
      if (!ut.mergedRight && z > -2035) {
        if (look <= -LOOK_MIN) ut.rightMergeSawR = true
        if (!ut.rightMergeInitiated && x >= S3_X + LANE_DIV - HALF_W && x <= S3_X + LANE_DIV + 1.0) {
          ut.rightMergeInitiated = true
          if (!hasSignal(-1)) {
            violate('utMergeSigMissing', '掉头前向右变道未使用右转向灯', 10, 'Right indicator not used moving to outer lane')
          } else if (activeSigDur(-1) < SIG_MIN_SEC) {
            violate('utMergeSigShort', '掉头前向右变道转向灯不足3秒', 10, 'Right indicator under 3 s before outer lane merge')
          }
          if (!ut.rightMergeSawR && (time - lastLookRightTime > 8.0)) {
            violate('utMergeLook', '向右变道前未观察右后方', 100, 'Did not look right before moving to outer lane')
          }
        }
      }

      // Observation window for U-turn itself
      if (z <= -1985) {
        if (look >= LOOK_MIN) ut.sawL = true
        if (look <= -LOOK_MIN) ut.sawR = true
      }

      // Detect reaching bulb & U-turn initiation
      if (z <= UTURN_Z + 22) ut.reachedBulb = true
      const yawLeft = angleDiff(a, 0)
      const startedTurnInZone = z <= UTURN_Z + 25 && (yawLeft > 0.25 || (z <= UTURN_Z + 8 && x < S3_X + 2.5))
      const startedTurnEarly = z <= -1965 && z > UTURN_Z + 25 && (yawLeft > 0.45 || x < S3_X + 1.0)
      if (!ut.initiated && (startedTurnInZone || startedTurnEarly)) {
        ut.initiated = true
        if (startedTurnEarly) {
          violate('utEarlyLoc', '掉头地点选择不当', 100, 'Started U-turn before U-turn zone')
        }
        if (x < S3_X + LANE_DIV - 0.3) {
          ut.wrongStartLane = true
          violate('utStartLane', '未在外侧车道准备掉头', 10, 'Did not start U-turn from outer lane')
        }
        if (!hasSignal(1)) {
          violate('utSigMissing', '掉头前未使用左转向灯', 10, 'Left indicator not used before U-turn')
        } else if (activeSigDur(1) < SIG_MIN_SEC) {
          violate('utSigShort', '掉头前左转向灯不足3秒', 10, 'U-turn left indicator held under 3 s')
        }
      }

      // Check speed & low gear through the U-turn apex
      const yawFromNorth = abs(angleDiff(a, 0))
      if (ut.initiated && yawFromNorth > 0.5 && yawFromNorth < PI - 0.5) {
        if (absV > ut.maxApexV) ut.maxApexV = absV
        if (manual && (gear === '3' || gear === '4' || gear === '5') && clutch < 0.5) {
          ut.badLowGear = true
        }
      }

      // Complete U-turn once heading south on west side and clearing the bulb
      const facingSouth = abs(angleDiff(a, PI)) < 0.65
      if ((ut.reachedBulb || ut.initiated) && facingSouth && x < S3_X + 0.5 && z >= UTURN_Z + 8) {
        if (!ut.initiated) {
          if (!hasSignal(1)) {
            violate('utSigMissing', '掉头前未使用左转向灯', 10, 'Left indicator not used before U-turn')
          } else if (activeSigDur(1) < SIG_MIN_SEC) {
            violate('utSigShort', '掉头前左转向灯不足3秒', 10, 'U-turn left indicator held under 3 s')
          }
        }
        if (ut.maxApexV > UTURN_SPEED_LIMIT) {
          violate('utSpeed', '掉头车速过快', 100, 'Speed too high during U-turn')
        }
        if (ut.badLowGear) {
          violate('utGear', '掉头未换入低挡（1挡或2挡）', 10, 'Did not use low gear (1st/2nd) for U-turn')
        }
        if (!ut.sawL || !ut.sawR) {
          violate('utLook', '掉头时未左右观察路况', 100, 'Did not look both ways during U-turn')
        }
        // Spawn slow car ~100 m ahead southbound in outer lane (x = 614.75)
        slowCarActive = true
        passZ = min(-1860, z + 100)
        stage = 12
      } else {
        const d = max(0, z - UTURN_Z)
        if (!ut.mergedRight && !inOuterNorth && z > -2025) {
          const rSigZh = sigPromptZh(-1, '右灯')
          const rSigEn = sigPromptEn(-1, 'Right')
          zh = `前方 ${fmtDist(d)}m 掉头 · 先${rSigZh}向右观察并入外侧车道`
          en = `U-turn in ${fmtDist(d)} m · ${rSigEn}, look right & move to outer lane`
        } else if (z > -2035) {
          const lSigZh = sigPromptZh(1, '左灯')
          const lSigEn = sigPromptEn(1, 'Left')
          const gearZh = manual ? ' · 换低挡' : ''
          const gearEn = manual ? ' · Low gear' : ''
          zh = `前方 ${fmtDist(d)}m 掉头 · ${lSigZh} · 减速${gearZh} · 左右观察后左转掉头`
          en = `U-turn in ${fmtDist(d)} m · ${lSigEn} · Slow${gearEn} · Look L/R then U-turn left`
        } else {
          zh = `左打方向沿掉头区平稳掉头，驶入南向外侧车道`
          en = `Turn smoothly left through U-turn bulb into southbound outer lane`
        }
      }
    }

    if (stage === 12) {
      // Southbound overtake of slow car at x = 614.75 (around z = -1640)
      const gap = passZ - z // positive while slow car is ahead
      if (x <= S3_X - LANE_DIV - 0.1) ov.wasInOuter = true
      if (look >= LOOK_MIN) ov.sawL = true
      if (ov.phase >= 1 && look <= -LOOK_MIN) ov.sawR = true

      // Illegal right-side overtake check
      if (abs(z - passZ) < 5.5 && x < SLOW_CAR_X - 0.4) {
        if (!ov.illegalRightPass) {
          ov.illegalRightPass = true
          violate('ovRight', '违规从右侧超车', 100, 'Illegal overtaking on the right')
        }
      }
      // Safe lateral clearance while passing alongside
      if (abs(z - passZ) < 4.8 && abs(x - SLOW_CAR_X) < 2.25) {
        if (!ov.unsafeSideGap) {
          ov.unsafeSideGap = true
          violate('ovSideGap', '超车时未与被超车辆保持横向安全距离', 100, 'Unsafe lateral clearance while overtaking')
        }
      }

      if (ov.phase === 0) {
        // Detect pull-out left into inner southbound lane (left = +X, crossing divider x = 616.5)
        const crossingLeft = ov.wasInOuter && x >= (S3_X - LANE_DIV) - HALF_W && gap <= 75
        const alreadyLeftPassing = !ov.wasInOuter && gap <= 22 && x >= S3_X - LANE_DIV
        if (crossingLeft || alreadyLeftPassing) {
          ov.phase = 1
          ov.pulledOut = true
          if (!hasSignal(1)) {
            violate('ovLeftSigMissing', '超车未使用左转向灯', 10, 'Left indicator not used to overtake')
          } else if (activeSigDur(1) < SIG_MIN_SEC) {
            violate('ovLeftSigShort', '超车左转向灯不足3秒', 10, 'Overtake left indicator held under 3 s')
          }
          if (!ov.sawL && (time - lastLookLeftTime > 8.0)) {
            violate('ovLookLeft', '超车前未向左观察后方交通情况', 100, 'Did not look left before overtaking')
          }
        }
      }

      if (ov.phase >= 1 && x >= S3_X - LANE_DIV + 0.6) {
        ov.reachedLeftLane = true
      }

      if (ov.phase === 1) {
        if (z > passZ + 5.0) {
          ov.phase = 2
        }
      }

      if ((ov.phase === 1 || ov.phase === 2) && ov.reachedLeftLane) {
        // Detect return right into outer lane (right = -X, right edge x - HALF_W <= 616.5 => x <= 617.35)
        if (z > passZ + 1.0 && x <= (S3_X - LANE_DIV) + HALF_W) {
          if (!ov.returnInitiated) {
            ov.returnInitiated = true
            if (z - passZ < OVERTAKE_RETURN_GAP && !ov.earlyReturn) {
              ov.earlyReturn = true
              violate('ovCutIn', '超车后未保持安全距离急驶回原车道', 100, 'Cut back in front of overtaken vehicle too closely')
            }
            if (!hasSignal(-1)) {
              violate('ovRightSigMissing', '超车驶回原车道未使用右转向灯', 10, 'Right indicator not used returning after overtake')
            } else if (activeSigDur(-1) < SIG_MIN_SEC) {
              violate('ovRightSigShort', '超车驶回原车道右转向灯不足3秒', 10, 'Overtake return indicator held under 3 s')
            }
            if (!ov.sawR && (time - lastLookRightTime > 8.0)) {
              violate('ovLookRight', '超车时未向右观察被超车辆及右侧路况', 100, 'Did not look right before returning to right lane')
            }
          }
          if (x <= S3_X - LANE_DIV - 0.25 && z > passZ + 4.0) {
            ov.phase = 3
            ov.completed = true
          }
        }
      }

      if (ov.completed) {
        stage = 13
      } else if (z >= PULLOVER_START_Z + 15) {
        // Ran into pull-over zone without completing overtake
        if (ov.phase === 0) {
          violate('ovMissed', '未按指令完成超车动作', 100, 'Did not complete overtake maneuver')
        } else if (ov.phase >= 1 && !ov.completed) {
          // Passed the slow car but did not return right before pull-over
          if (z <= passZ) {
            violate('ovMissed', '未按指令完成超车动作', 100, 'Did not complete overtake maneuver')
          }
        }
        stage = 13
      } else {
        if (ov.phase === 0) {
          if (!ov.wasInOuter && gap > 45) {
            zh = `请先驶入右侧外侧车道 · 前方 ${fmtDist(gap)}m 慢车准备超车`
            en = `Move to outer right lane · Slow car ${fmtDist(gap)} m ahead`
          } else {
            const sigZh = sigPromptZh(1, '左灯')
            const sigEn = sigPromptEn(1, 'Left')
            zh = `前方慢车（${fmtDist(gap)}m）请超车 · ${sigZh} · 向左观察并入左侧车道超越`
            en = `Overtake slow car (${fmtDist(gap)} m) · ${sigEn} · Look left & pass in left lane`
          }
        } else if (ov.phase === 1 || z - passZ < OVERTAKE_RETURN_GAP) {
          const lead = max(0, z - passZ)
          zh = `左侧车道超车中 · 超过慢车拉大安全距离（${round(lead)}/10m）后再向右回道`
          en = `Passing in left lane · Build safe gap (${round(lead)}/10 m) before returning right`
        } else {
          const sigZh = sigPromptZh(-1, '右灯')
          const sigEn = sigPromptEn(-1, 'Right')
          zh = `已安全超越慢车 · ${sigZh} · 向右观察驶回外侧车道`
          en = `Clear of slow car · ${sigEn} · Look right & return to outer lane`
        }
      }
    }

    if (stage === 13) {
      // Pull over in last 150 m southbound: z = -1400..-1250, right curb x = 613
      if (z >= PULLOVER_START_Z - 55) {
        if (look <= -LOOK_MIN) po.sawR = true
      }
      if (z >= PULLOVER_START_Z) po.enteredZone = true

      // Detect pull-over lateral shift toward right curb (x = 613)
      if (!po.moveInitiated && z >= PULLOVER_START_Z - 5) {
        const movingToCurb = x < SLOW_CAR_X - 0.45 || (angleDiff(a, PI) < -0.12 && x < SLOW_CAR_X - 0.15)
        if (movingToCurb) {
          po.moveInitiated = true
          po.sigChecked = true
          if (!hasSignal(-1)) {
            violate('poSigMissing', '靠边停车未使用右转向灯', 10, 'Right indicator not used for pull-over')
          } else if (activeSigDur(-1) < SIG_MIN_SEC) {
            violate('poSigShort', '靠边停车转向灯不足3秒', 10, 'Pull-over indicator held under 3 s')
          }
        }
      }

      // Check overshoot past finish line z = -1250
      if (z > FINISH_Z && !po.overshot) {
        po.overshot = true
        violate('poOvershoot', '未在规定150米距离内靠边停车', 100, 'Failed to pull over within 150 m zone')
      }

      // Check 1.0 s full stop inside pull-over zone (or after overshoot so practice can still conclude)
      if (z >= PULLOVER_START_Z && absV < STOP_V) {
        po.stopTimer += dt
        if (po.stopTimer >= PARK_STOP_SEC) {
          evaluatePullOver(x, z, a)
          parked = true
          stage = 14
        }
      } else {
        po.stopTimer = 0
      }

      if (!parked) {
        const curGapCm = round((min(corners.frX, corners.rrX) - FINISH_CURB_X) * 100)
        if (z < PULLOVER_START_Z) {
          const d = max(0, PULLOVER_START_Z - z)
          const sigZh = sigPromptZh(-1, '右灯')
          const sigEn = sigPromptEn(-1, 'Right')
          zh = `前方 ${fmtDist(d)}m 靠边停车区 · ${sigZh} · 向右观察准备靠边`
          en = `Pull-over zone in ${fmtDist(d)} m · ${sigEn} · Look right & prepare to pull over`
        } else if (po.stopTimer > 0.05) {
          zh = `保持停稳 ${po.stopTimer.toFixed(1)}/1.0s · 距路沿 ${curGapCm}cm（≤30cm最佳）`
          en = `Hold stop ${po.stopTimer.toFixed(1)}/1.0 s · Curb gap ${curGapCm} cm (target ≤30 cm)`
        } else {
          const rem = max(0, FINISH_Z - z)
          const sigZh = sigPromptZh(-1, '右灯')
          const sigEn = sigPromptEn(-1, 'Right')
          const lookZh = po.sawR ? '' : ' · 向右观察'
          const lookEn = po.sawR ? '' : ' · Look right'
          zh = `靠边停车（余 ${fmtDist(rem)}m）· ${sigZh}${lookZh} · 距路沿≤30cm停稳1s（当前${curGapCm}cm）`
          en = `Pull over (${fmtDist(rem)} m left) · ${sigEn}${lookEn} · Stop 1s ≤30 cm (now ${curGapCm} cm)`
        }
      }
    }

    if (stage === 14) {
      // Parked: hand off exit steps (handbrake, neutral, engine off, look left) to caller
      zh = `已靠边停稳（距路沿 ${po.curbGapCm}cm）· 请拉手刹、挂空挡、熄火并观察左侧下车`
      en = `Parked (${po.curbGapCm} cm from curb) · Handbrake, neutral, engine off & check left to exit`
    }

    return {
      zh,
      en,
      red,
      pedX,
      passZ,
      oncomingX,
      parked,
      distance,
      stage
    }
  }

  return {step}
}
