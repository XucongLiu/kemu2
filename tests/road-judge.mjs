import assert from 'node:assert/strict'
import {makeRoadJudge, ROAD_SPEC} from '../road-judge.js'

const {abs, atan2, cos, hypot, max, min, PI, sin} = Math
const DT = 0.01
const KMH = 3.6
const MS = 1 / 3.6

function angleDiff(a, b) {
  return atan2(sin(a - b), cos(a - b))
}

function clamp(v, lo, hi) {
  return max(lo, min(hi, v))
}

// Deterministic kinematic car simulator with exact 0.01 s steps matching road-judge world frame:
// nose = (-sin(a), -cos(a)), right = (cos(a), -sin(a)), positive look = left.
class DriverRig {
  constructor({manual = false} = {}) {
    this.manual = manual
    this.penalties = []
    this.judge = makeRoadJudge({
      manual,
      penalty: (zh, points, en) => {
        assert.equal(typeof zh, 'string', 'penalty zhReason must be string')
        assert.equal(typeof en, 'string', 'penalty enReason must be string')
        assert.ok(zh.length > 0 && en.length > 0, 'penalty reasons must be non-empty')
        assert.ok(Number.isFinite(points) && points > 0, 'penalty points must be positive number')
        this.penalties.push({zh, points, en, time: this.time, x: this.x, z: this.z, stage: this.last?.stage})
      }
    })
    this.x = 5.96
    this.z = 0
    this.a = 0
    this.v = 0
    this.gear = manual ? '1' : 'D'
    this.gas = 0
    this.brake = 0
    this.clutch = 0
    this.park = false
    this.signal = 0
    this.look = 0
    this.time = 0
    this.last = null
    this.stagesSeen = new Set()
    this.maxStage = -1
    this.pedMoved = false
    this.sawRed = false
    this.sawGreenAfterRed = false
    this.busMetInZone = false
    this.slowCarSpawnLead = null
    this.overtakeZ = null
  }

  tick(overrides = {}) {
    const dt = overrides.dt ?? DT
    if ('gear' in overrides) this.gear = overrides.gear
    if ('gas' in overrides) this.gas = overrides.gas
    if ('brake' in overrides) this.brake = overrides.brake
    if ('clutch' in overrides) this.clutch = overrides.clutch
    if ('park' in overrides) this.park = overrides.park
    if ('signal' in overrides) this.signal = overrides.signal
    if ('look' in overrides) this.look = overrides.look

    // Speed integration toward targetV if specified, else direct v/accel
    if ('v' in overrides) {
      this.v = overrides.v
    } else if ('targetV' in overrides) {
      const dv = overrides.targetV - this.v
      const maxRate = dv >= 0 ? (overrides.accelRate ?? 2.6) : (overrides.brakeRate ?? 4.5)
      this.v += clamp(dv, -maxRate * dt, maxRate * dt)
      this.gas = dv > 0.15 ? 0.55 : dv > -0.05 ? 0.15 : 0
      this.brake = dv < -0.2 ? 0.45 : (overrides.targetV === 0 && abs(this.v) < 0.2 ? 0.3 : 0)
    }

    if ('a' in overrides) {
      this.a = overrides.a
    } else if ('yawRate' in overrides) {
      this.a += overrides.yawRate * dt
    } else if ('targetA' in overrides) {
      const da = angleDiff(overrides.targetA, this.a)
      const maxYaw = overrides.maxYawRate ?? 1.4
      this.a += clamp(da, -maxYaw * dt, maxYaw * dt)
    }

    if ('x' in overrides) this.x = overrides.x
    else this.x += -sin(this.a) * this.v * dt

    if ('z' in overrides) this.z = overrides.z
    else this.z += -cos(this.a) * this.v * dt

    this.time += dt

    // Automatic C1 gear helper when not explicitly overridden
    if (this.manual && !('gear' in overrides) && !overrides.holdGear) {
      const kmh = abs(this.v) * KMH
      if (kmh < 12) this.gear = '1'
      else if (kmh < 23) this.gear = '2'
      else if (kmh < 34) this.gear = '3'
      else if (kmh < 44) this.gear = '4'
      else this.gear = '5'
    }

    const out = this.judge.step({
      x: this.x,
      z: this.z,
      a: this.a,
      v: this.v,
      gear: this.gear,
      gas: this.gas,
      brake: this.brake,
      clutch: this.clutch,
      park: this.park,
      signal: this.signal,
      look: this.look,
      dt,
      time: this.time
    })

    // Contract assertions on EVERY step call
    assert.equal(typeof out.zh, 'string', 'zh must be string')
    assert.equal(typeof out.en, 'string', 'en must be string')
    assert.ok(out.zh.length > 0 && out.en.length > 0, 'zh and en must be non-empty')
    assert.equal(typeof out.red, 'boolean', 'red must be boolean')
    assert.ok(Number.isFinite(out.pedX), `pedX must be finite: ${out.pedX}`)
    assert.ok(Number.isFinite(out.passZ), `passZ must be finite: ${out.passZ}`)
    assert.ok(Number.isFinite(out.oncomingX), `oncomingX must be finite: ${out.oncomingX}`)
    assert.equal(typeof out.parked, 'boolean', 'parked must be boolean')
    assert.ok(Number.isFinite(out.distance) && out.distance >= 0, `distance must be >=0: ${out.distance}`)
    assert.ok(Number.isInteger(out.stage) && out.stage >= 0, `stage must be non-negative int: ${out.stage}`)

    if (this.last) {
      assert.ok(out.stage >= this.last.stage, `stage regressed: ${this.last.stage} -> ${out.stage}`)
      assert.ok(out.distance >= this.last.distance - 1e-9, `distance regressed`)
    }
    this.stagesSeen.add(out.stage)
    this.maxStage = max(this.maxStage, out.stage)
    if (out.pedX < 6.0) this.pedMoved = true
    if (out.stage === 3 && this.z <= -655 && out.red) this.sawRed = true
    if (this.sawRed && out.stage === 3 && !out.red) this.sawGreenAfterRed = true
    if (out.stage === 7 && abs(this.x - out.oncomingX) < 12 && this.x >= 400 && this.x <= 500) {
      this.busMetInZone = true
    }
    if (this.slowCarSpawnLead === null && out.stage === 12) {
      this.slowCarSpawnLead = out.passZ - this.z
    }
    if (out.stage === 12 && this.overtakeZ === null && this.z >= out.passZ) {
      this.overtakeZ = this.z
    }

    this.last = out
    return out
  }

