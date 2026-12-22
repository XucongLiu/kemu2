import * as T from 'three'
import { BIOMES } from './biomes.js'
import { addLandmarks } from './landmarks.js'

const PI = Math.PI, TAU = PI * 2, HW = 3.5
const GRIP = { asphalt: 1.0, wet: 0.74, gravel: 0.62, snow: 0.36, grass: 0.5 }

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const sig = t => 1 / (1 + Math.exp(-t))
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t) }
const wrapAng = a => a > PI ? a - TAU : a < -PI ? a + TAU : a
const matStd = p => new T.MeshStandardMaterial(p)
const C = hex => new T.Color(hex)

function hash2(ix, iz) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) | 0
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1
}

function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10)
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1)
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

function fbm(x, z) {
  let v = 0, amp = 0.5333333, freq = 1
  for (let o = 0; o < 4; o++) { v += amp * vnoise(x * freq, z * freq); freq *= 2.03; amp *= 0.5 }
  return v
}

function parseHexRGB(css, fallback = '#8f1d21') {
  const s = String(css || fallback).trim().replace(/^#/, '')
  const hex = s.length === 3 ? s.replace(/./g, '$&$&') : s
  const n = parseInt(hex, 16)
  if (!Number.isFinite(n)) return [143, 29, 33]
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function scaleCss(css, mul, add = 0) {
  const [r, g, b] = parseHexRGB(css)
  return `rgb(${clamp(Math.round(r * mul + add), 0, 255)},${clamp(Math.round(g * mul + add), 0, 255)},${clamp(Math.round(b * mul + add), 0, 255)})`
}

function gaussSmooth(src, sigma, step) {
  const n = src.length, r = Math.ceil((sigma * 3) / step), w = new Float32Array(r * 2 + 1)
  let sum = 0
  for (let k = -r; k <= r; k++) { const t = (k * step) / sigma; sum += (w[k + r] = Math.exp(-0.5 * t * t)) }
  for (let k = 0; k < w.length; k++) w[k] /= sum
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) { let acc = 0; for (let k = -r; k <= r; k++) acc += w[k + r] * src[(i + k + n) % n]; out[i] = acc }
  return out
}

function mkGeo(pos, idx, nor, uv, col) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  if (nor) g.setAttribute('normal', new T.BufferAttribute(nor, 3))
  if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  if (col) g.setAttribute('color', new T.BufferAttribute(col, 3))
  g.setIndex(idx instanceof T.BufferAttribute ? idx : new T.BufferAttribute(idx, 1))
  if (!nor) g.computeVertexNormals()
  return g
}

function mergeGeos(list) {
  const hasUV = !!list[0].attributes.uv, hasCol = !!list[0].attributes.color
  let totV = 0, totI = 0
  for (const g of list) { const vc = g.attributes.position.count; totV += vc; totI += g.index ? g.index.count : vc }
  const pos = new Float32Array(totV * 3), nor = new Float32Array(totV * 3)
  const uv = hasUV ? new Float32Array(totV * 2) : null, col = hasCol ? new Float32Array(totV * 3) : null
  const idx = totV > 65535 ? new Uint32Array(totI) : new Uint16Array(totI)
  for (let vOff = 0, iOff = 0, gi = 0; gi < list.length; gi++) {
    const g = list[gi], p = g.attributes.position, vc = p.count
    pos.set(p.array, vOff * 3); nor.set(g.attributes.normal.array, vOff * 3)
    if (hasUV) uv.set(g.attributes.uv.array, vOff * 2); if (hasCol) col.set(g.attributes.color.array, vOff * 3)
    if (g.index) { const ia = g.index.array; for (let k = 0; k < ia.length; k++) idx[iOff++] = ia[k] + vOff }
    else for (let k = 0; k < vc; k++) idx[iOff++] = k + vOff
    vOff += vc; g.dispose()
  }
  return mkGeo(pos, idx, nor, uv, col)
}

function buildCSR(xs, zs, n, minX, minZ, cols, rows, cell) {
  const nCells = cols * rows, cnt = new Int32Array(nCells), off = new Int32Array(nCells + 1), idx = new Int32Array(n)
  const cid = i => clamp(Math.floor((zs[i] - minZ) / cell), 0, rows - 1) * cols + clamp(Math.floor((xs[i] - minX) / cell), 0, cols - 1)
  for (let i = 0; i < n; i++) cnt[cid(i)]++
  for (let k = 0; k < nCells; k++) off[k + 1] = off[k] + cnt[k]
  cnt.fill(0)
  for (let i = 0; i < n; i++) { const id = cid(i); idx[off[id] + cnt[id]++] = i }
  return { off, idx }
}

// Fallback metadata if BIOMES entry is absent; BIOMES from ./biomes.js always takes precedence.
const FALLBACK_BIOMES = [
  { id: 'canyon', zh: '红岩峡谷', en: 'Red Canyon', surface: 'gravel', accent: '#d96b38', weather: 0, night: false },
  { id: 'dunes',  zh: '金色沙海', en: 'Golden Dunes', surface: 'gravel', accent: '#e5a94c', weather: 0, night: false },
  { id: 'marsh',  zh: '迷雾湿地', en: 'Misty Marsh', surface: 'wet', accent: '#4ea38a', weather: 1, night: false },
  { id: 'maple',  zh: '红枫山道', en: 'Maple Pass', surface: 'asphalt', accent: '#d9532f', weather: 2, night: false },
  { id: 'snow',   zh: '冰川雪岭', en: 'Glacier Snow', surface: 'snow', accent: '#8fc8f5', weather: 3, night: false },
  { id: 'rain',   zh: '雨夜都市', en: 'Night Rain City', surface: 'wet', accent: '#4ec5ff', weather: 1, night: true },
  { id: 'coast',  zh: '蔚蓝海岸', en: 'Azure Coast', surface: 'asphalt', accent: '#2aa7cc', weather: 0, night: false },
  { id: 'sakura', zh: '樱花山谷', en: 'Sakura Valley', surface: 'asphalt', accent: '#f29cb8', weather: 0, night: false },
]

