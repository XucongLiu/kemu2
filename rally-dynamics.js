// High-speed single-track ("bicycle") rally vehicle dynamics: a turbocharged four-wheel-drive
// rally car, about 300 hp and 1.32 t with its crew.
// World plane: x/z with y up; heading s.a has forward f=(-sin a, -cos a), left l=(-cos a, sin a).
// SI units; designed for fixed-step semi-implicit integration at dt = 0.01 s.

import {corner, transferRate} from './suspension.js'

const {abs, sign, min, max, sin, cos, tan, atan, atan2, sqrt, exp, hypot, PI} = Math
const clamp = (v, lo, hi) => max(lo, min(hi, v))
const clip = (v, lim) => max(-lim, min(lim, v))

// Vehicle & drivetrain constants
const M = 1320, IZ = 1720, A_AXLE = 1.354, B_AXLE = 1.25, H_CG = .52, RW = .302, G = 9.81
const GEARS = [3.2, 2.3, 1.7, 1.28, .97], REV_RATIO = 3.2, FINAL = 4.06, EFF = .9
const IDLE = 900, REV_LIMIT = 7400, MAX_RPM = 7500, PACEJKA_C = 1.35
// Share of the drive that goes to the front axle, and the part of an axle's grip that the
// differentials let the engine use. The rest is kept for cornering.
const FRONT_DRIVE = .45, TRACTION = .86
const UP_SHIFT = .09, DOWN_SHIFT = .12
const RPM_PER_MS = FINAL * 60 / (2 * PI * RW)

const SURF_B = {asphalt: 11, wet: 10, gravel: 7.5, snow: 7, grass: 6}
const SURF_ROLL = {asphalt: 0, wet: 0, gravel: .022, snow: .028, grass: .05}
const SURF_GRIP = {asphalt: 1, wet: .78, gravel: .65, snow: .4, grass: .5}

// Full-throttle engine torque curve (Nm), linear between control points; cut above rev limiter.
function engineTorque(rpm) {
  if (rpm > REV_LIMIT) return 0
  if (rpm <= 1000) return 170
  if (rpm <= 3400) return 170 + (rpm - 1000) * (260 / 2400)
  if (rpm <= 4800) return 430
  return 430 - (rpm - 4800) * (150 / 2600)
}

export function rallyChassis() {
  return {
    springs: [-1, 1].flatMap(side => [-1.354, 1.25].map(z => ({
      z, x: side * (z < 0 ? .73 : .75), travel: 0, velocity: 0, spin: 0, ground: 0, ready: false
    }))),
    roll: 0, pitch: 0, lift: 0, accel: 0, lateral: 0, yawRate: 0,
    rpm: IDLE, gas: 0, brake: 0, slope: 0, slip: 0, autoGear: 1, shiftTimer: 0, shiftCooldown: 0
  }
}