  // Smooth look-both-ways pulse (left 0.4 s, center 0.1 s, right 0.4 s, center)
  lookBothWays(baseFn, secondsEach = 0.35) {
    const n = Math.round(secondsEach / DT)
    for (let i = 0; i < n; i++) this.tick({...baseFn(), look: 0.65})
    for (let i = 0; i < 10; i++) this.tick({...baseFn(), look: 0})
    for (let i = 0; i < n; i++) this.tick({...baseFn(), look: -0.65})
    this.look = 0
  }

  lookSide(dir, baseFn, seconds = 0.35) {
    const n = Math.round(seconds / DT)
    for (let i = 0; i < n; i++) this.tick({...baseFn(), look: dir * 0.65})
    this.look = 0
  }

  // Steer gently to target lane X while driving North (a ≈ 0) or South (a ≈ PI)
  driveNorthTo(targetZ, targetX, targetV, opts = {}) {
    let guard = 0
    while (this.z > targetZ && guard++ < 60000) {
      const errX = targetX - this.x
      const desiredA = clamp(-errX * 0.16, -0.22, 0.22)
      const dyn = typeof opts === 'function' ? opts(this) : opts
      this.tick({targetA: desiredA, targetV, ...dyn})
    }
  }

  driveEastTo(targetX, targetZ, targetV, opts = {}) {
    let guard = 0
    while (this.x < targetX && guard++ < 60000) {
      const errZ = targetZ - this.z
      const desiredA = -PI / 2 + clamp(-errZ * 0.16, -0.22, 0.22)
      const dyn = typeof opts === 'function' ? opts(this) : opts
      this.tick({targetA: desiredA, targetV, ...dyn})
    }
  }

  driveSouthTo(targetZ, targetX, targetV, opts = {}) {
    let guard = 0
    while (this.z < targetZ && guard++ < 60000) {
      const errX = targetX - this.x
      const desiredA = PI + clamp(errX * 0.16, -0.22, 0.22)
      const dyn = typeof opts === 'function' ? opts(this) : opts
      this.tick({targetA: desiredA, targetV, ...dyn})
    }
  }

  // Exact circular arc turn: radius R, dir (+1 left / -1 right), total angle sweep rad
  driveArc(radius, dir, sweepRad, speed, opts = {}) {
    const steps = Math.round((radius * sweepRad) / (speed * DT))
    const yawRate = (dir * speed) / radius
    for (let i = 0; i < steps; i++) {
      const dyn = typeof opts === 'function' ? opts(this, i / steps) : opts
      this.tick({v: speed, yawRate, ...dyn})
    }
  }
}

