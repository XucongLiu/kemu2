'use strict'

const assert = require('node:assert')
const path = require('node:path')
const {pathToFileURL} = require('node:url')

const WB = 2.604
const MAX_STEER = Math.atan(WB / (Math.sqrt(5.65 ** 2 - WB ** 2) - 0.73))
const flat = () => 0

const SURFACES = {
  asphalt: {kind: 'asphalt', grip: 1.0},
  wet:     {kind: 'wet',     grip: 0.78},
  gravel:  {kind: 'gravel',  grip: 0.65},
  snow:    {kind: 'snow',    grip: 0.40},
  grass:   {kind: 'grass',   grip: 0.50}
}

async function main() {
  const modUrl = pathToFileURL(path.resolve(__dirname, '../rally-dynamics.js')).href
  const {rallyChassis, rallyDynamics} = await import(modUrl)

  function drive(seconds, inputs, surfaceKind = 'asphalt', dt = 0.01, onStep = null) {
    const s = {x: 0, z: 0, a: 0, v: 0, k: 0, wheel: 0, c: 1, chassis: rallyChassis()}
    const surfFn = typeof surfaceKind === 'function' ? surfaceKind : () => SURFACES[surfaceKind]
    const steps = Math.round(seconds / dt)
    for (let i = 0; i < steps; i++) {
      const t = i * dt
      const inp = inputs(t, s) || {}
      rallyDynamics(s, dt, {
        wb: WB,
        maxSteer: MAX_STEER,
        manual: false,
        gear: 'D',
        gas: 0,
        brake: 0,
        steer: 0,
        handbrake: 0,
        wheelDevice: false,
        engine: true,
        height: flat,
        surface: surfFn,
        ...inp
      })
      if (onStep) onStep(t + dt, s)
    }
    return s
  }

  // 1 & 9 helper: 0 -> 100 km/h on asphalt in 'D' at full throttle
  function accel0to100(dt = 0.01) {
    let t100 = null
    drive(20, () => ({gear: 'D', gas: 1}), 'asphalt', dt, (t, s) => {
      if (t100 === null && s.v >= 100 / 3.6) t100 = t
    })
    assert(t100 !== null, `Failed to reach 100 km/h at dt=${dt}`)
    return t100
  }

  // 1. 0 -> 100 km/h
  const t100 = accel0to100(0.01)

  // 2. Top speed after 70 s at full gas on asphalt
  let topMs = 0
  drive(70, () => ({gear: 'D', gas: 1}), 'asphalt', 0.01, (t, s) => {
    if (s.v > topMs) topMs = s.v
  })
  const topKmh = topMs * 3.6

  // 3. Braking from 100 km/h on asphalt and snow
  function brakeTest(surfaceKind) {
    let braking = false, stopped = false
    let startX = 0, startZ = 0, startA = 0
    let stopDist = 0, maxDa = 0
    drive(70, (t, s) => {
      if (!braking && s.v >= 100 / 3.6) {
        braking = true
        startX = s.x; startZ = s.z; startA = s.a
      }
      return braking ? {gear: 'D', gas: 0, brake: 1} : {gear: 'D', gas: 1}
    }, surfaceKind, 0.01, (t, s) => {
      if (braking && !stopped) {
        maxDa = Math.max(maxDa, Math.abs(s.a - startA))
        if (s.v <= 0.05) {
          stopped = true
          stopDist = Math.hypot(s.x - startX, s.z - startZ)
        }
      }
    })
    assert(stopped, `Car did not stop within 70 s on ${surfaceKind}`)
    return {stopDist, maxDa}
  }
  const brakeAsphalt = brakeTest('asphalt')
  const brakeSnow = brakeTest('snow')
  const snowBrakeRatio = brakeSnow.stopDist / brakeAsphalt.stopDist

  // 4. Steady circle at 60 km/h on asphalt and snow
  function circleTest(surfaceKind) {
    const targetV = 60 / 3.6
    let t0 = null, peakLat = 0
    drive(35, (t, s) => {
      if (t0 === null && s.v >= targetV) t0 = t
      if (t0 === null) return {gear: 'D', gas: 1}
      const elapsed = t - t0
      if (elapsed > 8) return {gear: 'D', gas: 0, brake: 1}
      const err = targetV - s.v
      return {
        gear: 'D',
        gas: Math.max(0, Math.min(1, 0.2 + err * 0.6)),
        brake: Math.max(0, Math.min(1, -err * 0.4)),
        steer: Math.min(1, elapsed / 8)
      }
    }, surfaceKind, 0.01, (t, s) => {
      if (t0 !== null && t - t0 <= 8 + 1e-6) {
        peakLat = Math.max(peakLat, Math.abs(s.v * s.r))
      }
    })
    assert(t0 !== null, `Failed to reach 60 km/h on ${surfaceKind}`)
    return peakLat
  }
  const peakLatAsphalt = circleTest('asphalt')
  const peakLatSnow = circleTest('snow')

  // 5. Handbrake turn on gravel from 50 km/h
  let hbT0 = null, hbA0 = 0, hbMaxDa = 0, hbEndKmh = null
  drive(15, (t, s) => {
    if (hbT0 === null && s.v >= 50 / 3.6) { hbT0 = t; hbA0 = s.a }
    if (hbT0 === null) return {gear: 'D', gas: 1}
    const dtPhase = t - hbT0
    return dtPhase < 1.5
      ? {gear: 'D', gas: 0, steer: 1, handbrake: 1}
      : {gear: 'D', gas: 0, steer: 0, handbrake: 0}
  }, 'gravel', 0.01, (t, s) => {
    if (hbT0 !== null && t - hbT0 <= 3.0 + 1e-6) {
      hbMaxDa = Math.max(hbMaxDa, Math.abs(s.a - hbA0))
      hbEndKmh = Math.hypot(s.v, s.vy) * 3.6
    }
  })
  assert(hbT0 !== null, 'Failed to reach 50 km/h on gravel')

  // 6. Low speed: idle creep in 'D' and turning radius in 'R'
  const sCreep = drive(10, () => ({gear: 'D', gas: 0, brake: 0}), 'asphalt')
  const creepKmh = sCreep.v * 3.6

  let revDist = 0, prevX = 0, prevZ = 0
  const sRev = drive(8, () => ({gear: 'R', gas: 0.3, steer: 1}), 'asphalt', 0.01, (t, s) => {
    revDist += Math.hypot(s.x - prevX, s.z - prevZ)
    prevX = s.x; prevZ = s.z
  })
  const revRadius = revDist / Math.abs(sRev.a)

  // 7. Keyboard stability at 120 km/h on asphalt with full steer held 2 s
  let kbT0 = null, kbMaxVyRatio = 0
  drive(20, (t, s) => {
    if (kbT0 === null && s.v >= 120 / 3.6) kbT0 = t
    if (kbT0 === null) return {gear: 'D', gas: 1, wheelDevice: false}
    const err = 120 / 3.6 - s.v
    return {
      gear: 'D',
      gas: Math.max(0, Math.min(1, 0.35 + err * 0.4)),
      steer: 1,
      wheelDevice: false
    }
  }, 'asphalt', 0.01, (t, s) => {
    if (kbT0 !== null && t - kbT0 <= 2.0 + 1e-6 && s.v > 1) {
      kbMaxVyRatio = Math.max(kbMaxVyRatio, Math.abs(s.vy) / s.v)
    }
  })
  assert(kbT0 !== null, 'Failed to reach 120 km/h on asphalt')

  // 8. 200 s random-input fuzz across all gears & surfaces switching every 5 s
  let seed = 1337
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const surfKinds = ['asphalt', 'wet', 'gravel', 'snow', 'grass']
  const autoGears = ['P', 'R', 'N', 'D']
  const manGears = ['R', 'N', '1', '2', '3', '4', '5']
  let curSurf = surfKinds[0], nextSurfSwitch = 5, nextInpSwitch = 0
  let curInp = {manual: false, gear: 'D', gas: 0, brake: 0, steer: 0, handbrake: 0, wheelDevice: false, engine: true}
  let fuzzMaxU = 0

  function assertAllFinite(obj, label) {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'number') {
        assert(Number.isFinite(v), `Non-finite number at ${label}.${k}: ${v}`)
      } else if (Array.isArray(v)) {
        for (let idx = 0; idx < v.length; idx++) assertAllFinite(v[idx], `${label}.${k}[${idx}]`)
      } else if (v && typeof v === 'object') {
        assertAllFinite(v, `${label}.${k}`)
      }
    }
  }

  drive(200, (t) => {
    if (t >= nextSurfSwitch) {
      curSurf = surfKinds[Math.floor(t / 5) % surfKinds.length]
      nextSurfSwitch += 5
    }
    if (t >= nextInpSwitch) {
      const manual = rand() < 0.5
      const gears = manual ? manGears : autoGears
      curInp = {
        manual,
        gear: gears[Math.floor(rand() * gears.length)],
        gas: rand() < 0.75 ? rand() : 0,
        brake: rand() < 0.35 ? rand() : 0,
        steer: rand() * 2 - 1,
        handbrake: rand() < 0.15 ? 1 : 0,
        wheelDevice: rand() < 0.4,
        engine: rand() < 0.9
      }
      nextInpSwitch = t + 0.3 + rand() * 1.7
    }
    return curInp
  }, () => SURFACES[curSurf], 0.01, (t, s) => {
    fuzzMaxU = Math.max(fuzzMaxU, Math.abs(s.v))
    assert(Math.abs(s.v) < 70, `Fuzz speed |u|=${Math.abs(s.v).toFixed(2)} >= 70 at t=${t.toFixed(2)}`)
    assertAllFinite(s, 'state')
  })

  // 9. dt sensitivity (dt = 0.005 vs dt = 0.01)
  const t100Fine = accel0to100(0.005)
  const dtRelDiff = Math.abs(t100Fine - t100) / t100

  // Print summary table
  const rows = [
    ['1. 0->100 km/h (asphalt)',     `${t100.toFixed(2)} s`,                   '8.5 - 14.0 s'],
    ['2. Top speed (70 s asphalt)',  `${topKmh.toFixed(1)} km/h`,              '165 - 215 km/h'],
    ['3a. Brake 100->0 (asphalt)',   `${brakeAsphalt.stopDist.toFixed(1)} m`,  '34 - 50 m'],
    ['3b. Brake 100->0 (snow/asph)', `${brakeSnow.stopDist.toFixed(1)} m (${snowBrakeRatio.toFixed(2)}x)`, '>= 1.90x'],
    ['3c. Brake yaw drift (max)',    `${Math.max(brakeAsphalt.maxDa, brakeSnow.maxDa).toFixed(4)} rad`, '< 0.05 rad'],
    ['4a. Circle peak |u*r| asph',   `${peakLatAsphalt.toFixed(2)} m/s^2`,     '7.5 - 10.5 m/s^2'],
    ['4b. Circle peak |u*r| snow',   `${peakLatSnow.toFixed(2)} m/s^2`,        '2.8 - 4.5 m/s^2'],
    ['5. Handbrake gravel (da / v)', `${hbMaxDa.toFixed(2)} rad / ${hbEndKmh.toFixed(1)} km/h`, '> 1.6 rad / < 30 km/h'],
    ['6a. Idle creep (D, 10 s)',     `${creepKmh.toFixed(2)} km/h`,            '(0, 9] km/h'],
    ['6b. Reverse path radius',      `${revRadius.toFixed(2)} m`,              '4.5 - 6.5 m'],
    ['7. Keyboard 120 km/h |vy|/u',  `${kbMaxVyRatio.toFixed(3)}`,             '< 0.350'],
    ['8. 200 s fuzz max |u|',        `${fuzzMaxU.toFixed(2)} m/s`,             '< 70 m/s, finite'],
    ['9. dt 0.005 vs 0.01 diff',     `${(dtRelDiff * 100).toFixed(2)} %`,      '< 4.00 %']
  ]
  console.log('\nRally Physics Verification')
  console.log('-------------------------------------------------------------------')
  for (const [name, val, target] of rows) {
    console.log(`${name.padEnd(30)} | ${val.padEnd(20)} | ${target}`)
  }
  console.log('-------------------------------------------------------------------')

  // Assertions
  assert(t100 >= 8.5 && t100 <= 14, `1. 0->100 time out of range: ${t100}`)
  assert(topKmh >= 165 && topKmh <= 215, `2. Top speed out of range: ${topKmh}`)
  assert(brakeAsphalt.stopDist >= 34 && brakeAsphalt.stopDist <= 50, `3. Asphalt brake dist out of range: ${brakeAsphalt.stopDist}`)
  assert(snowBrakeRatio >= 1.9, `3. Snow/asphalt brake ratio too low: ${snowBrakeRatio}`)
  assert(brakeAsphalt.maxDa < 0.05 && brakeSnow.maxDa < 0.05, `3. Braking yaw drift too large: ${brakeAsphalt.maxDa}, ${brakeSnow.maxDa}`)
  assert(peakLatAsphalt >= 7.5 && peakLatAsphalt <= 10.5, `4. Asphalt circle peak |u*r| out of range: ${peakLatAsphalt}`)
  assert(peakLatSnow >= 2.8 && peakLatSnow <= 4.5, `4. Snow circle peak |u*r| out of range: ${peakLatSnow}`)
  assert(hbMaxDa > 1.6, `5. Handbrake heading change too small: ${hbMaxDa}`)
  assert(hbEndKmh < 30, `5. Handbrake end speed too high: ${hbEndKmh}`)
  assert(creepKmh > 0 && creepKmh <= 9, `6. Idle creep speed out of range: ${creepKmh}`)
  assert(revRadius >= 4.5 && revRadius <= 6.5, `6. Reverse turning radius out of range: ${revRadius}`)
  assert(kbMaxVyRatio < 0.35, `7. Keyboard 120 km/h |vy|/u too high: ${kbMaxVyRatio}`)
  assert(fuzzMaxU < 70, `8. Fuzz max |u| >= 70: ${fuzzMaxU}`)
  assert(dtRelDiff < 0.04, `9. dt sensitivity too high: ${(dtRelDiff * 100).toFixed(2)}%`)

  console.log('rally physics OK')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