// 8 distinct original circuits (non-self-intersecting, collinear launch straights, autopilot-safe curvature & grades).
const CIRCUITS = [
  // 0: canyon — Red-Rock Canyon Horseshoe & Western Switchback Climb (gravel, clear)
  {
    id: 'canyon', surface: 'gravel', offSurface: 'gravel', maxGrade: 0.085, water: -60, roadClearWater: 2.0,
    roadHex: 0xa6694a, roadCss: '#a6694a', roadRough: 1.0, roadMetal: 0, roadEnv: 0.35, vergeHex: 0xbf784d,
    markings: false, railStyle: 'canyon', railK: 0.011, snowBanks: false,
    atmo: { fog: 0xebb98b, density: 0.0026, sun: 0xffd296, sunI: 2.75, amb: 0.86, cloud: 0.02 },
    skirtY: (x, z, py) => py + 12 + 16 * Math.abs(Math.sin(Math.atan2(z, x) * 5 + 0.6)),
    waterSpec: null,
    natural(x, z) {
      const plateau = 34 * sig((-z - 360) / 140) + 18 * sig((-x - 520) / 130) * sig((-z + 60) / 150)
      const dxM = x - 120, dzM = z + 140
      const mesa = 68 * Math.exp(-((dxM * dxM) / 52000 + (dzM * dzM) / 42000))
      const raw = plateau + mesa + 9 * fbm(x / 230, z / 230)
      return raw + 2.2 * Math.sin(raw * 0.36)
    },
    points: [
      [-160, -660], [0, -660], [160, -660], [320, -660], [460, -650],
      [590, -590], [700, -490], [760, -360], [710, -230], [740, -100], [840, 10], [870, 140], [810, 260],
      [690, 340], [560, 370], [460, 460], [490, 580], [410, 680], [280, 690], [160, 610], [50, 530],
      [-80, 560], [-180, 660], [-310, 690], [-440, 640], [-520, 530],
      [-510, 410], [-450, 300], [-520, 200], [-650, 160], [-780, 190], [-880, 130], [-900, 10], [-820, -80],
      [-690, -110], [-620, -200], [-670, -310], [-790, -370], [-850, -480],
      [-780, -590], [-650, -650], [-500, -660], [-330, -660],
    ],
  },
  // 1: dunes — Golden Erg Dunes, East Amphitheater & Turquoise Oasis (gravel, clear)
  {
    id: 'dunes', surface: 'gravel', offSurface: 'gravel', maxGrade: 0.08, water: -14, roadClearWater: 2.2,
    roadHex: 0xc5a170, roadCss: '#c5a170', roadRough: 0.98, roadMetal: 0, roadEnv: 0.35, vergeHex: 0xd8ad6f,
    markings: false, railStyle: 'dunes', railK: 0.015, snowBanks: false,
    atmo: { fog: 0xf4d5a3, density: 0.0025, sun: 0xffe2a8, sunI: 2.85, amb: 0.92, cloud: 0.0 },
    skirtY: (x, z, py) => py + 8 + 14 * Math.sin(Math.atan2(z, x) * 4 + 1.1),
    waterSpec: { x: 50, z: 390, w: 380, d: 280, color: 0x1d8a8e, rough: 0.1, metal: 0.25 },
    natural(x, z) {
      const dxO = x - 50, dzO = z - 390
      const oasisDip = -32 * Math.exp(-((dxO * dxO) / 28000 + (dzO * dzO) / 18000))
      const saltFlat = sig((x - 780) / 85) * sig((220 - z) / 120) * sig((z + 500) / 120)
      const ridge1 = 12 * Math.sin(x / 145 + 0.55 * Math.sin(z / 190))
      const ridge2 = 7 * Math.cos((x * 0.6 + z * 0.8) / 125)
      const northRise = 18 * sig((-z - 320) / 160)
      return (4 + northRise + ridge1 + ridge2 + 8 * fbm(x / 240, z / 240)) * (1 - 0.72 * saltFlat) + oasisDip
    },
    points: [
      [120, 680], [-40, 680], [-200, 680], [-360, 680], [-510, 665],
      [-650, 600], [-770, 500], [-850, 370], [-810, 230], [-860, 90], [-940, -50], [-920, -200], [-840, -330],
      [-720, -440], [-580, -510], [-440, -470], [-300, -560], [-180, -680], [-20, -720], [140, -690],
      [270, -590], [410, -540], [560, -590], [700, -550],
      [820, -450], [910, -310], [950, -160], [910, -10], [780, 60], [630, 30], [490, -20], [360, 40],
      [330, 170], [430, 260], [580, 280], [720, 320], [810, 430],
      [780, 560], [670, 650], [520, 680], [370, 680], [240, 680],
    ],
  },
  // 2: marsh — Misty Bayou Oxbow & Flooded Causeways (wet, rain/mist)
  {
    id: 'marsh', surface: 'wet', offSurface: 'grass', maxGrade: 0.06, water: -2.2, roadClearWater: 1.6,
    roadHex: 0x2d3536, roadCss: '#2d3536', roadRough: 0.48, roadMetal: 0.03, roadEnv: 0.18, vergeHex: 0x456040,
    markings: true, markColor: 0xd9e0d8, centerColor: 0xd9e0d8, railStyle: 'marsh', railK: 0.011, snowBanks: false,
    atmo: { fog: 0x9eb2b4, density: 0.0052, sun: 0xcfe0e2, sunI: 0.95, amb: 1.15, cloud: 0.78 },
    skirtY: () => -5.5,
    waterSpec: { x: 0, z: 0, w: 4600, d: 4600, color: 0x244246, rough: 0.08, metal: 0.32 },
    natural(x, z) {
      const c1 = Math.exp(-(((x + 220) ** 2) / 95000 + ((z + 60) ** 2) / 95000))
      const c2 = Math.exp(-(((x - 280) ** 2) / 80000 + ((z - 120) ** 2) / 90000))
      const outerBog = 4.5 * sig((Math.hypot(x, z) - 960) / 130)
      return -0.6 - 5.2 * (c1 + c2) - outerBog + 5.5 * fbm(x / 180, z / 180) + 4.2 * Math.sin(x / 260) * Math.cos(z / 240)
    },
    points: [
      [-760, 110], [-760, -50], [-760, -210], [-760, -360], [-720, -495],
      [-620, -600], [-490, -670], [-340, -660], [-210, -570], [-90, -520], [50, -560], [160, -660], [300, -710], [450, -670],
      [560, -570], [600, -430], [560, -290], [630, -170], [770, -110], [860, 0], [840, 140], [740, 240], [690, 370], [750, 500],
      [700, 630], [570, 710], [420, 700], [300, 610], [180, 530], [50, 580], [-60, 680], [-210, 720], [-350, 680],
      [-480, 610], [-600, 520], [-720, 420], [-760, 270],
    ],
  },
  // 3: maple — Autumn Crimson Maple Mountain Touge & 3-Tier Switchback (asphalt, fall)
  {
    id: 'maple', surface: 'asphalt', offSurface: 'grass', maxGrade: 0.085, water: -14, roadClearWater: 2.0,
    roadHex: 0x44464c, roadCss: '#44464c', roadRough: 0.88, roadMetal: 0, roadEnv: 0.35, vergeHex: 0x9c8244,
    markings: true, markColor: 0xf4f4ec, centerColor: 0xf0bc38, railStyle: 'steel', railK: 0.01, snowBanks: false,
    atmo: { fog: 0xebc191, density: 0.0034, sun: 0xffc67d, sunI: 2.45, amb: 0.85, cloud: 0.14 },
    skirtY: (x, z, py) => py + 18 + 22 * Math.abs(Math.sin(Math.atan2(z, x) * 3 + 0.9)),
    waterSpec: { x: 90, z: 140, w: 620, d: 520, color: 0x2b596b, rough: 0.12, metal: 0.25 },
    natural(x, z) {
      const northMt = 48 * sig((-z - 140) / 170)
      const westMt = 22 * sig((-x - 360) / 180) * sig((-z + 360) / 160)
      const dxL = x - 90, dzL = z - 140
      const tarn = -36 * Math.exp(-((dxL * dxL) / 55000 + (dzL * dzL) / 48000))
      return 4 + northMt + westMt + tarn + 10 * fbm(x / 220, z / 220)
    },
    points: [
      [-140, 720], [0, 720], [160, 720], [320, 720], [470, 700],
      [610, 640], [740, 550], [840, 430], [880, 290], [820, 150], [860, 10], [940, -120], [920, -270],
      [820, -390], [690, -450], [630, -570], [680, -700], [580, -790], [430, -790], [310, -700], [210, -590],
      [80, -560], [-40, -650], [-160, -740], [-310, -760], [-440, -690], [-520, -570],
      [-620, -470], [-760, -460], [-870, -370], [-880, -230], [-780, -130], [-640, -110], [-550, -10],
      [-590, 120], [-720, 170], [-850, 230], [-890, 360], [-820, 480],
      [-700, 580], [-560, 665], [-420, 720], [-280, 720],
    ],
  },
  // 4: snow — Alpine Glacier Ridge & Deep Glacial Fjord (snow, snow)
  {
    id: 'snow', surface: 'snow', offSurface: 'snow', maxGrade: 0.072, water: -14, roadClearWater: 2.0,
    roadHex: 0xe6eef7, roadCss: '#e6eef7', roadRough: 0.84, roadMetal: 0, roadEnv: 0.5, vergeHex: 0xeef4fb,
    markings: false, railStyle: 'snow', railK: 0.014, snowBanks: true,
    atmo: { fog: 0xd5e3f2, density: 0.0052, sun: 0xe6f0ff, sunI: 1.55, amb: 1.02, cloud: 0.7 },
    skirtY: (x, z, py) => py + 28 + 36 * Math.abs(Math.sin(Math.atan2(z, x) * 4 + 0.3)),
    waterSpec: { x: -60, z: -490, w: 480, d: 440, color: 0x7cb0c9, rough: 0.22, metal: 0.18 },
    natural(x, z) {
      const westPeak = 46 * sig((-x - 240) / 170)
      const southRidge = 28 * sig((z - 220) / 170) * sig((-x + 360) / 180)
      const dxT = x + 60, dzT = z + 490
      const tarn = -44 * Math.exp(-((dxT * dxT) / 36000 + (dzT * dzT) / 32000))
      const rimPeaks = 34 * sig((Math.hypot(x, z) - 960) / 130)
      return 6 + westPeak + southRidge + tarn + rimPeaks + 11 * fbm(x / 210, z / 210)
    },
    points: [
      [760, 220], [760, 60], [760, -100], [760, -260], [730, -410],
      [640, -540], [510, -640], [370, -700], [220, -660], [130, -540], [120, -390], [40, -270], [-100, -240],
      [-220, -330], [-260, -470], [-320, -610], [-440, -710], [-590, -720],
      [-710, -620], [-790, -480], [-840, -330], [-810, -180], [-870, -30], [-920, 120], [-870, 270], [-780, 400],
      [-660, 500], [-520, 540], [-380, 510], [-250, 600], [-130, 720], [20, 790], [170, 790], [310, 740],
      [440, 680], [560, 600], [680, 500], [760, 380],
    ],
  },
  // 5: rain — Nocturnal Rain-Slicked Bayfront Expressway & Glowing Skyline (wet, rain, night)
  {
    id: 'rain', surface: 'wet', offSurface: 'grass', maxGrade: 0.065, water: -6, roadClearWater: 3.2,
    roadHex: 0x252a34, roadCss: '#252a34', roadRough: 0.36, roadMetal: 0.08, roadEnv: 0.25, vergeHex: 0x2b323d,
    markings: true, markColor: 0xe6f2ff, centerColor: 0xffc857, railStyle: 'jersey', railK: 0.008, snowBanks: false,
    atmo: { fog: 0x222c3e, density: 0.0042, sun: 0x8aa4d6, sunI: 0.45, amb: 0.55, cloud: 0.92 },
    skirtY: () => -10,
    waterSpec: { x: 0, z: 80, w: 5000, d: 5000, color: 0x101c2c, rough: 0.07, metal: 0.45 },
    natural(x, z) {
      const dxB = x - 60, dzB = z - 120
      const harbor = -16 * Math.exp(-((dxB * dxB) / 220000 + (dzB * dzB) / 110000))
      const southSea = -14 * sig((z - 720) / 45)
      const westDeck = 18 * sig((-x - 520) / 150) * sig((360 - z) / 160)
      const northCity = 10 * sig((-z - 340) / 130)
      return 3 + harbor + southSea + westDeck + northCity + 3.5 * fbm(x / 260, z / 260)
    },
    points: [
      [-220, 660], [-60, 660], [100, 660], [260, 660], [420, 660], [570, 640],
      [710, 570], [830, 460], [900, 320], [920, 170], [850, 30], [780, -100], [840, -240], [900, -380],
      [830, -520], [710, -630], [560, -680], [410, -640], [270, -560], [120, -560], [-20, -640], [-160, -720],
      [-320, -730], [-470, -680],
      [-610, -590], [-730, -470], [-820, -330], [-890, -180], [-900, -20], [-820, 120], [-710, 230],
      [-690, 380], [-730, 520], [-660, 625], [-530, 660], [-380, 660],
    ],
  },
  // 6: coast — Sunlit Coastal Cliff Highway, Headland & Twin Turquoise Coves (asphalt, clear)
  {
    id: 'coast', surface: 'asphalt', offSurface: 'grass', maxGrade: 0.082, water: -16, roadClearWater: 6.5,
    roadHex: 0x52555c, roadCss: '#52555c', roadRough: 0.88, roadMetal: 0, roadEnv: 0.35, vergeHex: 0x89a155,
    markings: true, markColor: 0xf7f7f2, centerColor: 0xf7f7f2, railStyle: 'parapet', railK: 0.009, snowBanks: false,
    atmo: { fog: 0xcbe4f5, density: 0.0022, sun: 0xfff0cc, sunI: 2.75, amb: 0.96, cloud: 0.06 },
    skirtY: (x, z, py) => -24 + (Math.max(py, 12) + 24) * smoothstep(100, 600, x) * (1 - smoothstep(650, 1250, Math.abs(z))),
    waterSpec: { x: -120, z: 0, w: 6200, d: 6200, color: 0x157794, rough: 0.1, metal: 0.28 },
    natural(x, z) {
      const inlandX = sig((x + 790) / 75)
      const inlandZ = sig((670 - z) / 80) * sig((z + 600) / 80)
      const cove1 = -26 * Math.exp(-(((x + 20) ** 2) / 36000 + ((z + 640) ** 2) / 30000))
      const cove2 = -26 * Math.exp(-(((x + 340) ** 2) / 36000 + ((z - 680) ** 2) / 30000))
      const eastRidge = 46 * sig((x - 160) / 220) * inlandZ
      return -24 + 34 * inlandX * inlandZ + eastRidge + cove1 + cove2 + 9 * fbm(x / 230, z / 230)
    },
    points: [
      [-820, -120], [-820, 40], [-820, 200], [-820, 350], [-780, 490],
      [-680, 610], [-550, 700], [-400, 740], [-250, 680], [-140, 560], [-10, 510], [130, 570], [240, 680], [380, 730],
      [530, 690], [660, 600], [770, 480], [850, 340], [890, 190], [840, 40], [870, -110], [930, -250], [880, -400],
      [770, -510], [630, -560], [510, -660], [370, -730], [220, -710], [110, -610], [30, -490], [-110, -470],
      [-220, -570], [-330, -680], [-480, -730], [-630, -680],
      [-750, -570], [-820, -430], [-820, -280],
    ],
  },
  // 7: sakura — Spring Cherry-Blossom Terraces & Mirror Lake Promenade (asphalt, clear)
  {
    id: 'sakura', surface: 'asphalt', offSurface: 'grass', maxGrade: 0.08, water: -14, roadClearWater: 2.0,
    roadHex: 0x474951, roadCss: '#474951', roadRough: 0.88, roadMetal: 0, roadEnv: 0.35, vergeHex: 0x80b052,
    markings: true, markColor: 0xf7f5f2, centerColor: 0xf7f5f2, railStyle: 'sakura', railK: 0.011, snowBanks: false,
    atmo: { fog: 0xf6e2e4, density: 0.0031, sun: 0xffe8cc, sunI: 2.55, amb: 0.94, cloud: 0.08 },
    skirtY: (x, z, py) => py + 16 + 18 * Math.abs(Math.sin(Math.atan2(z, x) * 3 + 2.1)),
    waterSpec: { x: -60, z: 180, w: 940, d: 640, color: 0x357c94, rough: 0.08, metal: 0.3 },
    natural(x, z) {
      const dxL = x + 60, dzL = z - 180
      const lake = -32 * Math.exp(-((dxL * dxL) / 110000 + (dzL * dzL) / 62000))
      const northHill = 22 * sig((-z - 360) / 180)
      const eastTerrace = 26 * sig((x - 420) / 180)
      const outerHills = 24 * sig((Math.hypot(x, z) - 960) / 150)
      return 4 + lake + northHill + eastTerrace + outerHills + 7.5 * fbm(x / 240, z / 240)
    },
    points: [
      [160, -660], [0, -660], [-160, -660], [-320, -660], [-470, -645],
      [-610, -570], [-730, -460], [-820, -320], [-870, -170], [-810, -30], [-730, 100], [-790, 240], [-860, 380],
      [-780, 510], [-650, 610], [-500, 660], [-350, 620], [-220, 520], [-80, 480], [60, 540], [180, 650], [320, 730], [470, 720],
      [610, 640], [720, 530], [760, 380], [670, 260], [560, 160], [600, 20], [730, -40], [870, -100], [920, -240],
      [850, -380], [740, -500], [610, -590], [460, -660], [310, -660],
    ],
  },
]

// Compatibility exports (no outdated 4-season strings; RALLY_POINTS matches circuit 0).
export const RALLY_POINTS = CIRCUITS[0].points
export const ZONES = [
  { name: '赛段 1', title: '赛段 1 / 4', surface: 'gravel', from: 0 },
  { name: '赛段 2', title: '赛段 2 / 4', surface: 'gravel', from: 11 },
  { name: '赛段 3', title: '赛段 3 / 4', surface: 'gravel', from: 22 },
  { name: '赛段 4', title: '赛段 4 / 4', surface: 'gravel', from: 33 },
]