// Run a complete Kemu3 route with optional fault-injection hooks!
function runFullRoute({manual = false, postUTurnKmh = 30, faults = {}} = {}) {
  const rig = new DriverRig({manual})
  const cruiseV = 34 * MS

  // ---- Stretch 1: Northbound x = 0, start at (5.96, 0) -> (5.25, -1050) ----
  // Merge smoothly into outer lane x = 5.25 and cruise toward crosswalk (-265)
  rig.driveNorthTo(-6, 5.65, 14 * MS)
  rig.driveNorthTo(-220, 5.25, cruiseV)

  // Stage 1: Crosswalk at z = -265
  if (!faults.skipCrosswalkLook) {
    rig.lookBothWays(() => ({targetA: 0, targetV: 24 * MS}))
  }
  if (faults.crosswalkFastNoYield) {
    rig.driveNorthTo(-278, 5.25, 36 * MS)
  } else if (faults.crosswalkStopOn) {
    rig.driveNorthTo(-261, 5.25, 22 * MS) // 4 m braking distance
    for (let i = 0; i < 320; i++) rig.tick({targetV: 0, targetA: 0})
    rig.driveNorthTo(-278, 5.25, 22 * MS)
  } else {
    // Slow down and stop before stop line (-258) to yield to pedestrian
    rig.driveNorthTo(-258, 5.25, 16 * MS)
    let waitGuard = 0
    while (rig.last.pedX > -0.5 && waitGuard++ < 1500) {
      rig.tick({targetV: 0, targetA: 0})
    }
    rig.driveNorthTo(-278, 5.25, 24 * MS)
  }

  // Stage 2: School zone at z = -490
  rig.driveNorthTo(-435, 5.25, cruiseV)
  if (!faults.skipSchoolLook) {
    rig.lookBothWays(() => ({targetA: 0, targetV: 25 * MS}))
  }
  const schoolV = faults.schoolSpeeding ? 36 * MS : 25 * MS
  rig.driveNorthTo(-512, 5.25, schoolV)

  // Stage 3: Signalized intersection at z = -720
  rig.driveNorthTo(-655, 5.25, cruiseV)
  if (faults.runRedLight) {
    if (!faults.skipLightLook) rig.lookBothWays(() => ({targetA: 0, targetV: 26 * MS}))
    rig.driveNorthTo(-735, 5.25, 26 * MS)
  } else {
    // Brake cleanly to stop behind stop line (z = -705) while light is red
    rig.driveNorthTo(-705, 5.25, 14 * MS)
    let lightGuard = 0
    while (rig.last.red && lightGuard++ < 1500) {
      rig.tick({targetV: 0, targetA: 0})
    }
    if (!faults.skipLightLook) {
      rig.lookBothWays(() => ({targetA: 0, targetV: 0}))
    }
    if (faults.stopInsideIntersection) {
      rig.driveNorthTo(-720, 5.25, 20 * MS)
      for (let i = 0; i < 320; i++) rig.tick({targetV: 0, targetA: 0})
      rig.driveNorthTo(-735, 5.25, 22 * MS)
    } else {
      rig.driveNorthTo(-735, 5.25, faults.lightSpeeding ? 36 * MS : 24 * MS)
    }
  }

  // Stage 4: Bus stop at z = -920
  rig.driveNorthTo(-865, 5.25, cruiseV)
  if (!faults.skipBusLook) {
    rig.lookBothWays(() => ({targetA: 0, targetV: 25 * MS}))
  }
  rig.driveNorthTo(-942, 5.25, faults.busSpeeding ? 36 * MS : 25 * MS)

  // Stage 5: Right turn at (0, -1050) into outer eastbound lane z = -1044.75
  const rtSignal = faults.noRightTurnSig ? 0 : -1
  rig.driveNorthTo(-995, 5.25, 24 * MS)
  const rtSigDelayZ = faults.shortRightTurnSig ? -1028 : -996
  rig.driveNorthTo(-1039.5, 5.25, 18 * MS, (r) => ({
    signal: r.z <= rtSigDelayZ ? rtSignal : 0,
    look: (r.z < -1005 && r.z > -1012) ? 0.65 : (r.z < -1016 && r.z > -1023) ? -0.65 : 0
  }))
  // Smooth 90-degree right turn arc (R = 5.25 m) from (5.25, -1039.5) to (10.5, -1044.75)
  rig.a = 0
  rig.x = 5.25
  rig.z = -1039.5
  rig.driveArc(5.25, -1, PI / 2, 18 * MS, {signal: rtSignal})
  rig.a = -PI / 2
  const rtExitZ = faults.rtWrongExitLane ? -1048.25 : -1044.75
  rig.driveEastTo(32, rtExitZ, 24 * MS, {signal: 0})

  // ---- Stretch 2: Eastbound along z = -1050 ----
  // Stage 6: Lane change left (x = 130..360) from z = -1044.75 to z = -1048.25
  rig.driveEastTo(130, -1044.75, 32 * MS)
  if (faults.skipLaneChange) {
    rig.driveEastTo(370, -1044.75, 32 * MS)
  } else {
    const lcSig = faults.noLaneChangeSig ? 0 : 1
    const lcHoldSec = faults.shortLaneChangeSig ? 1.5 : 3.2
    const holdSteps = Math.round(lcHoldSec / DT)
    for (let i = 0; i < holdSteps; i++) {
      const doLook = !faults.noLaneChangeLook && i >= 40 && i < 80
      rig.tick({targetA: -PI / 2, targetV: 30 * MS, signal: lcSig, look: doLook ? 0.65 : 0})
    }
    // Smooth lane change left from -1044.75 to -1048.25 over ~35 m
    rig.driveEastTo(rig.x + 42, -1048.25, 30 * MS, {signal: lcSig, look: 0})
    rig.signal = 0
  }

  // Stage 7: Pass oncoming bus (x = 400..500, bus west at z = -1055.25)
  rig.driveEastTo(395, -1048.25, 32 * MS, {signal: 0})
  const oncV = faults.oncomingSpeeding ? 42 * MS : 28 * MS
  const oncZ = faults.oncomingHitBus ? -1054.5 : faults.oncomingHugCenter ? -1049.2 : -1048.0
  rig.driveEastTo(515, oncZ, oncV)

  // Stage 8: Left turn at (620, -1050) from inner lane z = -1048.25 into inner north lane x = 621.75
  const ltSig = faults.noLeftTurnSig ? 0 : 1
  rig.driveEastTo(555, -1048.25, 24 * MS)
  const ltSigStartX = faults.shortLeftTurnSig ? 604 : 556
  rig.driveEastTo(613.0, -1048.25, 18 * MS, (r) => ({
    signal: r.x >= ltSigStartX ? ltSig : 0,
    look: (r.x > 572 && r.x < 578) ? 0.65 : (r.x > 582 && r.x < 588) ? -0.65 : 0
  }))
  // Clean left turn arc centered at (613, -1057), R = 8.75 m -> exits at (621.75, -1057) heading North!
  rig.a = -PI / 2
  rig.x = 613.0
  rig.z = -1048.25
  rig.driveArc(8.75, +1, PI / 2, 18 * MS, {signal: ltSig})
  rig.a = 0
  const ltExitX = faults.ltWrongExitLane ? 625.25 : 621.75
  rig.driveNorthTo(-1090, ltExitX, 24 * MS, {signal: 0})

  // ---- Stretch 3: Northbound along x = 620 ----
  // Stage 9: Straight driving test z = -1150..-1300
  rig.driveNorthTo(-1148, 621.75, 26 * MS)
  if (faults.straightDrift) {
    rig.driveNorthTo(-1225, 622.55, 26 * MS)
    rig.driveNorthTo(-1305, 621.75, 26 * MS)
  } else {
    rig.driveNorthTo(-1305, 621.75, 26 * MS)
  }

  // Stage 10: Gear test z = -1310..-1660
  if (faults.skipGearTest) {
    rig.driveNorthTo(-1670, 621.75, 28 * MS)
  } else if (manual) {
    // C1 sequential 2 -> 3 -> 4 -> 5 (>40 km/h) -> 4 -> 3 -> 2
    const seq = faults.skipGear4
      ? [['2', 20], ['3', 28], ['5', 44], ['4', 36], ['3', 26], ['2', 18]]
      : [['2', 20], ['3', 28], ['4', 36], ['5', 44], ['4', 35], ['3', 26], ['2', 18]]
    rig.driveNorthTo(-1315, 621.75, 20 * MS, {gear: '2', holdGear: true})
    for (const [g, targetKmh] of seq) {
      // Brief clutch press while changing gear
      for (let i = 0; i < 12; i++) rig.tick({targetA: 0, targetV: targetKmh * MS, clutch: 1, gear: g, holdGear: true})
      // Engage gear and reach target speed cleanly
      for (let i = 0; i < 180; i++) {
        rig.tick({targetA: 0, targetV: targetKmh * MS, clutch: 0, gear: g, holdGear: true})
        if (i >= 50 && abs(rig.v - targetKmh * MS) < 0.6) break
      }
    }
    rig.driveNorthTo(-1670, 621.75, 26 * MS)
  } else {
    // C2 automatic: accelerate > 40 km/h then decelerate <= 30 km/h
    rig.driveNorthTo(-1440, 621.75, 44 * MS)
    rig.driveNorthTo(-1560, 621.75, 26 * MS)
    rig.driveNorthTo(-1670, 621.75, 28 * MS)
  }

  // Stage 11: Merge right to outer lane x = 625.25, then left U-turn at z = -2050
  rig.driveNorthTo(-1750, 621.75, 26 * MS)
  for (let i = 0; i < 320; i++) {
    const doLook = i >= 40 && i < 80
    rig.tick({targetA: 0, targetV: 24 * MS, signal: -1, look: doLook ? -0.65 : 0})
  }
  rig.driveNorthTo(rig.z - 40, 625.25, 24 * MS, {signal: -1, look: 0})
  rig.signal = 0

  // Approach U-turn in outer lane x = 625.25
  const utStartX = faults.utInnerStart ? 621.75 : 625.25
  const utSig = faults.noUTurnSig ? 0 : 1
  rig.driveNorthTo(-2005, utStartX, 22 * MS)
  const utSigZ = faults.shortUTurnSig ? -2042 : -2006
  rig.driveNorthTo(-2048, utStartX, 14 * MS, (r) => ({
    signal: r.z <= utSigZ ? utSig : 0,
    gear: manual ? (faults.utHighGear ? '3' : '1') : 'D',
    holdGear: manual,
    look: (!faults.skipUTurnLook && r.z < -2010 && r.z > -2014) ? 0.65
      : (!faults.skipUTurnLook && r.z < -2022 && r.z > -2026) ? -0.65 : 0
  }))
  // 180-degree left U-turn arc in bulb: from (625.25, -2048) to (614.75, -2048), R = 5.25 m!
  rig.a = 0
  rig.x = utStartX
  rig.z = -2048
  const utV = faults.utFast ? 30 * MS : 13 * MS
  const utR = utStartX > 623 ? 5.25 : 3.5
  rig.driveArc(utR, +1, PI, utV, {
    signal: utSig,
    gear: manual ? (faults.utHighGear ? '3' : '1') : 'D',
    holdGear: manual
  })
  rig.a = PI
  rig.signal = 0

  // ---- Stretch 4: Southbound along x = 620 ----
  // Stage 12: Catch up & overtake slow car (passZ in outer lane x = 614.75)
  const sbV = postUTurnKmh * MS
  // Clear the turning bulb to trigger the slower vehicle before judging its gap.
  rig.driveSouthTo(-2020,614.75,sbV)
  // Drive south in outer lane until within ~38 m of slow car
  let catchGuard = 0
  while (rig.last.stage === 12 && (rig.last.passZ - rig.z) > 38 && rig.z < -1420 && catchGuard++ < 30000) {
    const errX = 614.75 - rig.x
    rig.tick({targetA: PI + clamp(errX * 0.16, -0.2, 0.2), targetV: sbV, signal: 0})
  }

  if (faults.skipOvertake) {
    // Stay behind slow car or crawl straight into pull-over zone
    rig.driveSouthTo(-1390, 614.75, 10 * MS)
  } else if (faults.overtakeCollide) {
    // Ram into the slow car directly in outer lane
    let ramGuard = 0
    while (rig.z < rig.last.passZ + 2 && ramGuard++ < 5000) {
      rig.tick({targetA: PI, targetV: 35 * MS})
    }
    // Then pull around and continue to finish
    rig.driveSouthTo(rig.z + 30, 618.25, 28 * MS, {signal: 1})
    rig.driveSouthTo(-1420, 614.75, 28 * MS, {signal: -1})
  } else {
    // Hold left indicator 3.2 s + look left while closing in
    const ovLeftSig = faults.noOvLeftSig ? 0 : 1
    const ovLeftHold = faults.shortOvLeftSig ? 1.5 : 3.2
    const leftSteps = Math.round(ovLeftHold / DT)
    for (let i = 0; i < leftSteps; i++) {
      const gap = rig.last.passZ - rig.z
      const paceV = gap < 16 ? min(sbV, 14 * MS) : sbV
      const doLook = !faults.noOvLeftLook && i >= 30 && i < 75
      rig.tick({targetA: PI, targetV: paceV, signal: ovLeftSig, look: doLook ? 0.65 : 0})
    }
    // Pull out left into inner southbound lane x = 618.25
    rig.driveSouthTo(rig.z + 28, 618.25, max(sbV, 26 * MS), {signal: ovLeftSig, look: 0})
    rig.signal = 0

    // Pass the slow car cleanly until >= 12 m ahead (or cut in early if faulted)
    const targetLead = faults.ovCutIn ? 4.0 : 12.0
    let passGuard = 0
    while (rig.z < rig.last.passZ + targetLead && passGuard++ < 20000) {
      const errX = 618.25 - rig.x
      rig.tick({targetA: PI + clamp(errX * 0.16, -0.2, 0.2), targetV: max(sbV, 28 * MS), signal: 0})
    }

    // Hold right signal 3.2 s + look right before merging back into outer lane x = 614.75
    const ovRightSig = faults.noOvRightSig ? 0 : -1
    const ovRightHold = faults.ovCutIn ? 0.2 : 3.2
    const rightSteps = Math.round(ovRightHold / DT)
    for (let i = 0; i < rightSteps; i++) {
      const doLook = !faults.noOvRightLook && i >= 20 && i < 65
      rig.tick({targetA: PI, targetV: max(sbV, 24 * MS), signal: ovRightSig, look: doLook ? -0.65 : 0})
    }
    rig.driveSouthTo(rig.z + 28, 614.75, 24 * MS, {signal: ovRightSig, look: 0})
    rig.signal = 0
  }

  // Stage 13: Pull over in last 150 m southbound (z = -1400..-1250, right curb x = 613)
  if (rig.z < -1445) {
    rig.driveSouthTo(-1445, 614.75, 24 * MS, {signal: 0})
  }
  const poSig = faults.noPullOverSig ? 0 : -1
  const poHold = faults.shortPullOverSig ? 1.5 : 3.2
  for (let i = 0; i < Math.round(poHold / DT); i++) {
    const doLook = !faults.noPullOverLook && i >= 30 && i < 75
    rig.tick({targetA: PI, targetV: 18 * MS, signal: poSig, look: doLook ? -0.65 : 0})
  }

  const parkZ = faults.pullOverOvershoot ? -1240 : -1330
  const parkX = faults.pullOverX ?? 614.00 // 614.00 - 0.852 - 613 = 0.148 m (14.8 cm)
  const parkA = faults.pullOverA ?? PI

  rig.driveSouthTo(parkZ - 12, parkX, 14 * MS, {signal: poSig, look: 0})
  rig.driveSouthTo(parkZ, parkX, 5 * MS, {signal: poSig, look: 0})

  // Brake to stop and hold for 1.0 s
  for (let i = 0; i < 80; i++) {
    rig.tick({targetV: 0, targetA: parkA, signal: poSig})
    if (abs(rig.v) < 0.02) break
  }
  // Verify parked is NOT premature at 0.5 s of stop
  for (let i = 0; i < 50; i++) {
    rig.tick({v: 0, a: parkA, x: parkX, z: parkZ, signal: poSig})
  }
  const parkedAtHalfSec = rig.last.parked

  // Finish holding stop past 1.0 s
  for (let i = 0; i < 65; i++) {
    rig.tick({v: 0, a: parkA, x: parkX, z: parkZ, signal: poSig})
  }

  return {rig, parkedAtHalfSec}
}