export function rallyDynamics(s, dt, p) {
  if (!(dt > 0)) return
  const m = s.chassis
  const L = p.wb || (A_AXLE + B_AXLE), a = A_AXLE, b = L - a
  const maxSteer = p.maxSteer || .546, manual = !!p.manual, gear = p.gear ?? 'D'
  const engine = p.engine !== false, height = p.height || (() => 0)
  const rawGas = clamp(p.gas || 0, 0, 1), rawBrake = clamp(p.brake || 0, 0, 1)
  const rawSteer = clamp(p.steer || 0, -1, 1), hb = (p.handbrake || 0) > .5
  const wheelDevice = !!p.wheelDevice

  if (s.vy === undefined) s.vy = 0
  if (s.r === undefined) s.r = 0
  if (s.wheel === undefined) s.wheel = 0
  if (m.autoGear === undefined) m.autoGear = 1
  if (m.shiftTimer === undefined) m.shiftTimer = 0
  if (m.shiftCooldown === undefined) m.shiftCooldown = 0
  if (m.slip === undefined) m.slip = 0
  if (m.slope === undefined) m.slope = 0

  let u = s.v || 0, vy = s.vy, r = s.r
  const oldU = u

  // Smoothed pedals and shift timers
  m.gas += (rawGas - m.gas) * (1 - exp(-dt * 11))
  m.brake += (rawBrake - m.brake) * (1 - exp(-dt * 20))
  m.shiftTimer = max(0, m.shiftTimer - dt)
  m.shiftCooldown = max(0, m.shiftCooldown - dt)

  // Road surface and longitudinal grade (height takes z first, surface takes x first)
  const surf = (p.surface ? p.surface(s.x, s.z) : null) || {kind: 'asphalt', grip: 1}
  const kind = surf.kind || 'asphalt'
  const mu = max(.05, surf.grip ?? SURF_GRIP[kind] ?? 1)
  const B = SURF_B[kind] ?? 11
  const rollCoeff = .013 + (SURF_ROLL[kind] ?? 0)
  const ca = cos(s.a), sa = sin(s.a)
  const grade = (height(s.z + ca * b, s.x + sa * b) - height(s.z - ca * a, s.x - sa * a)) / L
  const slope = atan(-grade) // positive uphill

  // Steering: direct on wheel hardware; filtered, speed-sensitive + counter-steer assist on keys
  if (wheelDevice) {
    s.wheel = rawSteer
  } else {
    const returning = abs(rawSteer) < abs(s.wheel) || rawSteer * s.wheel < 0
    s.wheel += clip(rawSteer - s.wheel, (returning ? 3.5 : 2.2) * dt)
  }
  const speedFactor = max(.16, 1 / (1 + (u / 16) ** 2))
  let delta = maxSteer * s.wheel * (wheelDevice ? 1 : speedFactor)
  if (!wheelDevice) {
    const csBlend = clamp((u - 5) / 10, 0, 1) * (hb ? .35 : 1)
    delta += .92 * atan2(vy - b * r, max(abs(u), 5)) * csBlend
  }
  delta = clip(delta, maxSteer)

  // Gearbox (automatic 5-speed in 'D', sequential 1..5 in manual, auto-clutch never stalls)
  let dir = 0, ratio = 0
  if (gear === 'R') {
    dir = -1; ratio = REV_RATIO; m.autoGear = -1
  } else if (gear === 'P' || gear === 'N') {
    m.autoGear = 0
  } else if (!manual && gear === 'D') {
    dir = 1
    if (m.autoGear < 1) {
      m.autoGear = 1
      while (m.autoGear < 5 && abs(u) * GEARS[m.autoGear - 1] * RPM_PER_MS > 6400) m.autoGear++
    }
    if (engine && m.shiftCooldown <= 1e-6) {
      const upRpm = m.gas > .85 ? 7050 : 3000 + 3600 * m.gas
      const dnRpm = 1700 + 1900 * m.gas
      const lowerShaft = m.autoGear > 1 ? abs(u) * GEARS[m.autoGear - 2] * RPM_PER_MS : 99999
      if (m.autoGear < 5 && m.rpm > upRpm) {
        m.autoGear++; m.shiftTimer = UP_SHIFT; m.shiftCooldown = .35
      } else if (m.autoGear > 1 && (m.rpm < dnRpm || (m.gas > .9 && lowerShaft < 6000))) {
        m.autoGear--; m.shiftTimer = DOWN_SHIFT; m.shiftCooldown = .3
      }
    }
    ratio = GEARS[m.autoGear - 1]
  } else {
    const g = clamp(Math.round(Number(gear)) || 0, 0, 5)
    if (g > m.autoGear && m.autoGear > 0) m.shiftTimer = UP_SHIFT
    else if (g && g < m.autoGear) m.shiftTimer = DOWN_SHIFT
    m.autoGear = g
    if (g >= 1) { dir = 1; ratio = GEARS[g - 1] }
  }

  // Engine speed (slipping converter/auto-clutch at launch, decays to 0 if engine off)
  if (engine) {
    const shaft = dir !== 0 && ratio > 0 ? abs(u) * ratio * RPM_PER_MS : 0
    const targetRpm = min(MAX_RPM, dir !== 0 && ratio > 0
      ? max(shaft, IDLE + m.gas * 3700 * clamp(1 - shaft / 5200, 0, 1))
      : IDLE + m.gas * 5200)
    m.rpm = clamp(m.rpm + (targetRpm - m.rpm) * (1 - exp(-dt * (targetRpm > m.rpm ? 14 : 10))), 0, MAX_RPM)
  } else {
    m.rpm *= exp(-dt * 6)
  }

  // Low-speed kinematic vs dynamic blend (reverse stays kinematic; high-vy spins stay dynamic)
  const speed = hypot(u, vy)
  const parkHold = (gear === 'P' && speed < .5) || (hb && speed < .3)
  const revBlend = u < 0 ? (gear === 'R' ? 0 : clamp((abs(vy) - 1) / 2, 0, 1)) : 1
  const dynW = clamp((speed - 1.5) / 2.5, 0, 1) * revBlend

  let rawSlip = 0
  if (parkHold) {
    u = 0; vy = 0; r = 0
  } else {
    // Axle normal loads with longitudinal weight transfer from smoothed body acceleration
    const minFz = .15 * M * G, fzf0 = M * G * b / L, fzr0 = M * G * a / L
    const dF = clamp(M * m.accel * H_CG / L, -(fzr0 - minFz), fzf0 - minFz)
    const Fzf = fzf0 - dF, Fzr = fzr0 + dF

    // Drive force, automatic idle creep (~6 km/h), and off-throttle engine braking
    let fDrive = 0, fEb = 0
    if (engine && dir !== 0 && ratio > 0 && m.shiftTimer <= 1e-6) {
      const creepV = 1.9
      const creepT = (!manual && (m.autoGear === 1 || m.autoGear === -1) && dir * u < creepV)
        ? 24 * (1 - clamp(dir * u / creepV, 0, 1)) * (1 - m.gas) : 0
      const driveT = (u <= -8 && dir < 0) ? 0 : engineTorque(m.rpm) * m.gas + creepT
      const gearGain = ratio * FINAL * EFF / RW
      fDrive = dir * driveT * gearGain
      if (dir * u > .1 && m.rpm > IDLE + 200) {
        fEb = -sign(u) * (18 + .011 * m.rpm) * (1 - m.gas) * gearGain
      }
    }

    // Brakes (68/32 split, ABS clamped at 0.95*mu*Fz per axle) and handbrake (locks rear wheels)
    const parkBrake = gear === 'P' ? .5 * M * G : 0
    const fbfMax = .68 * 1.05 * M * G * m.brake + parkBrake
    const fbrMax = hb ? .8 * mu * Fzr : .32 * 1.05 * M * G * m.brake + parkBrake
    const fGrav = -M * G * sin(slope)
    const bSign = abs(u) > .02 ? sign(u) : sign(fDrive + fGrav)

    // Friction circle: clamp longitudinal axle forces first, then derive lateral capacity D
    const frontCap = mu * Fzf, rearCap = mu * Fzr
    const driveF = clip(fDrive * FRONT_DRIVE, TRACTION * frontCap)
    const driveR = hb ? 0 : clip(fDrive * (1 - FRONT_DRIVE), TRACTION * rearCap)
    const Fxf = clip(driveF + fEb * .5 - bSign * fbfMax, .95 * frontCap)
    const Fxr = clip(driveR + (hb ? 0 : fEb * .5) - bSign * fbrMax, .95 * rearCap)
    const Df = sqrt(max(0, frontCap * frontCap - Fxf * Fxf))
    const Dr = hb ? .45 * rearCap : sqrt(max(0, rearCap * rearCap - Fxr * Fxr))

    // Slip angles and Pacejka-style lateral forces per axle
    const uRef = max(abs(u), 1)
    const af = delta - atan2(vy + a * r, uRef)
    const ar = -atan2(vy - b * r, uRef)
    const Fyf = Df * sin(PACEJKA_C * atan(B * af))
    const Fyr = Dr * sin(PACEJKA_C * atan(B * ar))

    // Longitudinal integration: clip passive resistance so brakes & rolling never reverse motion
    const cd = cos(delta), sd = sin(delta)
    const fAct = driveF * cd + driveR - dynW * Fyf * sd + fGrav - .42 * u * abs(u)
    const fRes = abs(Fxf - driveF) * cd + abs(Fxr - driveR) + rollCoeff * M * G
    const uMid = u + (fAct / M + dynW * vy * r) * dt
    u = uMid - clip(uMid, (fRes / M) * dt)
    if ((gear === 'R' || dynW < .01) && u < -8) u = -8

    // Lateral & yaw integration: blend kinematic bicycle at low speed with dynamic model at speed
    const vyKin = vy * exp(-dt / .08), rKin = u * tan(delta) / L
    const fyFront = Fxf * sd + Fyf * cd
    const vyDyn = vy + ((fyFront + Fyr) / M - u * r) * dt
    const rDyn = r + ((a * fyFront - b * Fyr) / IZ) * dt
    vy = clip(vyKin + (vyDyn - vyKin) * dynW, 25)
    r = clip(rKin + (rDyn - rKin) * dynW, 4)

    // Tyre slip indicator (0 = gripping, 1 = full slide / wheelspin / locked rear)
    const latSlip = dynW * clamp((B * max(abs(af), abs(ar)) - 1.1) / 1.9, 0, 1)
    const spinSlip = clamp((abs(fDrive) - .9 * (frontCap + rearCap)) / max(.5 * (frontCap + rearCap), 1), 0, 1)
    rawSlip = max(latSlip, spinSlip, hb ? clamp(speed / 3, 0, 1) : 0)
  }

  // Semi-implicit world pose integration
  const fx = -sin(s.a), fz = -cos(s.a), lx = -cos(s.a), lz = sin(s.a)
  s.x += (u * fx + vy * lx) * dt
  s.z += (u * fz + vy * lz) * dt
  s.a += r * dt
  s.v = u; s.vy = vy; s.r = r; s.k = tan(delta) / L

  // Smoothed telemetry for renderer & audio
  const bodyAccel = clip((u - oldU) / dt - dynW * vy * r, 25)
  m.accel += (bodyAccel - m.accel) * (1 - exp(-dt * transferRate()))
  m.lateral += (u * r - m.lateral) * (1 - exp(-dt * 17))
  m.yawRate = r; m.slope = slope
  m.slip += (rawSlip - m.slip) * (1 - exp(-dt * 15))

  // Four corner springs (suspension.js, adjustable) give body roll, pitch and lift
  const ca2 = cos(s.a), sa2 = sin(s.a)
  m.lift = m.pitch = m.roll = 0
  for (const spring of m.springs) {
    const {x, z} = spring
    const roadZ = s.z + z * ca2 - x * sa2
    if (!(hb && z > 0)) spring.spin -= u * dt / RW
    const ground = height(roadZ, s.x + x * ca2 + z * sa2)
    spring.ground = ground
    const load = -m.accel * z * .0052 - m.lateral * x * .0095
    if (!spring.ready) { spring.travel = ground; spring.ready = true }
    corner(spring, ground, load, dt)
    spring.travel = ground + clip(spring.travel - ground, .11)
    m.lift += spring.travel * .25
    m.pitch += (z < 0 ? 1 : -1) * spring.travel / (2 * L)
    m.roll += spring.travel / (4 * x)
  }
  m.pitch = atan(m.pitch)
  m.roll = atan(m.roll)
}
