// Adjustable suspension shared by the yard car and the rally car.
// The spring rate is set as the body's natural frequency (Hz) and damping as a fraction of
// critical damping, so both read the same whatever the car's mass. Comfort cars sit near
// 1.2-1.5 Hz, sporty road cars near 2-2.5 Hz and track cars near 3 Hz.
const {PI} = Math

export const SUSPENSION_DEFAULT = {hz: 2.3, zeta: .65}
export const suspension = {...SUSPENSION_DEFAULT}

export function setSuspension(hz, zeta) {
  suspension.hz = Math.min(3.5, Math.max(1, +hz || SUSPENSION_DEFAULT.hz))
  suspension.zeta = Math.min(1.2, Math.max(.1, +zeta || SUSPENSION_DEFAULT.zeta))
}

// Both models' load gains were tuned for the first springs (105 s^-2, about 1.63 Hz), so a load
// is the body offset those springs gave. A stiffer spring now holds the same load with less travel.
const BASE_RATE = 105

// Moves one corner spring a step: ground is the road under the wheel (m), load the dive, squat
// or roll offset at the base rate (m). Semi-implicit Euler is stable here up to 3.5 Hz at 60 Hz.
export function corner(spring, ground, load, dt) {
  const w = 2 * PI * suspension.hz, k = w * w, c = 2 * suspension.zeta * w
  spring.velocity += (k * (ground - spring.travel) + BASE_RATE * load - c * spring.velocity) * dt
  spring.travel += spring.velocity * dt
}

// How quickly the body's pitch carries weight between the axles (1/s). Stiffer, better damped
// springs settle sooner. The default 2.3 Hz gives the 19/s the rally model was tuned with.
export const transferRate = () => 6.2 + 5.6 * suspension.hz * (.7 + .46 * suspension.zeta)