function hasPenalty(penalties, substr, expectedPts = null) {
  return penalties.some((p) =>
    (p.en.includes(substr) || p.zh.includes(substr)) &&
    (expectedPts === null || p.points === expectedPts)
  )
}

// =========================================================================
// Test Suite
// =========================================================================

// 1. Clean full-route C1 (manual) run -> 0 penalties, full stage progression, parked=true
{
  const {rig, parkedAtHalfSec} = runFullRoute({manual: true, postUTurnKmh: 30})
  assert.deepEqual(rig.penalties, [], `Clean C1 run had unexpected penalties: ${JSON.stringify(rig.penalties)}`)
  assert.equal(parkedAtHalfSec, false, 'parked must remain false at 0.5 s stop')
  assert.equal(rig.last.parked, true, 'parked must become true after 1.0 s stop in pull-over zone')
  assert.equal(rig.last.stage, 14, 'final stage should be 14')
  assert.ok(rig.last.distance > 3300 && rig.last.distance < 3650, `unexpected route distance: ${rig.last.distance}`)
  for (let s = 0; s <= 14; s++) {
    assert.ok(rig.stagesSeen.has(s), `stage ${s} was never visited in clean C1 run`)
  }
  assert.ok(rig.pedMoved, 'pedestrian should animate across crosswalk')
  assert.ok(rig.sawRed && rig.sawGreenAfterRed, 'traffic light should cycle red then green')
  assert.ok(rig.busMetInZone, 'oncoming bus should meet car inside x=400..500')
  assert.ok(rig.slowCarSpawnLead >= 85 && rig.slowCarSpawnLead <= 115, `slow car lead should be ~100 m, got ${rig.slowCarSpawnLead}`)
  assert.ok(rig.overtakeZ !== null && rig.overtakeZ >= -1760 && rig.overtakeZ <= -1520, `overtake should happen near z=-1640, got ${rig.overtakeZ}`)
  // Extra ticks after parked must stay parked with no extra penalties
  for (let i = 0; i < 50; i++) rig.tick({v: 0, park: true, gear: 'N'})
  assert.equal(rig.last.parked, true)
  assert.equal(rig.penalties.length, 0)
  console.log(`PASS 1: Clean C1 manual run (dist=${rig.last.distance.toFixed(0)}m, overtakeZ=${rig.overtakeZ.toFixed(0)}, lead=${rig.slowCarSpawnLead.toFixed(0)}m, 0 penalties)`)
}