// Biome terrain vertex color palettes (evaluated once per biome build).
function makeTerrainColorer(bIdx, water) {
  if (bIdx === 0) { // canyon
    const a = C(0xb85a3a), b = C(0xcf7c4a), floor = C(0xc89568), cliff = C(0x8e3d2a), band = C(0xdba97e)
    return (wx, wz, slope, h, out) => {
      out.copy(a)
      const n = smoothstep(-0.2, 0.45, vnoise(wx / 90, wz / 90))
      if (n > 0) out.lerp(b, n)
      if (h < 14) out.lerp(floor, 1 - smoothstep(2, 14, h))
      const strata = smoothstep(0.65, 0.95, Math.sin(h * 0.45))
      if (strata > 0) out.lerp(band, strata * 0.45)
      if (slope > 0.34) out.lerp(cliff, smoothstep(0.34, 0.62, slope))
      return out
    }
  }
  if (bIdx === 1) { // dunes
    const a = C(0xdfb174), b = C(0xc99252), crest = C(0xedd19f), salt = C(0xdcd4be), shore = C(0x9e7d4f)
    return (wx, wz, slope, h, out) => {
      out.copy(a)
      const n = smoothstep(-0.15, 0.5, vnoise(wx / 110, wz / 110))
      if (n > 0) out.lerp(b, n * 0.65)
      if (h > 14) out.lerp(crest, smoothstep(14, 32, h) * 0.6)
      const sf = sig((wx - 780) / 85) * sig((220 - wz) / 120) * sig((wz + 500) / 120)
      if (sf > 0.05) out.lerp(salt, sf * 0.85)
      if (h < water + 2.4) out.lerp(shore, 1 - smoothstep(water + 0.2, water + 2.4, h))
      return out
    }
  }
  if (bIdx === 2) { // marsh
    const a = C(0x46633d), b = C(0x3a5943), knoll = C(0x5b754a), peat = C(0x3b3a2c)
    return (wx, wz, slope, h, out) => {
      out.copy(a)
      const n = smoothstep(-0.1, 0.45, vnoise(wx / 70, wz / 70))
      if (n > 0) out.lerp(b, n)
      if (h > 4) out.lerp(knoll, smoothstep(4, 11, h) * 0.6)
      if (h < water + 1.1) out.lerp(peat, 1 - smoothstep(water + 0.1, water + 1.1, h))
      return out
    }
  }
  if (bIdx === 3) { // maple
    const a = C(0xa68944), b = C(0xb8662f), shade = C(0x6c733a), rock = C(0x7c756c), shore = C(0x8c8468)
    return (wx, wz, slope, h, out) => {
      out.copy(a)
      const n = smoothstep(0.05, 0.5, vnoise(wx / 68, wz / 68))
      if (n > 0) out.lerp(b, n)
      const g = smoothstep(0.15, 0.55, vnoise((wx + 310) / 95, (wz - 170) / 95))
      if (g > 0) out.lerp(shade, g * 0.5)
      if (slope > 0.44) out.lerp(rock, smoothstep(0.44, 0.68, slope))
      if (h < water + 1.2) out.lerp(shore, 1 - smoothstep(water + 0.2, water + 1.2, h))
      return out
    }
  }
  if (bIdx === 4) { // snow
    const a = C(0xeef4fb), b = C(0xd6e4f2), rock = C(0x6b727d)
    return (wx, wz, slope, h, out) => {
      out.copy(a)
      const n = smoothstep(0.05, 0.55, vnoise(wx / 88, wz / 88))
      if (n > 0) out.lerp(b, n * 0.7)
      if (slope > 0.36) out.lerp(rock, smoothstep(0.36, 0.56, slope))
      return out
    }
  }
  if (bIdx === 5) { // rain (night metropolis)
    const a = C(0x282f3a), b = C(0x21322e), wall = C(0x3a414d)
    return (wx, wz, slope, h, out) => {
      out.copy(a)
      const n = smoothstep(0.0, 0.5, vnoise(wx / 80, wz / 80))
      if (n > 0) out.lerp(b, n * 0.75)
      if (slope > 0.34) out.lerp(wall, smoothstep(0.34, 0.58, slope))
      return out
    }
  }
  if (bIdx === 6) { // coast
    const a = C(0x7fa34e), b = C(0xb49f5c), cliff = C(0xc8c0ae), sand = C(0xdec894)
    return (wx, wz, slope, h, out) => {
      out.copy(a)
      const n = smoothstep(0.05, 0.52, vnoise(wx / 84, wz / 84))
      if (n > 0) out.lerp(b, n * 0.65)
      if (slope > 0.34) out.lerp(cliff, smoothstep(0.34, 0.58, slope))
      if (h < water + 3.2) out.lerp(sand, 1 - smoothstep(water + 0.4, water + 3.2, h))
      return out
    }
  }
  // 7: sakura
  const a = C(0x7eb34f), b = C(0xa9cc62), petal = C(0xdba8b6), rock = C(0x82847d), shore = C(0xb6b09a)
  return (wx, wz, slope, h, out) => {
    out.copy(a)
    const n = smoothstep(0.12, 0.52, vnoise(wx / 74, wz / 74))
    if (n > 0) out.lerp(b, n * 0.75)
    const p = smoothstep(0.38, 0.68, vnoise((wx - 120) / 56, (wz + 210) / 56))
    if (p > 0) out.lerp(petal, p * 0.25)
    if (slope > 0.48) out.lerp(rock, smoothstep(0.48, 0.7, slope))
    if (h < water + 1.4) out.lerp(shore, 1 - smoothstep(water + 0.2, water + 1.4, h))
    return out
  }
}