// 2. Clean full-route C2 (automatic) run -> 0 penalties
{
  const {rig} = runFullRoute({manual: false, postUTurnKmh: 32})
  assert.deepEqual(rig.penalties, [], `Clean C2 run had unexpected penalties: ${JSON.stringify(rig.penalties)}`)
  assert.equal(rig.last.parked, true)
  assert.equal(rig.last.stage, 14)
  console.log(`PASS 2: Clean C2 automatic run (dist=${rig.last.distance.toFixed(0)}m, 0 penalties)`)
}

// 3. Overtake feasibility across slow (20 km/h) and fast (40 km/h) return speeds
{
  for (const spd of [20, 40]) {
    const {rig} = runFullRoute({manual: false, postUTurnKmh: spd})
    assert.deepEqual(rig.penalties, [], `Overtake at ${spd} km/h had unexpected penalties: ${JSON.stringify(rig.penalties)}`)
    assert.equal(rig.last.parked, true)
    assert.ok(rig.overtakeZ !== null && rig.overtakeZ < -1440, `Overtake at ${spd} km/h did not finish before pull-over: ${rig.overtakeZ}`)
  }
  console.log('PASS 3: Overtake possible across 20..40 km/h southbound speeds')
}

// 4. Crosswalk violations: failure to yield, speeding, missing look, stopping on crosswalk
{
  const {rig} = runFullRoute({faults: {crosswalkFastNoYield: true, skipCrosswalkLook: true}})
  assert.ok(hasPenalty(rig.penalties, 'yield to pedestrian', 100), 'missing pedestrian yield penalty')
  assert.ok(hasPenalty(rig.penalties, '30 km/h at crosswalk', 100), 'missing crosswalk speed penalty')
  assert.ok(hasPenalty(rig.penalties, 'look both ways at crosswalk', 100), 'missing crosswalk look penalty')
  assert.equal(rig.last.parked, true, 'must allow continuing to finish after failure')

  const {rig: rigStop} = runFullRoute({faults: {crosswalkStopOn: true}})
  assert.ok(hasPenalty(rigStop.penalties, 'Stopped inside crosswalk', 100), 'missing stop-on-crosswalk penalty')
  console.log('PASS 4: Crosswalk violations & continue-after-failure')
}

// 5. School zone & bus stop violations
{
  const {rig} = runFullRoute({faults: {schoolSpeeding: true, skipSchoolLook: true, busSpeeding: true, skipBusLook: true}})
  assert.ok(hasPenalty(rig.penalties, '30 km/h in school zone', 100))
  assert.ok(hasPenalty(rig.penalties, 'look both ways in school zone', 100))
  assert.ok(hasPenalty(rig.penalties, '30 km/h at bus stop', 100))
  assert.ok(hasPenalty(rig.penalties, 'look both ways at bus stop', 100))
  assert.equal(rig.last.parked, true)
  console.log('PASS 5: School zone & bus stop speed/observation violations')
}

// 6. Traffic light violations: running red light, stopping in box, speeding
{
  const {rig: r1} = runFullRoute({faults: {runRedLight: true, skipLightLook: true}})
  assert.ok(hasPenalty(r1.penalties, 'Ran red light', 100), 'missing red-light penalty')
  assert.ok(hasPenalty(r1.penalties, 'look both ways at intersection', 100))
  assert.equal(r1.last.parked, true)

  const {rig: r2} = runFullRoute({faults: {stopInsideIntersection: true}})
  assert.ok(hasPenalty(r2.penalties, 'Stopped inside intersection', 100), 'missing stop-in-intersection penalty')

  const {rig: r3} = runFullRoute({faults: {lightSpeeding: true}})
  assert.ok(hasPenalty(r3.penalties, '30 km/h through intersection', 100))
  console.log('PASS 6: Traffic light intersection violations')
}