export function rallyStage({ scene, tex, random, biome = 0 }) {
  const t0 = performance.now()
  let bIdx = 0
  if (typeof biome === 'string') {
    const found = Array.isArray(BIOMES) ? BIOMES.findIndex(b => b && b.id === biome) : -1
    bIdx = found >= 0 ? found : clamp(Math.floor(Number(biome) || 0), 0, 7)
  } else {
    bIdx = clamp(Math.floor(Number(biome) || 0), 0, 7)
  }

  const cfg = CIRCUITS[bIdx]
  const bMeta = (Array.isArray(BIOMES) && BIOMES[bIdx]) ? BIOMES[bIdx] : FALLBACK_BIOMES[bIdx]
  const roadSurface = GRIP[bMeta.surface] ? bMeta.surface : cfg.surface
  const offSurface = cfg.offSurface
  const WATER = cfg.water
  const natural = cfg.natural

  let fallbackSeed = 7 + bIdx * 131
  const rnd = typeof random === 'function'
    ? random
    : () => ((fallbackSeed = (fallbackSeed * 16807) % 2147483647) / 2147483647)

  const group = new T.Group()
  scene.add(group)
  const addMesh = (geo, mat, recv = false, cast = false) => {
    const m = new T.Mesh(geo, mat); m.receiveShadow = recv; m.castShadow = cast; group.add(m); return m
  }

  // --- 1. Closed centripetal Catmull-Rom (alpha=0.5) & ~2 m arc-length resample ---
  const pts = cfg.points, nPts = pts.length, SUB = 40, denseN = nPts * SUB
  const dX = new Float32Array(denseN), dZ = new Float32Array(denseN)
  const cumS = new Float64Array(denseN + 1)
  for (let i = 0; i < nPts; i++) {
    const p0 = pts[(i - 1 + nPts) % nPts], p1 = pts[i], p2 = pts[(i + 1) % nPts], p3 = pts[(i + 2) % nPts]
    const t1 = Math.max(1e-4, Math.sqrt(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])))
    const t2 = t1 + Math.max(1e-4, Math.sqrt(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])))
    const t3 = t2 + Math.max(1e-4, Math.sqrt(Math.hypot(p3[0] - p2[0], p3[1] - p2[1])))
    const d21 = t2 - t1, d32 = t3 - t2, d31 = t3 - t1
    for (let j = 0; j < SUB; j++) {
      const t = t1 + (j / SUB) * d21, m = i * SUB + j
      for (let ax = 0; ax < 2; ax++) {
        const a1 = ((t1 - t) * p0[ax] + t * p1[ax]) / t1
        const a2 = ((t2 - t) * p1[ax] + (t - t1) * p2[ax]) / d21
        const a3 = ((t3 - t) * p2[ax] + (t - t2) * p3[ax]) / d32
        const b1 = ((t2 - t) * a1 + t * a2) / t2, b2 = ((t3 - t) * a2 + (t - t1) * a3) / d31
        ;(ax ? dZ : dX)[m] = ((t2 - t) * b1 + (t - t1) * b2) / d21
      }
    }
  }
  for (let m = 0; m < denseN; m++) {
    const n = (m + 1) % denseN
    cumS[m + 1] = cumS[m] + Math.hypot(dX[n] - dX[m], dZ[n] - dZ[m])
  }
  const length = cumS[denseN], halfLen = length * 0.5, count = Math.round(length / 2), step = length / count
  const X = new Float32Array(count), Z = new Float32Array(count), S = new Float32Array(count)
  const A = new Float32Array(count), K = new Float32Array(count), zone = new Uint8Array(count)
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9
  for (let i = 0, m = 0; i < count; i++) {
    const s = i * step; S[i] = s
    while (m < denseN - 1 && cumS[m + 1] < s) m++
    const span = cumS[m + 1] - cumS[m], f = span > 1e-9 ? (s - cumS[m]) / span : 0, m2 = m + 1 === denseN ? 0 : m + 1
    const x = dX[m] + (dX[m2] - dX[m]) * f, z = dZ[m] + (dZ[m2] - dZ[m]) * f
    X[i] = x; Z[i] = z
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z
  }
  for (let i = 0; i < count; i++) { const p = (i - 1 + count) % count, n = (i + 1) % count; A[i] = Math.atan2(-(X[n] - X[p]), -(Z[n] - Z[p])) }
  const kRaw = new Float32Array(count)
  for (let i = 0; i < count; i++) kRaw[i] = wrapAng(A[(i + 1) % count] - A[(i - 1 + count) % count]) / (2 * step)
  for (let i = 0; i < count; i++) { let acc = 0; for (let k = -5; k <= 5; k++) acc += kRaw[(i + k + count) % count]; K[i] = acc / 11 }

  // Place 4 sectors starting at 0, snapping intermediate gates to calm straight/gentle spots near 25/50/75%.
  const findGateS = target => {
    const cI = Math.floor(target / step) % count, win = Math.floor(90 / step)
    let bestI = cI, bestK = 1e9
    for (let d = -win; d <= win; d++) {
      const idx = (cI + d + count) % count, ak = Math.abs(K[idx])
      if (ak < bestK) { bestK = ak; bestI = idx }
    }
    return S[bestI]
  }
  const zoneStarts = [0, findGateS(length * 0.25), findGateS(length * 0.5), findGateS(length * 0.75)]
  for (let i = 0; i < count; i++) {
    const s = S[i]
    zone[i] = s < zoneStarts[1] ? 0 : s < zoneStarts[2] ? 1 : s < zoneStarts[3] ? 2 : 3
  }
  const zIdx = [0, 0, 0, 0]
  for (let k = 1; k < 4; k++) { let i = 0; while (i < count && zone[i] < k) i++; zIdx[k] = i }

  // --- 2. Road height: natural -> sigma 40m -> exact Lipschitz grade limit -> sigma 10m -> >= WATER+clear ---
  const rawH = new Float32Array(count)
  for (let i = 0; i < count; i++) rawH[i] = natural(X[i], Z[i])
  const smH = gaussSmooth(rawH, 40, step), maxD = cfg.maxGrade * step
  const hDown = new Float32Array(smH), hUp = new Float32Array(smH)
  for (let p = 0; p < 2; p++) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      if (hDown[j] > hDown[i] + maxD) hDown[j] = hDown[i] + maxD
      if (hUp[j] < hUp[i] - maxD) hUp[j] = hUp[i] - maxD
    }
    for (let i = count - 1; i >= 0; i--) {
      const j = (i + 1) % count
      if (hDown[i] > hDown[j] + maxD) hDown[i] = hDown[j] + maxD
      if (hUp[i] < hUp[j] - maxD) hUp[i] = hUp[j] - maxD
    }
  }
  for (let i = 0; i < count; i++) smH[i] = 0.5 * (hDown[i] + hUp[i])
  const H = gaussSmooth(smH, 10, step)
  const minRoadY = WATER + cfg.roadClearWater
  let minH = 1e9, maxH = -1e9
  for (let i = 0; i < count; i++) {
    if (H[i] < minRoadY) H[i] = minRoadY
    if (H[i] < minH) minH = H[i]
    if (H[i] > maxH) maxH = H[i]
  }

  // Segment vectors & 40 m road spatial hash
  const DX = new Float32Array(count), DZ = new Float32Array(count), LEN2 = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count, dx = X[j] - X[i], dz = Z[j] - Z[i]
    DX[i] = dx; DZ[i] = dz; LEN2[i] = Math.max(1e-6, dx * dx + dz * dz)
  }
  const CELL = 40, gMinX = minX - CELL, gMinZ = minZ - CELL
  const gCols = Math.ceil((maxX - minX) / CELL) + 3, gRows = Math.ceil((maxZ - minZ) / CELL) + 3
  const { off: cellOff, idx: cellIdx } = buildCSR(X, Z, count, gMinX, gMinZ, gCols, gRows, CELL)
  const nearRoadCell = new Uint8Array(gCols * gRows)
  for (let i = 0; i < count; i++) {
    const c = Math.floor((X[i] - gMinX) / CELL), r = Math.floor((Z[i] - gMinZ) / CELL)
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++)
      if (r + dr >= 0 && r + dr < gRows && c + dc >= 0 && c + dc < gCols) nearRoadCell[(r + dr) * gCols + c + dc] = 1
  }

  // --- 3. Allocation-free physics queries (exact prior math) ---
  let lastT = 0, hHint = -1
  function locateInto(x, z, hint, out) {
    let bestI = 0, bestT = 0, bestD2 = 1e30, bestEx = 0, bestEz = 0
    const test = i => {
      const px = x - X[i], pz = z - Z[i], dx = DX[i], dz = DZ[i]
      let t = (px * dx + pz * dz) / LEN2[i]
      if (t < 0) t = 0; else if (t > 1) t = 1
      const ex = px - t * dx, ez = pz - t * dz, d2 = ex * ex + ez * ez
      if (d2 < bestD2) { bestD2 = d2; bestI = i; bestT = t; bestEx = ex; bestEz = ez }
    }
    if (hint >= 0) { const h = (hint | 0) % count; for (let k = -60; k <= 60; k++) test((h + k + count) % count) }
    if (bestD2 > 625) {
      const c0 = Math.floor((x - gMinX) / CELL), r0 = Math.floor((z - gMinZ) / CELL)
      const searchGrid = rad => {
        for (let r = Math.max(0, r0 - rad), rHi = Math.min(gRows - 1, r0 + rad); r <= rHi; r++)
          for (let c = Math.max(0, c0 - rad), cHi = Math.min(gCols - 1, c0 + rad); c <= cHi; c++)
            for (let id = r * gCols + c, k = cellOff[id], e = cellOff[id + 1]; k < e; k++) test(cellIdx[k])
      }
      searchGrid(1)
      if (bestD2 > 1600) searchGrid(2)
      if (bestD2 > 6400) for (let i = 0; i < count; i++) test(i)
    }
    const dist = Math.sqrt(bestD2)
    let s = S[bestI] + bestT * step; if (s >= length) s -= length
    lastT = bestT; out.i = bestI; out.s = s; out.dist = dist
    out.lateral = (bestEx * DZ[bestI] - bestEz * DX[bestI]) >= 0 ? dist : -dist
    return out
  }

  const pubLoc = { i: 0, s: 0, lateral: 0, dist: 0 }, hLoc = { i: 0, s: 0, lateral: 0, dist: 0 }
  const sLoc = { i: 0, s: 0, lateral: 0, dist: 0 }, tmpLoc = { i: 0, s: 0, lateral: 0, dist: 0 }
  const wrapS = s => { if (!Number.isFinite(s)) return 0; const r = s % length; return r < 0 ? r + length : (r || 0) }
  const zoneAt = s => { const w = wrapS(s); return w < zoneStarts[1] ? 0 : w < zoneStarts[2] ? 1 : w < zoneStarts[3] ? 2 : 3 }

  const roadY = (h, k, l) => h - 0.02 * Math.abs(l) - clamp(k * 45, -0.05, 0.05) * l
  function roadProfileY(h, k, l) {
    const al = Math.abs(l)
    if (al <= HW) return roadY(h, k, l)
    const edgeY = roadY(h, k, l >= 0 ? HW : -HW), shY = edgeY - 0.06
    if (al <= HW + 1.2) return edgeY + (shY - edgeY) * ((al - HW) / 1.2)
    if (al <= 6) return shY + (h - 0.22 - shY) * ((al - HW - 1.2) / (6 - HW - 1.2))
    return h - 0.22 - 0.12 * ((al - 6) / 3.5)
  }

  function groundWithLoc(x, z, loc, t) {
    const nat = natural(x, z), d = Math.abs(loc.lateral)
    if (d >= 34) return nat
    const w = d <= 8.5 ? 1 : 1 - smoothstep(8.5, 34, d)
    return nat + w * ((H[loc.i] + (H[(loc.i + 1) % count] - H[loc.i]) * t - 0.35) - nat)
  }

  function height(z, x) {
    if (!Number.isFinite(z) || !Number.isFinite(x)) return 0
    locateInto(x, z, hHint, hLoc); hHint = hLoc.i
    if (Math.abs(hLoc.lateral) <= HW + 6) {
      const i = hLoc.i, j = (i + 1) % count
      return roadProfileY(H[i] + (H[j] - H[i]) * lastT, K[i] + (K[j] - K[i]) * lastT, hLoc.lateral)
    }
    return groundWithLoc(x, z, hLoc, lastT)
  }

  const surfOut = { kind: roadSurface, zone: 0, grip: GRIP[roadSurface], s: 0, lateral: 0, i: 0 }
  function surfaceAt(x, z, hint = -1) {
    locateInto(x, z, hint, sLoc)
    const zi = zoneAt(sLoc.s)
    const kind = Math.abs(sLoc.lateral) <= HW + 1.2 ? roadSurface : offSurface
    surfOut.kind = kind; surfOut.zone = zi; surfOut.grip = GRIP[kind]
    surfOut.s = sLoc.s; surfOut.lateral = sLoc.lateral; surfOut.i = sLoc.i
    return surfOut
  }

  function samplePose(s, lat, out) {
    const w = wrapS(s)
    let i = Math.floor(w / step); if (i >= count) i = count - 1
    const t = clamp((w - i * step) / step, 0, 1), j = (i + 1) % count
    const a = wrapAng(A[i] + wrapAng(A[j] - A[i]) * t)
    out[0] = X[i] + (X[j] - X[i]) * t - Math.cos(a) * lat; out[1] = Z[i] + (Z[j] - Z[i]) * t + Math.sin(a) * lat
    out[2] = a; out[3] = H[i] + (H[j] - H[i]) * t; out[4] = K[i] + (K[j] - K[i]) * t
    return out
  }
  const tmpPose = [0, 0, 0, 0, 0]
  const pose = (s, lateral = 0) => { samplePose(s, lateral, tmpPose); return [tmpPose[0], tmpPose[1], tmpPose[2]] }

  // Coherent biome atmosphere across all 4 sectors (subtle altitude density nuance, exact prior return fields)
  const atmoBase = {
    fog: C(cfg.atmo.fog),
    density: cfg.atmo.density,
    sun: C(cfg.atmo.sun),
    sunI: cfg.atmo.sunI,
    amb: cfg.atmo.amb,
    cloud: bMeta.weather === 1 ? Math.max(0.72, cfg.atmo.cloud) : bMeta.weather === 3 ? Math.max(0.65, cfg.atmo.cloud) : cfg.atmo.cloud,
    rain: bMeta.weather === 1 ? 1 : 0,
    snow: bMeta.weather === 3 ? 1 : 0,
  }
  const atmoOut = { fog: new T.Color(), density: 0, sun: new T.Color(), sunI: 0, amb: 0, cloud: 0, rain: 0, snow: 0 }
  function atmosphere(s) {
    const w = wrapS(s)
    let i = Math.floor(w / step); if (i >= count) i = count - 1
    const elevT = clamp((H[i] - minH) / Math.max(10, maxH - minH), 0, 1)
    atmoOut.fog.copy(atmoBase.fog); atmoOut.sun.copy(atmoBase.sun)
    atmoOut.density = atmoBase.density * (1.06 - 0.12 * elevT)
    atmoOut.sunI = atmoBase.sunI; atmoOut.amb = atmoBase.amb; atmoOut.cloud = atmoBase.cloud
    atmoOut.rain = atmoBase.rain; atmoOut.snow = atmoBase.snow
    return atmoOut
  }

  const gates = [0, 1, 2, 3].map(idx => ({
    s: zoneStarts[idx],
    zone: idx,
    name: idx === 0 ? `${bMeta.zh} · ${bMeta.en}` : `${bMeta.zh} · 赛段 ${idx + 1} / 4`,
  }))

  // --- 4. Terrain (6 m spacing, 240 m frustum-culled tiles + seamless distant horizon skirt) ---
  const TILE = 240, TSTEP = 6, TSEG = 40
  const tCols = Math.ceil((maxX - minX + 920) / TILE), tRows = Math.ceil((maxZ - minZ + 920) / TILE)
  const tMinX = 0.5 * (minX + maxX) - tCols * 120, tMinZ = 0.5 * (minZ + maxZ) - tRows * 120
  const nx = tCols * TSEG + 1, nz = tRows * TSEG + 1

  const gridH = new Float32Array(nx * nz)
  for (let iz = 0; iz < nz; iz++) {
    const wz = tMinZ + iz * TSTEP, rowOff = iz * nx, gr = Math.floor((wz - gMinZ) / CELL)
    for (let ix = 0; ix < nx; ix++) {
      const wx = tMinX + ix * TSTEP, gc = Math.floor((wx - gMinX) / CELL)
      if (gr >= 0 && gr < gRows && gc >= 0 && gc < gCols && nearRoadCell[gr * gCols + gc]) {
        locateInto(wx, wz, -1, tmpLoc); gridH[rowOff + ix] = groundWithLoc(wx, wz, tmpLoc, lastT)
      } else {
        gridH[rowOff + ix] = natural(wx, wz)
      }
    }
  }

  const colorAt = makeTerrainColorer(bIdx, WATER)
  const tmpC = new T.Color()
  const gridRGB = new Float32Array(nx * nz * 3), gridN = new Float32Array(nx * nz * 3)
  for (let iz = 0; iz < nz; iz++) {
    const wz = tMinZ + iz * TSTEP, rowOff = iz * nx, iz0 = iz > 0 ? iz - 1 : 0, iz1 = iz + 1 < nz ? iz + 1 : nz - 1
    for (let ix = 0; ix < nx; ix++) {
      const wx = tMinX + ix * TSTEP, idx = rowOff + ix, o3 = idx * 3
      const ix0 = ix > 0 ? ix - 1 : 0, ix1 = ix + 1 < nx ? ix + 1 : nx - 1
      const dhdx = (gridH[rowOff + ix1] - gridH[rowOff + ix0]) / ((ix1 - ix0) * TSTEP)
      const dhdz = (gridH[iz1 * nx + ix] - gridH[iz0 * nx + ix]) / ((iz1 - iz0) * TSTEP)
      const invN = 1 / Math.hypot(dhdx, 1, dhdz), slope = Math.hypot(dhdx, dhdz), h = gridH[idx]
      gridN[o3] = -dhdx * invN; gridN[o3 + 1] = invN; gridN[o3 + 2] = -dhdz * invN
      colorAt(wx, wz, slope, h, tmpC)
      const br = 1 + 0.065 * hash2(ix * 3 + 17, iz * 3 + 31)
      gridRGB[o3] = tmpC.r * br; gridRGB[o3 + 1] = tmpC.g * br; gridRGB[o3 + 2] = tmpC.b * br
    }
  }

  const tileIdxArr = new Uint16Array(TSEG * TSEG * 6)
  for (let r = 0, p = 0; r < TSEG; r++) for (let c = 0; c < TSEG; c++) {
    const a = r * (TSEG + 1) + c, b = a + 1, d = a + TSEG + 1
    tileIdxArr[p++] = a; tileIdxArr[p++] = d; tileIdxArr[p++] = b; tileIdxArr[p++] = b; tileIdxArr[p++] = d; tileIdxArr[p++] = d + 1
  }
  const tileIdxAttr = new T.BufferAttribute(tileIdxArr, 1), tvN = (TSEG + 1) * (TSEG + 1)
  const terrainMat = matStd({ vertexColors: true, roughness: bIdx === 4 ? 0.88 : 0.95, metalness: 0, flatShading: true, envMapIntensity: bIdx === 4 ? 0.55 : bIdx === 5 ? 0.25 : 0.55 })
  for (let tr = 0; tr < tRows; tr++) for (let tc = 0; tc < tCols; tc++) {
    const pos = new Float32Array(tvN * 3), nor = new Float32Array(tvN * 3), col = new Float32Array(tvN * 3)
    for (let r = 0, o = 0; r <= TSEG; r++) {
      const iz = tr * TSEG + r, wz = tMinZ + iz * TSTEP, gRow = iz * nx
      for (let c = 0; c <= TSEG; c++, o += 3) {
        const ix = tc * TSEG + c, gi = gRow + ix, g3 = gi * 3
        pos[o] = tMinX + ix * TSTEP; pos[o + 1] = gridH[gi]; pos[o + 2] = wz
        nor[o] = gridN[g3]; nor[o + 1] = gridN[g3 + 1]; nor[o + 2] = gridN[g3 + 2]
        col[o] = gridRGB[g3]; col[o + 1] = gridRGB[g3 + 1]; col[o + 2] = gridRGB[g3 + 2]
      }
    }
    const geo = mkGeo(pos, tileIdxAttr, nor, null, col); geo.computeBoundingSphere()
    addMesh(geo, terrainMat, true, false)
  }

  // Seamless outer horizon skirt from terrain perimeter out to ~950 m beyond edges (1 draw call)
  {
    const rim = [], STEP_R = 4
    for (let ix = 0; ix < nx - 1; ix += STEP_R) rim.push([ix, 0])
    for (let iz = 0; iz < nz - 1; iz += STEP_R) rim.push([nx - 1, iz])
    for (let ix = nx - 1; ix > 0; ix -= STEP_R) rim.push([ix, nz - 1])
    for (let iz = nz - 1; iz > 0; iz -= STEP_R) rim.push([0, iz])
    const rn = rim.length, sPos = new Float32Array(rn * 6), sCol = new Float32Array(rn * 6), sIdx = new Uint16Array(rn * 6)
    const cx = tMinX + (nx - 1) * TSTEP * 0.5, cz = tMinZ + (nz - 1) * TSTEP * 0.5
    const fogTint = atmoBase.fog
    for (let k = 0; k < rn; k++) {
      const [ix, iz] = rim[k], gi = iz * nx + ix, g3 = gi * 3
      const px = tMinX + ix * TSTEP, py = gridH[gi], pz = tMinZ + iz * TSTEP
      const dx = px - cx, dz = pz - cz, inv = 1 / Math.max(1, Math.hypot(dx, dz))
      const ox = px + dx * inv * 980, oz = pz + dz * inv * 980, oy = cfg.skirtY(ox, oz, py)
      const i6 = k * 6
      sPos[i6] = px; sPos[i6 + 1] = py; sPos[i6 + 2] = pz
      sPos[i6 + 3] = ox; sPos[i6 + 4] = oy; sPos[i6 + 5] = oz
      const r0 = gridRGB[g3], g0 = gridRGB[g3 + 1], b0 = gridRGB[g3 + 2]
      sCol[i6] = r0; sCol[i6 + 1] = g0; sCol[i6 + 2] = b0
      sCol[i6 + 3] = r0 * 0.55 + fogTint.r * 0.45
      sCol[i6 + 4] = g0 * 0.55 + fogTint.g * 0.45
      sCol[i6 + 5] = b0 * 0.55 + fogTint.b * 0.45
      const k2 = (k + 1) % rn, a = k * 2, b = k2 * 2, o0 = a + 1, o1 = b + 1
      sIdx[i6] = a; sIdx[i6 + 1] = b; sIdx[i6 + 2] = o0
      sIdx[i6 + 3] = b; sIdx[i6 + 4] = o1; sIdx[i6 + 5] = o0
    }
    const skirtGeo = mkGeo(sPos, sIdx, null, null, sCol)
    addMesh(skirtGeo, terrainMat, false, false)
  }

  // --- 5. Water & Continuous Biome Road Ribbon (all 4 sectors share selected biome surface) ---
  if (cfg.waterSpec) {
    const ws = cfg.waterSpec
    const waterGeo = new T.PlaneGeometry(ws.w, ws.d); waterGeo.rotateX(-PI * 0.5)
    const waterMat = matStd({ color: ws.color, roughness: ws.rough, metalness: ws.metal, envMapIntensity: bIdx === 5 ? 0.65 : 0.85 })
    const wm = addMesh(waterGeo, waterMat, true, false)
    wm.position.set(ws.x, WATER, ws.z)
  }

  const makeRoadTex = () => {
    const mode = roadSurface
    const t = tex(512, 512, ctx => {
      ctx.fillStyle = cfg.roadCss; ctx.fillRect(0, 0, 512, 512)
      const band = (cx, w, col) => {
        const g = ctx.createLinearGradient(cx - w, 0, cx + w, 0)
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g; ctx.fillRect(cx - w, 0, w * 2, 512)
      }
      const trk = mode === 'gravel'
        ? (bIdx === 0 ? [64, 'rgba(78,38,22,0.34)'] : [68, 'rgba(136,96,52,0.32)'])
        : mode === 'snow' ? [58, 'rgba(128,152,180,0.44)']
        : [52, mode === 'wet' ? 'rgba(10,14,20,0.34)' : 'rgba(34,36,42,0.22)']
      band(128, trk[0], trk[1]); band(384, trk[0], trk[1])
      for (let i = 0, n = mode === 'snow' ? 5200 : 8600; i < n; i++) {
        const x = rnd() * 512, y = rnd() * 512, sz = 1 + rnd() * (mode === 'gravel' ? 3.2 : 2.1)
        if (mode === 'gravel') {
          if (bIdx === 0) { const v = 115 + Math.floor(rnd() * 75); ctx.fillStyle = `rgb(${v},${Math.floor(v * 0.62)},${Math.floor(v * 0.44)})` }
          else { const v = 165 + Math.floor(rnd() * 65); ctx.fillStyle = `rgb(${v},${Math.floor(v * 0.84)},${Math.floor(v * 0.6)})` }
        } else if (mode === 'snow') {
          const v = 212 + Math.floor(rnd() * 42); ctx.fillStyle = `rgba(${v},${v + 3},${Math.min(255, v + 8)},0.45)`
        } else {
          const base = mode === 'wet' ? (bIdx === 5 ? 36 : 44) : (bIdx === 6 ? 78 : 66)
          const v = base + Math.floor((rnd() - 0.5) * 26)
          ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`
        }
        ctx.fillRect(x, y, sz, sz)
      }
      if (mode === 'snow') {
        ctx.fillStyle = 'rgba(142,164,190,0.24)'
        for (const cx of [112, 144, 368, 400]) ctx.fillRect(cx, 0, 5, 512)
      }
      if (bIdx === 7) { // Subtle fallen pink sakura petals drifted along outer asphalt edges
        const petals = ['rgba(249,205,220,0.72)', 'rgba(244,174,198,0.68)', 'rgba(255,232,240,0.78)']
        for (let i = 0; i < 420; i++) {
          const edge = rnd() < 0.5 ? rnd() * 74 : 512 - rnd() * 74
          ctx.fillStyle = petals[i % 3]
          ctx.fillRect(edge, rnd() * 512, 2 + rnd() * 3, 2 + rnd() * 3)
        }
      }
      if (bIdx === 3) { // Subtle autumn fallen leaves at edges of maple touge
        const leaves = ['rgba(205,74,34,0.6)', 'rgba(235,142,36,0.6)', 'rgba(176,48,28,0.58)']
        for (let i = 0; i < 320; i++) {
          const edge = rnd() < 0.5 ? rnd() * 68 : 512 - rnd() * 68
          ctx.fillStyle = leaves[i % 3]
          ctx.fillRect(edge, rnd() * 512, 2.5 + rnd() * 3, 2 + rnd() * 3)
        }
      }
    })
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t
  }

  const roadMat = matStd({
    map: makeRoadTex(),
    vertexColors: true,
    roughness: cfg.roadRough,
    metalness: cfg.roadMetal,
    envMapIntensity: cfg.roadEnv,
  })
  const OFFS = [-9.5, -6, -HW - 1.2, -HW, 0, HW, HW + 1.2, 6, 9.5]
  const VERGE_W = [1, 0.78, 0.28, 0, 0, 0, 0.28, 0.78, 1]
  {
    const rows = count + 1, vCount = rows * 9, iCount = count * 48
    const pos = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2), col = new Float32Array(vCount * 3)
    const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount)
    const vc = C(cfg.vergeHex), tb = C(cfg.roadHex), dim = roadSurface === 'wet' ? 0.85 : 1
    const tr = clamp((vc.r * dim) / Math.max(0.02, tb.r), 0, 4.5)
    const tg = clamp((vc.g * dim) / Math.max(0.02, tb.g), 0, 4.5)
    const tb2 = clamp((vc.b * dim) / Math.max(0.02, tb.b), 0, 4.5)
    const vReps = Math.max(1, Math.round(length / 7))
    for (let r = 0; r < rows; r++) {
      const si = r % count, sVal = r === count ? length : S[si], lx = -Math.cos(A[si]), lz = Math.sin(A[si])
      for (let c = 0; c < 9; c++) {
        const l = OFFS[c], vi = r * 9 + c, v3 = vi * 3, v2 = vi * 2, w = VERGE_W[c]
        pos[v3] = X[si] + lx * l; pos[v3 + 1] = roadProfileY(H[si], K[si], l); pos[v3 + 2] = Z[si] + lz * l
        uv[v2] = l / 7; uv[v2 + 1] = (sVal / length) * vReps
        col[v3] = 1 + (tr - 1) * w; col[v3 + 1] = 1 + (tg - 1) * w; col[v3 + 2] = 1 + (tb2 - 1) * w
      }
    }
    for (let r = 0, p = 0; r < count; r++) for (let c = 0; c < 8; c++) {
      const a = r * 9 + c, b = a + 9
      idx[p++] = a; idx[p++] = b; idx[p++] = a + 1; idx[p++] = b; idx[p++] = b + 1; idx[p++] = a + 1
    }
    addMesh(mkGeo(pos, idx, null, uv, col), roadMat, true)
  }

  // --- 6. Road Markings (paved biomes) + Start/Finish Grid + Biome Snowbanks ---
  {
    const mPos = [], mCol = [], mIdx = [], mp = [0, 0, 0, 0, 0]
    const edgeC = C(cfg.markColor || 0xf4f5f0), ctrC = C(cfg.centerColor || 0xf4f5f0), sfC = C(0xf8f9f5)
    const addQuad = (s0, s1, l0, l1, dy, colObj) => {
      const base = mPos.length / 3
      for (const [sv, lv] of [[s0, l0], [s1, l0], [s0, l1], [s1, l1]]) {
        samplePose(sv, lv, mp)
        mPos.push(mp[0], roadY(mp[3], mp[4], lv) + dy, mp[1])
        mCol.push(colObj.r, colObj.g, colObj.b)
      }
      mIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
    }
    if (cfg.markings) {
      for (const side of [-1, 1]) {
        const l0 = side * (HW - 0.25) - 0.075, l1 = l0 + 0.15, base = mPos.length / 3
        for (let i = 0; i <= count; i++) {
          const si = i % count, lx = -Math.cos(A[si]), lz = Math.sin(A[si])
          mPos.push(
            X[si] + lx * l0, roadY(H[si], K[si], l0) + 0.012, Z[si] + lz * l0,
            X[si] + lx * l1, roadY(H[si], K[si], l1) + 0.012, Z[si] + lz * l1
          )
          mCol.push(edgeC.r, edgeC.g, edgeC.b, edgeC.r, edgeC.g, edgeC.b)
          if (i < count) { const a = base + i * 2, b = a + 2; mIdx.push(a, b, a + 1, b, b + 1, a + 1) }
        }
      }
      for (let s = 3; s + 3.2 < length - 3; s += 9) {
        addQuad(s, s + 1.6, -0.075, 0.075, 0.012, ctrC)
        addQuad(s + 1.6, s + 3.2, -0.075, 0.075, 0.012, ctrC)
      }
    }
    // Crisp checkered start/finish bar at s = 0
    for (let seg = 0; seg < 8; seg++) {
      const l0 = -HW + (seg * 2 * HW) / 8, l1 = -HW + ((seg + 1) * 2 * HW) / 8
      addQuad(seg % 2 === 0 ? -0.45 : 0, seg % 2 === 0 ? 0 : 0.45, l0, l1, 0.016, sfC)
    }
    const markMat = matStd({
      vertexColors: true,
      roughness: 0.72,
      emissive: bIdx === 5 ? 0x3a485e : 0x000000,
      emissiveIntensity: bIdx === 5 ? 0.45 : 0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    })
    addMesh(mkGeo(new Float32Array(mPos), mPos.length / 3 > 65535 ? new Uint32Array(mIdx) : new Uint16Array(mIdx), null, null, new Float32Array(mCol)), markMat, true)
  }

  if (cfg.snowBanks) {
    const sbDL = [-0.8, -0.5, 0, 0.5, 0.8], sbDY = [-0.22, 0.36, 0.56, 0.36, -0.22], sRows = count + 1
    const sbPos = new Float32Array(sRows * 30), sbIdx = new Uint32Array(count * 48)
    for (let sIdx = 0, p = 0; sIdx < 2; sIdx++) {
      const lC = (sIdx ? 1 : -1) * (HW + 1.4), vBase = sIdx * sRows * 5
      for (let r = 0; r < sRows; r++) {
        const si = r % count, lx = -Math.cos(A[si]), lz = Math.sin(A[si]), baseY = roadY(H[si], K[si], lC)
        for (let c = 0; c < 5; c++) {
          const l = lC + sbDL[c], v3 = (vBase + r * 5 + c) * 3
          sbPos[v3] = X[si] + lx * l; sbPos[v3 + 1] = baseY + sbDY[c]; sbPos[v3 + 2] = Z[si] + lz * l
        }
        if (r < count) for (let c = 0; c < 4; c++) {
          const a = vBase + r * 5 + c, b = a + 5
          sbIdx[p++] = a; sbIdx[p++] = b; sbIdx[p++] = a + 1; sbIdx[p++] = b; sbIdx[p++] = b + 1; sbIdx[p++] = a + 1
        }
      }
    }
    addMesh(mkGeo(sbPos, sbIdx), matStd({ color: 0xf4f8fc, roughness: 0.84 }), true)
  }

  // --- 7. Helpers for Instancing, Placement & Obstacles ---
  const obsX = [], obsZ = [], obsR = []
  const dummy = new T.Object3D(), tmpCol = new T.Color()
  const pick = arr => arr[Math.floor(rnd() * arr.length)]
  const nearGate = (s, margin = 8) => {
    for (let b = 0; b < 4; b++) {
      let d = Math.abs(s - zoneStarts[b]); if (d > halfLen) d = length - d
      if (d < margin) return true
    }
    return false
  }
  const buildIM = (geo, mat, list, cast, recv = false) => {
    if (!list.length) return null
    const im = new T.InstancedMesh(geo, mat, list.length)
    for (let i = 0; i < list.length; i++) {
      const e = list[i]
      dummy.position.set(e[0], e[1], e[2]); dummy.rotation.set(e[8] || 0, e[6], e[9] || 0); dummy.scale.set(e[3], e[4], e[5])
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix)
      if (e[7] !== undefined) im.setColorAt(i, tmpCol.setHex(e[7]))
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true
    im.computeBoundingSphere(); im.castShadow = cast; im.receiveShadow = recv; group.add(im)
    return im
  }

  function placeQuery(px, pz, minClear, out) {
    const gc = Math.floor((px - gMinX) / CELL), gr = Math.floor((pz - gMinZ) / CELL)
    if (gr >= 0 && gr < gRows && gc >= 0 && gc < gCols && nearRoadCell[gr * gCols + gc]) {
      locateInto(px, pz, -1, tmpLoc)
      if (tmpLoc.dist < minClear) return false
      out[0] = groundWithLoc(px, pz, tmpLoc, lastT); out[1] = tmpLoc.dist
    } else {
      out[0] = natural(px, pz); out[1] = 100
    }
    return true
  }
  const pq = [0, 0]

  // --- 8. Biome Guardrails & Barriers (batched ribbons + posts + light outer collision) ---
  if (cfg.railStyle !== 'dunes' && cfg.railStyle !== 'snow') {
    const railPos = [], railIdx = [], railPosts = [], railGlows = []
    const railL = HW + 1.95
    const rSpec = {
      canyon:  { h0: 0.42, h1: 0.76, hw: 0.09, color: 0x7b533b, rough: 0.9, metal: 0.1, postCol: 0x5c3e2c },
      marsh:   { h0: 0.48, h1: 0.78, hw: 0.08, color: 0x6b5842, rough: 0.92, metal: 0.05, postCol: 0x4e4030 },
      steel:   { h0: 0.46, h1: 0.78, hw: 0.07, color: 0xbcc4cc, rough: 0.42, metal: 0.65, postCol: 0x626870 },
      jersey:  { h0: 0.0,  h1: 0.88, hw: 0.22, color: 0x535a66, rough: 0.82, metal: 0.08, postCol: 0x3b414c },
      parapet: { h0: 0.0,  h1: 0.82, hw: 0.20, color: 0xe9e4d8, rough: 0.88, metal: 0.02, postCol: 0xd8d2c4 },
      sakura:  { h0: 0.50, h1: 0.82, hw: 0.08, color: 0x9e3230, rough: 0.72, metal: 0.12, postCol: 0x3a3638 },
    }[cfg.railStyle]

    for (const side of [-1, 1]) {
      const need = new Uint8Array(count)
      for (let i = 0; i < count; i++) {
        if (nearGate(S[i], 10)) continue
        const outCurve = (side === -1 && K[i] > cfg.railK) || (side === 1 && K[i] < -cfg.railK)
        let exposed = false
        if (bIdx === 2 || bIdx === 5 || bIdx === 6) {
          const lx = -Math.cos(A[i]), lz = Math.sin(A[i])
          const sx = X[i] + lx * side * 14, sz = Z[i] + lz * side * 14
          const nh = natural(sx, sz)
          exposed = nh < WATER + 0.6 || (bIdx === 6 && nh < H[i] - 5.5)
        }
        if (outCurve || exposed) need[i] = 1
      }
      // Dilate by +-4 samples so barriers lead cleanly into and out of curves; skip gate gaps
      const mask = new Uint8Array(count)
      for (let i = 0; i < count; i++) {
        if (!need[i]) continue
        for (let d = -4; d <= 4; d++) {
          const j = (i + d + count) % count
          if (!nearGate(S[j], 9)) mask[j] = 1
        }
      }
      // Build contiguous runs
      let i = 0
      while (i < count) {
        if (!mask[i]) { i++; continue }
        const start = i
        while (i < count && mask[i]) i++
        const end = i - 1
        if (end - start < 5) continue
        const l = side * railL, baseV = railPos.length / 3, nR = end - start + 1
        for (let r = 0; r < nR; r++) {
          const si = start + r, lx = -Math.cos(A[si]), lz = Math.sin(A[si])
          const by = roadProfileY(H[si], K[si], l)
          const lIn = l - side * rSpec.hw, lOut = l + side * rSpec.hw
          const xIn = X[si] + lx * lIn, zIn = Z[si] + lz * lIn
          const xOut = X[si] + lx * lOut, zOut = Z[si] + lz * lOut
          const y0 = by + rSpec.h0, y1 = by + rSpec.h1
          // 4 cross-section vertices per row: inner-bot, inner-top, outer-top, outer-bot
          railPos.push(xIn, y0, zIn, xIn, y1, zIn, xOut, y1, zOut, xOut, y0, zOut)
          if (r < nR - 1) {
            const a = baseV + r * 4, b = a + 4
            for (let f = 0; f < 4; f++) {
              const fn = (f + 1) & 3
              if (side > 0) railIdx.push(a + f, b + f, a + fn, b + f, b + fn, a + fn)
              else railIdx.push(a + f, a + fn, b + f, b + f, a + fn, b + fn)
            }
          }
          if (r % 2 === 0 && cfg.railStyle !== 'jersey' && cfg.railStyle !== 'parapet') {
            railPosts.push([X[si] + lx * l, by + 0.42, Z[si] + lz * l, 1, 1, 1, A[si]])
          }
          if (bIdx === 5 && r % 5 === 0) {
            railGlows.push([X[si] + lx * (l - side * 0.24), by + 0.72, Z[si] + lz * (l - side * 0.24), 1, 1, 1, A[si]])
          }
          if (r % 2 === 0) {
            obsX.push(X[si] + lx * (l + side * 0.12))
            obsZ.push(Z[si] + lz * (l + side * 0.12))
            obsR.push(0.24)
          }
        }
        // Solid end caps at start and end of each barrier run
        const ev = baseV + (nR - 1) * 4
        if (side > 0) {
          railIdx.push(baseV, baseV + 1, baseV + 2, baseV, baseV + 2, baseV + 3)
          railIdx.push(ev, ev + 3, ev + 2, ev, ev + 2, ev + 1)
        } else {
          railIdx.push(baseV, baseV + 3, baseV + 2, baseV, baseV + 2, baseV + 1)
          railIdx.push(ev, ev + 1, ev + 2, ev, ev + 2, ev + 3)
        }
      }
    }
    if (railPos.length) {
      addMesh(mkGeo(new Float32Array(railPos), railPos.length / 3 > 65535 ? new Uint32Array(railIdx) : new Uint16Array(railIdx)),
        matStd({ color: rSpec.color, roughness: rSpec.rough, metalness: rSpec.metal }), true, true)
    }
    if (railPosts.length) {
      buildIM(new T.BoxGeometry(0.11, 0.96, 0.11), matStd({ color: rSpec.postCol, roughness: 0.75 }), railPosts, true)
    }
    if (railGlows.length) {
      buildIM(new T.BoxGeometry(0.06, 0.08, 0.42), matStd({ color: 0x62e6ff, emissive: 0x3ad6ff, emissiveIntensity: 1.6, roughness: 0.2 }), railGlows, false)
    }
  }

  // --- 9. Biome-Appropriate Roadside Vegetation, Rocks, & Night Skyline + Collision ---
  const trunks = [], cones = [], rounds = [], snowCaps = [], shrubs = [], rocks = []
  const isDesert = bIdx === 0 || bIdx === 1

  // Trees (STRICTLY avoided in deserts: canyon & dunes!)
  if (!isDesert) {
    const targetTrees = bIdx === 3 ? 4000 : bIdx === 7 ? 3800 : bIdx === 4 ? 2900 : bIdx === 2 ? 2500 : bIdx === 6 ? 2100 : 650
    const minClearTree = bIdx === 5 ? 11.5 : 10.2
    const C_MAPLE = [0xb92b24, 0xd4421e, 0xe86b1c, 0xf29b24, 0xd9821e, 0xa82422]
    const C_SAKURA = [0xf7c2d2, 0xf2a7be, 0xfbe0e8, 0xe890ae, 0xffedf2]
    const C_SPR_GREEN = [0x74b34a, 0x8cc758]
    const C_MARSH = [0x2d5139, 0x3a6144, 0x4b6e49, 0x244233]
    const C_COAST_PINE = [0x255033, 0x2f5e3b, 0x3b6e3c, 0x4d7d42]
    const C_URBAN = [0x1f3a2c, 0x264433, 0x1b3025]

    for (let placed = 0, tries = 0; placed < targetTrees && tries < targetTrees * 12; tries++) {
      const si = Math.floor(rnd() * count)
      const u = rnd(), spread = bIdx === 5 ? 90 : 155
      const lat = (rnd() < 0.5 ? 1 : -1) * (minClearTree + spread * u * u)
      const tx = X[si] - Math.cos(A[si]) * lat, tz = Z[si] + Math.sin(A[si]) * lat
      if (!placeQuery(tx, tz, minClearTree, pq)) continue
      const y = pq[0]
      // Marsh cypresses can stand in shallow water; other biomes stay cleanly on land
      const minHValid = bIdx === 2 ? WATER - 1.6 : bIdx === 6 ? WATER + 3.0 : WATER + 0.9
      if (y < minHValid) continue
      const h = (bIdx === 5 ? 4.5 : 5.2) + rnd() * (bIdx === 6 ? 8.5 : 8.8)
      const ry = rnd() * TAU, ts = 0.85 + rnd() * 0.35, y0 = y - 0.45, r = rnd()
      const addLeaf = (col, trunkHex = 0x50342e, crownMul = 1) => {
        trunks.push([tx, y0, tz, ts, h * 0.52, ts, ry, trunkHex])
        const cr = h * (0.29 + rnd() * 0.1) * crownMul
        rounds.push([tx, y0 + h * 0.68, tz, cr, h * (0.27 + rnd() * 0.08), cr, ry, col])
      }
      const addPine = (col, snowy, narrow = 1) => {
        trunks.push([tx, y0, tz, ts, h * 0.38, ts, ry, 0x4b332a])
        const cr = h * (0.23 + rnd() * 0.07) * narrow
        cones.push([tx, y0 + h * 0.24, tz, cr, h * 0.78, cr, ry, col])
        if (snowy) snowCaps.push([tx, y0 + h * 0.54, tz, cr * 0.72, h * 0.52, cr * 0.72, ry, 0xf3f8fd])
      }

      if (bIdx === 2) { // marsh: cypresses & mossy swamp willows
        if (r < 0.58) {
          trunks.push([tx, y0 - 0.3, tz, ts * 1.25, h * 0.58, ts * 1.25, ry, 0x463d34])
          const cr = h * (0.26 + rnd() * 0.08)
          cones.push([tx, y0 + h * 0.36, tz, cr, h * 0.66, cr, ry, pick(C_MARSH)])
        } else {
          addLeaf(pick(C_MARSH), 0x463d34, 1.08)
        }
      } else if (bIdx === 3) { // maple: 78% crimson/gold maples + 22% evergreens
        r < 0.78 ? addLeaf(pick(C_MAPLE), 0x4d342b, 1.06) : addPine(0x264b35, false)
      } else if (bIdx === 4) { // snow: alpine spruces + sparse winter trunks
        if (r < 0.82) addPine(0x224344, true)
        else trunks.push([tx, y0, tz, ts * 0.85, h * 1.1, ts * 0.85, ry, 0x4a3b33])
      } else if (bIdx === 5) { // rain: dark urban parkway trees
        addLeaf(pick(C_URBAN), 0x353230, 0.92)
      } else if (bIdx === 6) { // coast: Mediterranean Italian cypresses & umbrella pines
        if (r < 0.52) addPine(pick(C_COAST_PINE), false, 0.52) // tall slender cypress
        else addLeaf(pick(C_COAST_PINE), 0x5d4434, 1.15)      // broad umbrella pine
      } else { // sakura: 72% cherry blossoms, 18% spring greens, 10% Japanese cedars
        if (r < 0.72) addLeaf(pick(C_SAKURA), 0x4c3534, 1.12)
        else if (r < 0.90) addLeaf(pick(C_SPR_GREEN), 0x50382e, 1.0)
        else addPine(0x28543a, false, 0.85)
      }
      if (pq[1] <= 16) { obsX.push(tx); obsZ.push(tz); obsR.push(0.36) }
      placed++
    }
  }

  // Desert scrub / marsh reeds (low biome groundcover, non-colliding)
  if (bIdx === 0 || bIdx === 1 || bIdx === 2) {
    const nShrub = bIdx === 0 ? 1500 : bIdx === 1 ? 700 : 1800
    const sCols = bIdx === 0 ? [0x6f7c4c, 0x838a55, 0x9c8b52]
      : bIdx === 1 ? [0xb49a56, 0x8c8148, 0x9c8b50]
      : [0x4c6b3d, 0x627c44, 0x7b7c46, 0x3a5c3f]
    for (let placed = 0, tries = 0; placed < nShrub && tries < nShrub * 8; tries++) {
      const si = Math.floor(rnd() * count)
      const u = rnd(), lat = (rnd() < 0.5 ? 1 : -1) * (8.5 + 80 * u * u)
      const sx = X[si] - Math.cos(A[si]) * lat, sz = Z[si] + Math.sin(A[si]) * lat
      if (!placeQuery(sx, sz, 8.2, pq)) continue
      const y = pq[0]
      if (bIdx === 2) {
        if (y < WATER - 0.6 || y > WATER + 2.2) continue
        shrubs.push([sx, y + 0.55, sz, 0.22 + rnd() * 0.25, 0.9 + rnd() * 1.1, 0.22 + rnd() * 0.25, rnd() * TAU, pick(sCols)])
      } else {
        if (y < WATER + 0.6) continue
        const sc = 0.55 + rnd() * 0.75
        shrubs.push([sx, y + sc * 0.3, sz, sc * 1.1, sc * 0.65, sc * 1.1, rnd() * TAU, pick(sCols)])
      }
      placed++
    }
  }

  // Canyon distant red-rock butte monoliths (far off-road, sculptural desert scale!)
  if (bIdx === 0) {
    const spires = []
    for (let placed = 0, tries = 0; placed < 150 && tries < 2400; tries++) {
      const si = Math.floor(rnd() * count)
      const lat = (rnd() < 0.5 ? 1 : -1) * (42 + rnd() * 180)
      const bx = X[si] - Math.cos(A[si]) * lat, bz = Z[si] + Math.sin(A[si]) * lat
      if (!placeQuery(bx, bz, 36, pq)) continue
      const h = 11 + rnd() * 24, w = 4.5 + rnd() * 9.5
      spires.push([bx, pq[0] + h * 0.38, bz, w, h, w * (0.75 + rnd() * 0.5), rnd() * TAU, pick([0x9e4830, 0xb25a3a, 0x8a3d29, 0xc26e45])])
      placed++
    }
    const spireGeo = new T.CylinderGeometry(0.62, 1.0, 1, 7)
    buildIM(spireGeo, matStd({ color: 0xffffff, roughness: 0.96, flatShading: true }), spires, true, true)
  }

  // Biome rocks & boulders (with collision near road)
  {
    const nRocks = bIdx === 0 ? 880 : bIdx === 1 ? 620 : bIdx === 5 ? 180 : 540
    const rCols = [
      [0x9e4a31, 0xb86240, 0x863f2c], // 0 canyon
      [0xb88b5a, 0x9e7448, 0xc8a06d], // 1 dunes
      [0x4f5850, 0x424a44, 0x5c6458], // 2 marsh
      [0x78746d, 0x8d877e, 0x6c6862], // 3 maple
      [0x666d78, 0x828994, 0x9aa4b0], // 4 snow
      [0x3c434e, 0x4b5360],           // 5 rain
      [0xbdb6a6, 0xa8a190, 0xd0c9b8], // 6 coast
      [0x757b76, 0x8a8f88, 0x6a716c], // 7 sakura
    ][bIdx]
    for (let placed = 0, tries = 0; placed < nRocks && tries < nRocks * 14; tries++) {
      const si = Math.floor(rnd() * count)
      const u = rnd(), lat = (rnd() < 0.5 ? 1 : -1) * (7.4 + 58 * u * u)
      const rx = X[si] - Math.cos(A[si]) * lat, rz = Z[si] + Math.sin(A[si]) * lat
      if (!placeQuery(rx, rz, 7.2, pq) || pq[0] < WATER + 0.3) continue
      const s = (bIdx === 0 ? 0.9 : 0.6) + rnd() * (bIdx === 0 ? 2.2 : 1.5)
      const sx = s * (0.85 + rnd() * 0.35), sy = s * (0.52 + rnd() * 0.38), sz = s * (0.85 + rnd() * 0.35)
      rocks.push([rx, pq[0] + sy * 0.28, rz, sx, sy, sz, rnd() * TAU, pick(rCols), rnd() * TAU, rnd() * TAU])
      if (pq[1] <= 16) { obsX.push(rx); obsZ.push(rz); obsR.push(Math.max(sx, sz) * 0.82) }
      placed++
    }
  }

  const propMat = matStd({ color: 0xffffff, roughness: 0.9, flatShading: true })
  const trunkGeo = new T.CylinderGeometry(0.14, 0.28, 1, 6); trunkGeo.translate(0, 0.5, 0)
  const coneGeo = new T.ConeGeometry(1, 1, 6); coneGeo.translate(0, 0.5, 0)
  const icoGeo = new T.IcosahedronGeometry(1, 0)
  const rockMat = matStd({ color: 0xffffff, roughness: 0.95, flatShading: true })
  buildIM(trunkGeo, propMat, trunks, true)
  buildIM(coneGeo, propMat, cones, true)
  buildIM(icoGeo, propMat, rounds, true)
  buildIM(coneGeo, propMat, snowCaps, true)
  if (shrubs.length) buildIM(bIdx === 2 ? coneGeo : icoGeo, propMat, shrubs, false)
  buildIM(icoGeo, rockMat, rocks, true)

  // --- 9b. Biome 5 (rain): Illuminated Night Skyline, Streetlamps & Cat's-Eye Studs ---
  if (bIdx === 5) {
    const skyTex = tex(256, 512, ctx => {
      ctx.fillStyle = '#0d1422'; ctx.fillRect(0, 0, 256, 512)
      ctx.fillStyle = '#152033'
      for (let x = 0; x < 256; x += 16) ctx.fillRect(x, 0, 2, 512)
      const winColors = ['#ffd482', '#ffe9b8', '#d2e8ff', '#eef7ff', '#5eeeff', '#ff7b96']
      for (let row = 1; row < 47; row++) {
        const floorLit = rnd() < 0.62 ? 0.45 : 0.14
        const floorTint = winColors[Math.floor(rnd() * 4)]
        for (let col = 0; col < 16; col++) {
          if (rnd() > floorLit) continue
          ctx.fillStyle = rnd() < 0.14 ? winColors[4 + (col % 2)] : (rnd() < 0.7 ? floorTint : winColors[Math.floor(rnd() * 4)])
          ctx.fillRect(col * 16 + 3, row * 10 + 2, 10, 6)
        }
      }
    })
    skyTex.wrapS = skyTex.wrapT = T.RepeatWrapping; skyTex.anisotropy = 4

    const towers = [], crowns = [], spires = [], beacons = []
    const addTower = (bx, bz, minH, maxH, minW, maxW) => {
      if (!placeQuery(bx, bz, 36, pq)) return false
      const h = minH + rnd() * (maxH - minH)
      const w = minW + rnd() * (maxW - minW), d = minW + rnd() * (maxW - minW)
      const baseY = Math.max(pq[0], WATER) - 8
      const yaw = Math.floor(rnd() * 4) * (PI * 0.5)
      towers.push([bx, baseY + h * 0.5, bz, w, h, d, yaw])
      if (h > 80) {
        const crownCol = pick([0x4ce2ff, 0xffb85c, 0xff5a8a, 0xd8f0ff])
        crowns.push([bx, baseY + h + 0.6, bz, w * 0.96, 1.4, d * 0.96, yaw, crownCol])
        if (h > 115) {
          spires.push([bx, baseY + h + 6.5, bz, 1, 1, 1, 0])
          beacons.push([bx, baseY + h + 13.0, bz, 1.05, 1.05, 1.05, 0])
        }
      }
      return true
    }
    // Harbor skyline islands (directly across the dark bay from the Start/Finish Bayfront Straight!)
    const clusters = [
      [0, -145, 220, 120, 38, 70, 195],
      [310, -105, 160, 110, 26, 55, 155],
      [-290, -70, 170, 110, 26, 55, 165],
      [80, -940, 760, 220, 56, 65, 185],
      [-1080, -140, 160, 520, 22, 42, 125],
      [1120, -100, 160, 520, 22, 42, 125],
    ]
    for (const [cx, cz, rx, rz, n, h0, h1] of clusters) {
      for (let k = 0, tries = 0; k < n && tries < n * 6; tries++) {
        const bx = cx + (rnd() - 0.5) * 2 * rx, bz = cz + (rnd() - 0.5) * 2 * rz
        if (addTower(bx, bz, h0, h1, 15, 34)) k++
      }
    }
    const towerGeo = new T.BoxGeometry(1, 1, 1)
    const towerMat = matStd({ map: skyTex, emissiveMap: skyTex, emissive: 0xffffff, emissiveIntensity: 1.15, roughness: 0.32, metalness: 0.45 })
    buildIM(towerGeo, towerMat, towers, false, false)
    if (crowns.length) buildIM(new T.BoxGeometry(1, 1, 1), matStd({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.4, roughness: 0.2 }), crowns, false)
    if (spires.length) buildIM(new T.CylinderGeometry(0.14, 0.45, 13, 5), matStd({ color: 0x3b4454, roughness: 0.5, metalness: 0.6 }), spires, false)
    if (beacons.length) buildIM(new T.SphereGeometry(1, 6, 6), matStd({ color: 0xff2b3a, emissive: 0xff2233, emissiveIntensity: 2.4, roughness: 0.2 }), beacons, false)

    // Highway streetlamps & glowing road-edge cat's-eyes
    const lampPoles = [], lampHeads = [], studsL = [], studsR = []
    for (let s = 24; s < length - 12; s += 48) {
      if (nearGate(s, 14)) continue
      const k = K[Math.floor(s / step) % count]
      const side = k >= 0 ? -1 : 1, l = side * (HW + 2.75)
      samplePose(s, l, tmpPose)
      const py = roadProfileY(tmpPose[3], tmpPose[4], l)
      const yaw = tmpPose[2] + (side < 0 ? PI : 0)
      lampPoles.push([tmpPose[0], py, tmpPose[1], 1, 1, 1, yaw])
      lampHeads.push([tmpPose[0], py, tmpPose[1], 1, 1, 1, yaw])
      obsX.push(tmpPose[0]); obsZ.push(tmpPose[1]); obsR.push(0.22)
    }
    for (let s = 9; s < length - 9; s += 18) {
      for (const side of [-1, 1]) {
        const l = side * (HW + 0.08); samplePose(s, l, tmpPose)
        const py = roadY(tmpPose[3], tmpPose[4], l) + 0.025
        ;(side > 0 ? studsL : studsR).push([tmpPose[0], py, tmpPose[1], 1, 1, 1, tmpPose[2]])
      }
    }
    const pVert = new T.CylinderGeometry(0.08, 0.13, 7.2, 6); pVert.translate(0, 3.6, 0)
    const pArm = new T.BoxGeometry(2.2, 0.1, 0.1); pArm.translate(1.05, 7.15, 0)
    buildIM(mergeGeos([pVert, pArm]), matStd({ color: 0x3b424f, roughness: 0.45, metalness: 0.7 }), lampPoles, false)
    const lHead = new T.BoxGeometry(0.9, 0.12, 0.34); lHead.translate(2.05, 7.05, 0)
    buildIM(lHead, matStd({ color: 0xfff0cc, emissive: 0xffd999, emissiveIntensity: 2.3, roughness: 0.2 }), lampHeads, false)
    const studGeo = new T.BoxGeometry(0.16, 0.04, 0.24)
    buildIM(studGeo, matStd({ color: 0x68eaff, emissive: 0x3ce0ff, emissiveIntensity: 1.9, roughness: 0.2 }), studsL, false)
    buildIM(studGeo, matStd({ color: 0xffc45c, emissive: 0xffa833, emissiveIntensity: 1.9, roughness: 0.2 }), studsR, false)
  }

  // --- 10. Obstacle Collision CSR Grid (exact prior query math) ---
  const OCELL = 16, oMinX = minX - 24, oMinZ = minZ - 24
  const oCols = Math.ceil((maxX - minX + 48) / OCELL) + 1, oRows = Math.ceil((maxZ - minZ + 48) / OCELL) + 1
  const { off: oOff, idx: oOrder } = buildCSR(obsX, obsZ, obsX.length, oMinX, oMinZ, oCols, oRows, OCELL)
  const oX = new Float32Array(obsX.length), oZ = new Float32Array(obsX.length), oR = new Float32Array(obsX.length)
  for (let i = 0; i < obsX.length; i++) { const src = oOrder[i]; oX[i] = obsX[src]; oZ[i] = obsZ[src]; oR[i] = obsR[src] }

  function collide(x, z, r) {
    const c0 = Math.floor((x - oMinX) / OCELL), r0 = Math.floor((z - oMinZ) / OCELL)
    if (c0 < -1 || c0 > oCols || r0 < -1 || r0 > oRows) return false
    for (let rr = Math.max(0, r0 - 1), rHi = Math.min(oRows - 1, r0 + 1); rr <= rHi; rr++)
      for (let cc = Math.max(0, c0 - 1), cHi = Math.min(oCols - 1, c0 + 1); cc <= cHi; cc++)
        for (let id = rr * oCols + cc, k = oOff[id], e = oOff[id + 1]; k < e; k++) {
          const dx = x - oX[k], dz = z - oZ[k], sr = r + oR[k]
          if (dx * dx + dz * dz < sr * sr) return true
        }
    return false
  }

  // --- 11. Roadside Marker Posts, Corner Chevrons & Bilingual Biome Gates ---
  const wPosts = [], rRefs = [], sPoles = []
  const postStep = bIdx === 1 || bIdx === 4 ? 36 : 42
  for (let s = 20; s < length - 10; s += postStep) {
    if (nearGate(s)) continue
    for (const side of [-1, 1]) {
      const l = side * (HW + 1.65); samplePose(s, l, tmpPose)
      const py = roadProfileY(tmpPose[3], tmpPose[4], l)
      if (bIdx === 4) sPoles.push([tmpPose[0], py + 0.88, tmpPose[1], 1, 1, 1, tmpPose[2]])
      else {
        wPosts.push([tmpPose[0], py + 0.45, tmpPose[1], 1, 1, 1, tmpPose[2]])
        rRefs.push([tmpPose[0], py + 0.78, tmpPose[1], 1, 1, 1, tmpPose[2]])
      }
    }
  }
  const postCol = bIdx === 0 ? 0xe5d3bc : bIdx === 1 ? 0xf6f0e4 : 0xf2f2f2
  const refCol = bIdx === 5 ? 0x48e0ff : bIdx === 1 ? 0xff4c24 : 0xe62020
  const refEm = bIdx === 5 ? 0x35d6ff : 0x3a0606
  if (wPosts.length) buildIM(new T.BoxGeometry(0.12, 1.0, 0.12), matStd({ color: postCol, roughness: 0.7 }), wPosts, true)
  if (rRefs.length) buildIM(new T.BoxGeometry(0.13, 0.16, 0.13), matStd({ color: refCol, emissive: refEm, emissiveIntensity: bIdx === 5 ? 1.8 : 1, roughness: 0.25 }), rRefs, false)
  if (sPoles.length) buildIM(new T.BoxGeometry(0.09, 1.85, 0.09), matStd({ color: 0xff6a1a, roughness: 0.55 }), sPoles, true)

  const makeChevronTex = dir => {
    const t = tex(256, 170, ctx => {
      ctx.fillStyle = bIdx === 5 ? '#1b2230' : '#c82020'; ctx.fillRect(0, 0, 256, 170)
      ctx.strokeStyle = bIdx === 5 ? '#ffd23f' : '#ffffff'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 244, 158)
      ctx.fillStyle = bIdx === 5 ? '#ffd23f' : '#ffffff'
      for (const cx of (dir > 0 ? [90, 176] : [80, 166])) {
        ctx.beginPath(); ctx.moveTo(cx + dir * 28, 85); ctx.lineTo(cx - dir * 18, 28); ctx.lineTo(cx - dir * 42, 28)
        ctx.lineTo(cx + dir * 4, 85); ctx.lineTo(cx - dir * 42, 142); ctx.lineTo(cx - dir * 18, 142); ctx.closePath(); ctx.fill()
      }
    })
    t.anisotropy = 4; return t
  }
  const chevL = [], chevR = [], chevPosts = [], K_MIN = 1 / 62
  for (let s = 7; s < length - 7; s += 14) {
    if (nearGate(s)) continue
    const k = K[Math.floor(s / step) % count]; if (Math.abs(k) <= K_MIN) continue
    const isLeft = k > 0, l = (isLeft ? -1 : 1) * (HW + 2.45); samplePose(s, l, tmpPose)
    const py = roadProfileY(tmpPose[3], tmpPose[4], l)
    ;(isLeft ? chevL : chevR).push([tmpPose[0], py + 1.45, tmpPose[1], 1, 1, 1, tmpPose[2]])
    chevPosts.push([tmpPose[0], py, tmpPose[1], 1, 1, 1, tmpPose[2]])
  }
  if (chevPosts.length) {
    const cPostGeo = new T.BoxGeometry(0.08, 1.8, 0.08); cPostGeo.translate(0, 0.8, -0.07)
    const cBackGeo = new T.BoxGeometry(1.22, 0.82, 0.04); cBackGeo.translate(0, 1.45, -0.03)
    buildIM(mergeGeos([cPostGeo, cBackGeo]), matStd({ color: 0x3b3e44, roughness: 0.7 }), chevPosts, true)
  }
  let chevTexL = null, chevTexR = null
  if (chevL.length) {
    chevTexL = makeChevronTex(-1)
    const chevMatL = matStd({ map: chevTexL, roughness: 0.45, emissiveMap: bIdx === 5 ? chevTexL : null, emissive: bIdx === 5 ? 0xffffff : 0x000000, emissiveIntensity: bIdx === 5 ? 0.85 : 0 })
    buildIM(new T.PlaneGeometry(1.2, 0.8), chevMatL, chevL, false)
  }
  if (chevR.length) {
    chevTexR = makeChevronTex(1)
    const chevMatR = matStd({ map: chevTexR, roughness: 0.45, emissiveMap: bIdx === 5 ? chevTexR : null, emissive: bIdx === 5 ? 0xffffff : 0x000000, emissiveIntensity: bIdx === 5 ? 0.85 : 0 })
    buildIM(new T.PlaneGeometry(1.2, 0.8), chevMatR, chevR, false)
  }

  // Bilingual Biome Overhead Gates (zero outdated 4-season signs!)
  const accentCss = bMeta.accent || '#d96b38'
  const bannerBg = scaleCss(accentCss, 0.34, 12)
  const bannerBgSub = scaleCss(accentCss, 0.24, 16)
  const gateSpecs = [
    [bannerBg, `${bMeta.zh}`, `${String(bMeta.en || cfg.id).toUpperCase()}  ·  START / FINISH`],
    [bannerBgSub, '赛段 2 / 4  ·  SECTOR 2', `${bMeta.zh}  ·  ${bMeta.en || cfg.id}`],
    [bannerBgSub, '赛段 3 / 4  ·  SECTOR 3', `${bMeta.zh}  ·  ${bMeta.en || cfg.id}`],
    [bannerBgSub, '赛段 4 / 4  ·  SECTOR 4', `${bMeta.zh}  ·  ${bMeta.en || cfg.id}`],
  ]
  const bannerTex = tex(1024, 768, ctx => {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (let g = 0; g < 4; g++) {
      const y0 = g * 192, [bg, title, sub] = gateSpecs[g]
      ctx.fillStyle = bg; ctx.fillRect(0, y0, 1024, 192)
      ctx.fillStyle = accentCss; ctx.fillRect(0, y0 + 6, 1024, 8); ctx.fillRect(0, y0 + 178, 1024, 8)
      if (g === 0) {
        // Subtle checkered race blocks at both ends of Start/Finish gantry
        for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(18,22,28,0.55)'
          ctx.fillRect(14 + c * 22, y0 + 22 + r * 24, 22, 24)
          ctx.fillRect(966 + c * 22, y0 + 22 + r * 24, 22, 24)
        }
      }
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 74px "Microsoft YaHei", "PingFang SC", sans-serif'
      ctx.fillText(title, 512, y0 + 76, 860)
      ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", sans-serif'
      ctx.fillText(sub, 512, y0 + 146, 860)
    }
  })
  bannerTex.anisotropy = 4
  const frameGeos = [], bannerGeos = [], mat4 = new T.Matrix4()
  for (let g = 0; g < 4; g++) {
    samplePose(zoneStarts[g], 0, tmpPose)
    const main = g === 0, postH = main ? 6.0 : 5.4, postW = main ? 0.34 : 0.24
    const span = (HW + 1.65) * 2, bw = main ? 9.8 : 9.5, bh = main ? 1.45 : 1.25, by = main ? 4.9 : 4.5
    dummy.position.set(tmpPose[0], tmpPose[3], tmpPose[1]); dummy.rotation.set(0, tmpPose[2], 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); mat4.copy(dummy.matrix)
    const addPart = (geo, tx, ty, tz) => { geo.translate(tx, ty, tz); geo.applyMatrix4(mat4); frameGeos.push(geo) }
    addPart(new T.BoxGeometry(postW, postH + 0.4, postW), -span * 0.5, postH * 0.5 - 0.2, 0)
    addPart(new T.BoxGeometry(postW, postH + 0.4, postW), span * 0.5, postH * 0.5 - 0.2, 0)
    addPart(new T.BoxGeometry(span + postW, postW, postW), 0, postH - postW * 0.5, 0)
    if (main) addPart(new T.BoxGeometry(span, 0.18, 0.18), 0, by - bh * 0.5 - 0.1, 0)
    const vTop = 1 - g * 0.25 - 0.004, vBot = 1 - (g + 1) * 0.25 + 0.004
    for (const back of [false, true]) {
      const bg = new T.PlaneGeometry(bw, bh), uvA = bg.attributes.uv.array
      for (let k = 1; k < uvA.length; k += 2) uvA[k] = uvA[k] > 0.5 ? vTop : vBot
      if (back) bg.rotateY(PI)
      bg.translate(0, by, back ? -0.05 : 0.05); bg.applyMatrix4(mat4); bannerGeos.push(bg)
    }
  }
  addMesh(mergeGeos(frameGeos), matStd({ color: 0x383c42, roughness: 0.55, metalness: 0.45 }), false, true)
  const gateBannerMat = matStd({
    map: bannerTex,
    roughness: 0.62,
    emissiveMap: bIdx === 5 ? bannerTex : null,
    emissive: bIdx === 5 ? 0xffffff : 0x000000,
    emissiveIntensity: bIdx === 5 ? 0.78 : 0,
  })
  addMesh(mergeGeos(bannerGeos), gateBannerMat, false, true)

  // --- 12. Minimap SVG (biome-accent palette + 4 sector dividers) ---
  function minimap(svg) {
    const NS = 'http://www.w3.org/2000/svg'
    const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e }
    const spanX = maxX - minX, spanZ = maxZ - minZ, pad = Math.max(spanX, spanZ) * 0.055
    const sc = Math.max(spanX, spanZ) / 2100
    svg.setAttribute('viewBox', `${(minX - pad).toFixed(0)} ${(minZ - pad).toFixed(0)} ${(spanX + pad * 2).toFixed(0)} ${(spanZ + pad * 2).toFixed(0)}`)
    svg.replaceChildren()

    const sectorStrokes = [
      accentCss,
      scaleCss(accentCss, 0.85, 36),
      scaleCss(accentCss, 0.92, 10),
      scaleCss(accentCss, 0.78, 52),
    ]
    // Subtle dark casing for contrast
    const allPts = []
    for (let i = 0; i < count; i += 4) allPts.push(`${X[i].toFixed(1)},${Z[i].toFixed(1)}`)
    allPts.push(`${X[0].toFixed(1)},${Z[0].toFixed(1)}`)
    svg.appendChild(el('polyline', {
      points: allPts.join(' '), fill: 'none', stroke: 'rgba(6,10,16,0.72)',
      'stroke-width': (36 * sc).toFixed(1), 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }))
    for (let z = 0; z < 4; z++) {
      const i0 = zIdx[z], i1 = z < 3 ? zIdx[z + 1] : count, ptsStr = []
      for (let i = i0; i < i1; i += 4) ptsStr.push(`${X[i].toFixed(1)},${Z[i].toFixed(1)}`)
      const ei = i1 % count; ptsStr.push(`${X[ei].toFixed(1)},${Z[ei].toFixed(1)}`)
      svg.appendChild(el('polyline', {
        points: ptsStr.join(' '), fill: 'none', stroke: sectorStrokes[z],
        'stroke-width': (25 * sc).toFixed(1), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.94,
      }))
    }
    // Sector split ticks (sectors 2..4)
    for (let g = 1; g < 4; g++) {
      const si = zIdx[g], lx = -Math.cos(A[si]) * 24 * sc, lz = Math.sin(A[si]) * 24 * sc
      svg.appendChild(el('line', {
        x1: (X[si] - lx).toFixed(1), y1: (Z[si] - lz).toFixed(1),
        x2: (X[si] + lx).toFixed(1), y2: (Z[si] + lz).toFixed(1),
        stroke: 'rgba(255,255,255,0.75)', 'stroke-width': (9 * sc).toFixed(1), 'stroke-linecap': 'round',
      }))
    }
    // Start/Finish line
    const lx0 = -Math.cos(A[0]) * 36 * sc, lz0 = Math.sin(A[0]) * 36 * sc
    svg.appendChild(el('line', {
      x1: (X[0] - lx0).toFixed(1), y1: (Z[0] - lz0).toFixed(1),
      x2: (X[0] + lx0).toFixed(1), y2: (Z[0] + lz0).toFixed(1),
      stroke: '#ffffff', 'stroke-width': (14 * sc).toFixed(1), 'stroke-linecap': 'round',
    }))
    const marker = el('path', {
      id: 'location',
      d: `M 0 ${(-42 * sc).toFixed(1)} L ${(26 * sc).toFixed(1)} ${(28 * sc).toFixed(1)} L 0 ${(14 * sc).toFixed(1)} L ${(-26 * sc).toFixed(1)} ${(28 * sc).toFixed(1)} Z`,
      fill: '#ff3b30', stroke: '#ffffff', 'stroke-width': (6 * sc).toFixed(1), 'stroke-linejoin': 'round',
    })
    const ghost = el('circle', { r: (24 * sc).toFixed(1), fill: '#8fe3ff', stroke: '#0b1016', 'stroke-width': (6 * sc).toFixed(1), display: 'none' })
    svg.append(ghost, marker)
    const R2D = 180 / PI
    return (state, other) => {
      ghost.setAttribute('display', other ? 'inline' : 'none')
      if (other) { ghost.setAttribute('cx', other.x.toFixed(1)); ghost.setAttribute('cy', other.z.toFixed(1)) }
      marker.setAttribute('transform', `translate(${(state.x || 0).toFixed(1)} ${(state.z || 0).toFixed(1)}) rotate(${(-(state.a || 0) * R2D).toFixed(1)})`)
    }
  }

  // --- 13. Elaborate Landmarks & Roadside Foliage Hook (landmarks.js) ---
  const lmHandle = addLandmarks({
    group,
    biome: bIdx,
    random: rnd,
    tex,
    length,
    pose,
    height,
    locate: (x, z) => locateInto(x, z, -1, pubLoc),
  })

  // --- 14. Stage Teardown & GPU Resource Disposal ---
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    if (typeof lmHandle === 'function') { try { lmHandle() } catch {} }
    else if (lmHandle && typeof lmHandle.dispose === 'function') { try { lmHandle.dispose() } catch {} }

    const geos = new Set(), mats = new Set(), texs = new Set()
    const TEX_KEYS = ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap', 'aoMap', 'alphaMap', 'lightMap', 'specularMap']
    group.traverse(obj => {
      if (obj.geometry) geos.add(obj.geometry)
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const m of list) {
          if (!m) continue
          mats.add(m)
          for (const k of TEX_KEYS) {
            const tx = m[k]
            if (tx && tx !== scene?.environment && typeof tx.dispose === 'function') texs.add(tx)
          }
        }
      }
      if (obj.isInstancedMesh && typeof obj.dispose === 'function') obj.dispose()
    })
    // Ensure shared prop geometries are also disposed if unused in a desert/urban biome
    geos.add(trunkGeo); geos.add(coneGeo); geos.add(icoGeo)
    mats.add(propMat); mats.add(rockMat); mats.add(terrainMat); mats.add(roadMat)
    if (chevTexL) texs.add(chevTexL)
    if (chevTexR) texs.add(chevTexR)
    texs.add(bannerTex)

    if (group.parent) group.parent.remove(group)
    group.clear()
    for (const t of texs) t.dispose()
    for (const m of mats) m.dispose()
    for (const g of geos) g.dispose()
  }

  console.info('rally stage', bMeta.id || cfg.id, length.toFixed(0) + ' m', (performance.now() - t0).toFixed(0) + ' ms')
  return {
    group,
    biome: bIdx,
    length,
    samples: { X, Z, H, S, A, K, zone, count },
    zoneStarts,
    locate: (x, z, hint = -1) => locateInto(x, z, hint, pubLoc),
    height,
    surfaceAt,
    zoneAt,
    pose,
    gates,
    collide,
    minimap,
    atmosphere,
    dispose,
  }
}