// 7. Right turn, lane change, oncoming traffic, left turn violations (3s indicators, lanes, bus collision)
{
  const {rig: r1} = runFullRoute({
    faults: {
      shortRightTurnSig: true,
      rtWrongExitLane: true,
      shortLaneChangeSig: true,
      noLaneChangeLook: true,
      oncomingSpeeding: true,
      oncomingHugCenter: true,
      shortLeftTurnSig: true,
      ltWrongExitLane: true
    }
  })
  assert.ok(hasPenalty(r1.penalties, 'Right turn indicator held under 3 s', 10))
  assert.ok(hasPenalty(r1.penalties, 'Right turn did not stay in outer lane', 10))
  assert.ok(hasPenalty(r1.penalties, 'Lane change indicator held under 3 s', 10))
  assert.ok(hasPenalty(r1.penalties, 'look left before lane change', 100))
  assert.ok(hasPenalty(r1.penalties, 'passing oncoming traffic', 100))
  assert.ok(hasPenalty(r1.penalties, 'center line during oncoming pass', 100))
  assert.ok(hasPenalty(r1.penalties, 'Left turn indicator held under 3 s', 10))
  assert.ok(hasPenalty(r1.penalties, 'Left turn did not enter inner northbound lane', 10))
  assert.equal(r1.last.parked, true)

  const {rig: r2} = runFullRoute({faults: {skipLaneChange: true, noRightTurnSig: true, noLeftTurnSig: true}})
  assert.ok(hasPenalty(r2.penalties, 'Right indicator not used for right turn', 10))
  assert.ok(hasPenalty(r2.penalties, 'Did not complete left lane change', 100))
  assert.ok(hasPenalty(r2.penalties, 'Left indicator not used for left turn', 10))

  const {rig: r3} = runFullRoute({faults: {oncomingHitBus: true}})
  assert.ok(hasPenalty(r3.penalties, 'Collided with oncoming bus', 100))
  console.log('PASS 7: Turning, 3s indicators, lane change & oncoming traffic violations')
}

// 8. Straight driving, C1 gear test (incomplete + skipped gear), U-turn & overtake violations
{
  const {rig: r1} = runFullRoute({
    manual: true,
    faults: {
      straightDrift: true,
      skipGear4: true,
      shortUTurnSig: true,
      utFast: true,
      utHighGear: true,
      skipUTurnLook: true,
      shortOvLeftSig: true,
      noOvLeftLook: true,
      ovCutIn: true,
      noOvRightLook: true
    }
  })
  assert.ok(hasPenalty(r1.penalties, 'straight-line test', 100))
  assert.ok(hasPenalty(r1.penalties, 'Skipped gear while upshifting', 10))
  assert.ok(hasPenalty(r1.penalties, 'U-turn left indicator held under 3 s', 10))
  assert.ok(hasPenalty(r1.penalties, 'Speed too high during U-turn', 100))
  assert.ok(hasPenalty(r1.penalties, 'low gear (1st/2nd) for U-turn', 10))
  assert.ok(hasPenalty(r1.penalties, 'look both ways during U-turn', 100))
  assert.ok(hasPenalty(r1.penalties, 'Overtake left indicator held under 3 s', 10))
  assert.ok(hasPenalty(r1.penalties, 'look left before overtaking', 100))
  assert.ok(hasPenalty(r1.penalties, 'Cut back in front', 100))
  assert.ok(hasPenalty(r1.penalties, 'look right before returning', 100))
  assert.equal(r1.last.parked, true)

  const {rig: r2} = runFullRoute({manual: true, faults: {skipGearTest: true, skipOvertake: true, utInnerStart: true, noUTurnSig: true}})
  assert.ok(hasPenalty(r2.penalties, '2→5 (>40 km/h)→2 gear test', 100))
  assert.ok(hasPenalty(r2.penalties, 'start U-turn from outer lane', 10))
  assert.ok(hasPenalty(r2.penalties, 'Left indicator not used before U-turn', 10))
  assert.ok(hasPenalty(r2.penalties, 'Did not complete overtake', 100))

  const {rig: r3} = runFullRoute({faults: {overtakeCollide: true}})
  assert.ok(hasPenalty(r3.penalties, 'Collided with slow vehicle', 100))
  console.log('PASS 8: Straight driving, C1 gears, U-turn & overtake violations')
}

// 9. Pull-over curb gap precision (car W=1.704, L=4.501, curb x=613) + overshoot + signal/look
{
  // 9a: 38 cm gap -> -10 pts (x = 613 + 0.852 + 0.38 = 614.232)
  const {rig: r38} = runFullRoute({faults: {pullOverX: 614.232}})
  assert.ok(hasPenalty(r38.penalties, 'over 30 cm from right curb', 10), `Expected >30cm penalty: ${JSON.stringify(r38.penalties)}`)
  assert.ok(!hasPenalty(r38.penalties, 'over 50 cm'), '38 cm must not trigger >50 cm')
  assert.equal(r38.last.parked, true)

  // 9b: 65 cm gap -> -10 pts per the supplied parking rule (x = 613 + 0.852 + 0.65 = 614.502)
  const {rig: r65} = runFullRoute({faults: {pullOverX: 614.502}})
  assert.ok(hasPenalty(r65.penalties, 'over 30 cm from right curb', 10))
  assert.equal(r65.last.parked, true)

  // 9c: Over right curb -> -100 pts (x = 613.78 -> right edge = 612.928, -7.2 cm over curb)
  const {rig: rCurb} = runFullRoute({faults: {pullOverX: 613.78}})
  assert.ok(hasPenalty(rCurb.penalties, 'Parked over right curb', 100))
  assert.equal(rCurb.last.parked, true)

  // 9d: Angled car at x=614.00 with 8 deg yaw error -> halfL * sin(8 deg) = 0.313 m -> front/rear swings over curb!
  const {rig: rAng} = runFullRoute({faults: {pullOverX: 614.00, pullOverA: PI + 0.14}})
  assert.ok(hasPenalty(rAng.penalties, 'Parked over right curb', 100), `Expected angled corner over curb: ${JSON.stringify(rAng.penalties)}`)

  // 9e: Overshoot z = -1250 + missing signal & look -> penalized yet still sets parked=true
  const {rig: rOver} = runFullRoute({faults: {pullOverOvershoot: true, noPullOverSig: true, noPullOverLook: true}})
  assert.ok(hasPenalty(rOver.penalties, '150 m zone', 100))
  assert.ok(hasPenalty(rOver.penalties, 'Right indicator not used for pull-over', 10))
  assert.ok(hasPenalty(rOver.penalties, 'look right before pulling over', 100))
  assert.equal(rOver.last.parked, true)
  console.log('PASS 9: Pull-over curb gap geometry (W=1.704, L=4.501), overshoot & signals')
}

// 10. Global continuous rules + anti-spam verification
{
  const rig = new DriverRig({manual: true})
  // Drive north on Stretch 1 and trigger each continuous rule over extended duration to verify once-per-violation (no spam!)
  // 10a: Cross double yellow line (x = -0.3) for 2 seconds -> must fire ONCE
  rig.driveNorthTo(-40, 5.25, 25 * MS)
  for (let i = 0; i < 200; i++) rig.tick({x: -0.3, z: -40 - i * 0.05, a: 0, v: 5, gear: '2', holdGear: true})
  const centerHits = rig.penalties.filter((p) => p.en.includes('double yellow'))
  assert.equal(centerHits.length, 1, `Expected 1 double-yellow penalty (no spam), got ${centerHits.length}`)

  // 10b: Off-road over right curb (x = 7.5) for 2 seconds -> must fire ONCE
  for (let i = 0; i < 200; i++) rig.tick({x: 7.5, z: -55 - i * 0.05, a: 0, v: 5, gear: '2', holdGear: true})
  const offHits = rig.penalties.filter((p) => p.en.includes('Over curb'))
  assert.equal(offHits.length, 1, `Expected 1 off-road penalty (no spam), got ${offHits.length}`)

  // 10c: Straddle dashed divider (x = 3.5) for 7.5 s -> fires ONCE
  for (let i = 0; i < 750; i++) rig.tick({x: 3.5, z: -70 - i * 0.06, a: 0, v: 6, gear: '2', holdGear: true})
  const straddleHits = rig.penalties.filter((p) => p.en.includes('Straddled lane divider'))
  assert.equal(straddleHits.length, 1, `Expected 1 straddle penalty, got ${straddleHits.length}`)

  // 10d: Normal 1.5 s glance does NOT trigger look-away; 2.6 s look-away triggers ONCE
  for (let i = 0; i < 150; i++) rig.tick({x: 5.25, z: -120 - i * 0.05, a: 0, v: 5, gear: '2', look: 0.8, holdGear: true})
  assert.equal(rig.penalties.filter((p) => p.en.includes('Looked away')).length, 0, '1.5 s glance must not trigger look-away')
  for (let i = 0; i < 20; i++) rig.tick({x: 5.25, z: -128 - i * 0.05, a: 0, v: 5, gear: '2', look: 0, holdGear: true})
  for (let i = 0; i < 260; i++) rig.tick({x: 5.25, z: -130 - i * 0.05, a: 0, v: 5, gear: '2', look: 0.8, holdGear: true})
  assert.equal(rig.penalties.filter((p) => p.en.includes('Looked away')).length, 1, '2.6 s look-away must fire once')

  // 10e: Neutral coasting for 2.5 s -> fires ONCE
  for (let i = 0; i < 250; i++) rig.tick({x: 5.25, z: -145 - i * 0.05, a: 0, v: 5, gear: 'N', clutch: 0, look: 0, holdGear: true})
  assert.equal(rig.penalties.filter((p) => p.en.includes('Coasting in neutral')).length, 1)

  // 10f: C1 gear-speed mismatch (1st gear at 35 km/h for 6 s) -> -10 then -100, once each
  for (let i = 0; i < 600; i++) rig.tick({x: 5.25, z: -158 - i * 0.05, a: 0, v: 35 * MS, gear: '1', clutch: 0, holdGear: true})
  assert.equal(rig.penalties.filter((p) => p.en === 'Gear and speed mismatch').length, 1)
  assert.equal(rig.penalties.filter((p) => p.en === 'Prolonged gear-speed mismatch').length, 1)

  // 10g: Speeding > 62 km/h, simultaneous pedals, handbrake drive, reversing
  for (let i = 0; i < 240; i++) {
    rig.tick({x: 5.25, z: -190, a: 0, v: 68 * MS, gear: '5', gas: 0.8, brake: 0.8, park: true, holdGear: true})
  }
  assert.ok(hasPenalty(rig.penalties, 'Exceeded 60 km/h', 100))
  assert.ok(hasPenalty(rig.penalties, 'Throttle and brake pressed together', 10))
  assert.ok(hasPenalty(rig.penalties, 'Driving with handbrake engaged', 10))

  for (let i = 0; i < 150; i++) rig.tick({x: 5.25, z: -190 + i * 0.02, a: 0, v: -2.0, gear: 'R', gas: 0.2, brake: 0, park: false, holdGear: true})
  assert.ok(hasPenalty(rig.penalties, 'Illegal reversing', 100))
  console.log('PASS 10: Global continuous rules, C1 gear mismatch & anti-spam')
}

// 11. Sanity check exported ROAD_SPEC dimensions
assert.equal(ROAD_SPEC.carWidth, 1.704)
assert.equal(ROAD_SPEC.carLength, 4.501)
assert.equal(ROAD_SPEC.roadWidth, 14)
assert.equal(ROAD_SPEC.landmarks.finishCurbX, 613)
console.log('PASS 11: ROAD_SPEC geometry constants verified')

console.log('\nALL road-judge TESTS PASSED')
