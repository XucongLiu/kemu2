import * as T from 'three'

export const RALLY_POINTS = [
  [-640,760],[-480,775],[-380,740],[-300,790],[-180,800],[-80,740],[20,760],[100,820],[220,800],[300,720],[400,700],[470,760],[540,830],[660,840],[760,780],[830,700],
  [900,660],[960,560],[1030,500],[1090,420],[1080,330],[1010,260],[990,160],[1040,80],[1050,-60],[1010,-200],[1060,-290],[1130,-340],[1140,-450],[1080,-540],[1010,-610],
  [930,-690],[860,-760],[760,-730],[690,-660],[610,-690],[590,-780],[650,-840],[600,-900],[500,-880],[430,-820],[350,-850],[290,-920],[200,-900],[150,-830],[60,-800],[0,-720],[-80,-700],[-140,-780],[-220,-830],[-320,-780],[-400,-800],[-460,-870],[-560,-860],[-620,-780],[-700,-740],
  [-780,-660],[-800,-570],[-1000,-510],[-1045,-472],[-1000,-432],[-800,-392],[-756,-352],[-800,-312],[-1000,-262],[-1045,-222],[-1000,-185],[-880,-150],[-850,-60],[-920,20],[-990,110],[-960,210],[-880,260],[-860,360],[-930,450],[-900,560],[-800,640],[-720,740],
]

export const ZONES = [
  { name: '春 · 晴', title: '春 · 花谷柏油', surface: 'asphalt', from: 0 },
  { name: '夏 · 雨', title: '夏 · 湖畔湿滑柏油', surface: 'wet', from: 16 },
  { name: '秋 · 叶', title: '秋 · 林间砂石', surface: 'gravel', from: 31 },
  { name: '冬 · 雪', title: '冬 · 雪岭垭口', surface: 'snow', from: 56 },
]

const PI = Math.PI, TAU = PI * 2, HW = 3.5, WATER = -18
const GRIP = { asphalt: 1.0, wet: 0.74, gravel: 0.62, snow: 0.36, grass: 0.5 }
const ZONE_MINI = ['#9fd36a', '#5fb3e6', '#f0a040', '#e8f2ff']
const ZONE_VERGE = [0x86ad4e, 0x4d7d3a, 0x9a7f45, 0xeef3fa]
const ATMO_DEF = [
  { fog: 0xf3dcb8, density: 0.0042, sun: 0xffe2b0, sunI: 2.6, amb: 0.85, cloud: 0, rain: 0, snow: 0 },
  { fog: 0xa9b9c6, density: 0.0085, sun: 0xd9e6f5, sunI: 0.65, amb: 1.2, cloud: 1, rain: 1, snow: 0 },
  { fog: 0xf0c08a, density: 0.0055, sun: 0xffc27a, sunI: 2.2, amb: 0.8, cloud: 0.15, rain: 0, snow: 0 },
  { fog: 0xdbe6f2, density: 0.0075, sun: 0xe8f1ff, sunI: 1.35, amb: 0.95, cloud: 0.75, rain: 0, snow: 1 },
]

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const sig = t => 1 / (1 + Math.exp(-t))
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t) }
const wrapAng = a => a > PI ? a - TAU : a < -PI ? a + TAU : a
const matStd = p => new T.MeshStandardMaterial(p)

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

function natural(x, z) {
  const dx = x - 640
  return 0.02 * (-0.5 * x - 0.3 * z) + 62 * sig((-z - 280) / 110) * sig((-x - 560) / 110) -
    26 * Math.exp(-(dx * dx / 51200 + z * z / 180000)) + 7 * fbm(x / 260, z / 260)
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

export function rallyStage({ scene, tex, random }) {
  const t0 = performance.now()
  const group = new T.Group()
  scene.add(group)
  const addMesh = (geo, mat, recv = false, cast = false) => {
    const m = new T.Mesh(geo, mat); m.receiveShadow = recv; m.castShadow = cast; group.add(m); return m
  }

  // --- 1. Closed centripetal Catmull-Rom (alpha=0.5) & 2 m arc-length resample ---
  const pts = RALLY_POINTS, nPts = pts.length, SUB = 40, denseN = nPts * SUB
  const dX = new Float32Array(denseN), dZ = new Float32Array(denseN)
  const cumS = new Float64Array(denseN + 1), cpS = new Float64Array(nPts)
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
  for (let m = 0; m < denseN; m++) { if (m % SUB === 0) cpS[m / SUB] = cumS[m]; const n = (m + 1) % denseN; cumS[m + 1] = cumS[m] + Math.hypot(dX[n] - dX[m], dZ[n] - dZ[m]) }
  const length = cumS[denseN], halfLen = length * 0.5, count = Math.round(length / 2), step = length / count
  const zoneStarts = [0, cpS[ZONES[1].from], cpS[ZONES[2].from], cpS[ZONES[3].from]]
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
    zone[i] = s < zoneStarts[1] ? 0 : s < zoneStarts[2] ? 1 : s < zoneStarts[3] ? 2 : 3
  }
  for (let i = 0; i < count; i++) { const p = (i - 1 + count) % count, n = (i + 1) % count; A[i] = Math.atan2(-(X[n] - X[p]), -(Z[n] - Z[p])) }
  const kRaw = new Float32Array(count)
  for (let i = 0; i < count; i++) kRaw[i] = wrapAng(A[(i + 1) % count] - A[(i - 1 + count) % count]) / (2 * step)
  for (let i = 0; i < count; i++) { let acc = 0; for (let k = -5; k <= 5; k++) acc += kRaw[(i + k + count) % count]; K[i] = acc / 11 }

  // --- 2. Road height: natural -> sigma 40m -> 9% grade limit -> sigma 10m -> >= WATER+1.5 ---
  const rawH = new Float32Array(count)
  for (let i = 0; i < count; i++) rawH[i] = natural(X[i], Z[i])
  const smH = gaussSmooth(rawH, 40, step), maxD = 0.09 * step
  // Symmetric exact 9% Lipschitz projection via average of upper and lower envelopes
  const hDown = new Float32Array(smH), hUp = new Float32Array(smH)
  for (let p = 0; p < 2; p++) {
    for (let i = 0; i < count; i++) { const j = (i + 1) % count; if (hDown[j] > hDown[i] + maxD) hDown[j] = hDown[i] + maxD; if (hUp[j] < hUp[i] - maxD) hUp[j] = hUp[i] - maxD }
    for (let i = count - 1; i >= 0; i--) { const j = (i + 1) % count; if (hDown[i] > hDown[j] + maxD) hDown[i] = hDown[j] + maxD; if (hUp[i] < hUp[j] - maxD) hUp[i] = hUp[j] - maxD }
  }
  for (let i = 0; i < count; i++) smH[i] = 0.5 * (hDown[i] + hUp[i])
  const H = gaussSmooth(smH, 10, step)
  for (let i = 0; i < count; i++) if (H[i] < WATER + 1.5) H[i] = WATER + 1.5

  // Segment vectors & 40 m road spatial hash
  const DX = new Float32Array(count), DZ = new Float32Array(count), LEN2 = new Float32Array(count)
  for (let i = 0; i < count; i++) { const j = (i + 1) % count, dx = X[j] - X[i], dz = Z[j] - Z[i]; DX[i] = dx; DZ[i] = dz; LEN2[i] = Math.max(1e-6, dx * dx + dz * dz) }
  const CELL = 40, gMinX = minX - CELL, gMinZ = minZ - CELL
  const gCols = Math.ceil((maxX - minX) / CELL) + 3, gRows = Math.ceil((maxZ - minZ) / CELL) + 3
  const { off: cellOff, idx: cellIdx } = buildCSR(X, Z, count, gMinX, gMinZ, gCols, gRows, CELL)
  const nearRoadCell = new Uint8Array(gCols * gRows)
  for (let i = 0; i < count; i++) {
    const c = Math.floor((X[i] - gMinX) / CELL), r = Math.floor((Z[i] - gMinZ) / CELL)
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++)
      if (r + dr >= 0 && r + dr < gRows && c + dc >= 0 && c + dc < gCols) nearRoadCell[(r + dr) * gCols + c + dc] = 1
  }

  // --- 3. Allocation-free physics queries ---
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
  const blendOut = { a: 0, b: 0, t: 0 }
  function zoneBlend(s) {
    const w = wrapS(s)
    for (let b = 0; b < 4; b++) {
      let d = w - zoneStarts[b]
      if (d > halfLen) d -= length; else if (d < -halfLen) d += length
      if (d > -120 && d < 120) { blendOut.a = (b + 3) & 3; blendOut.b = b; blendOut.t = smoothstep(-120, 120, d); return blendOut }
    }
    const z = zoneAt(w); blendOut.a = z; blendOut.b = z; blendOut.t = 0; return blendOut
  }

  const roadY = (h, k, l) => h - 0.02 * Math.abs(l) - clamp(k * 45, -0.05, 0.05) * l
  // Exact roadY on carriageway (|l|<=HW), matching ribbon shoulder/verge out to |l|=HW+6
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
    locateInto(x, z, hHint, hLoc); hHint = hLoc.i
    if (Math.abs(hLoc.lateral) <= HW + 6) {
      const i = hLoc.i, j = (i + 1) % count
      return roadProfileY(H[i] + (H[j] - H[i]) * lastT, K[i] + (K[j] - K[i]) * lastT, hLoc.lateral)
    }
    return groundWithLoc(x, z, hLoc, lastT)
  }

  const surfOut = { kind: 'asphalt', zone: 0, grip: 1, s: 0, lateral: 0, i: 0 }
  function surfaceAt(x, z, hint = -1) {
    locateInto(x, z, hint, sLoc)
    const zi = zoneAt(sLoc.s), kind = Math.abs(sLoc.lateral) <= HW + 1.2 ? ZONES[zi].surface : (zi === 3 ? 'snow' : 'grass')
    surfOut.kind = kind; surfOut.zone = zi; surfOut.grip = GRIP[kind]; surfOut.s = sLoc.s; surfOut.lateral = sLoc.lateral; surfOut.i = sLoc.i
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

  const atmoPresets = ATMO_DEF.map(p => ({ ...p, fog: new T.Color(p.fog), sun: new T.Color(p.sun) }))
  const atmoOut = { fog: new T.Color(), density: 0, sun: new T.Color(), sunI: 0, amb: 0, cloud: 0, rain: 0, snow: 0 }
  function atmosphere(s) {
    const bl = zoneBlend(s), a = atmoPresets[bl.a], b = atmoPresets[bl.b], t = bl.t
    atmoOut.fog.copy(a.fog).lerp(b.fog, t); atmoOut.sun.copy(a.sun).lerp(b.sun, t)
    atmoOut.density = a.density + (b.density - a.density) * t; atmoOut.sunI = a.sunI + (b.sunI - a.sunI) * t
    atmoOut.amb = a.amb + (b.amb - a.amb) * t; atmoOut.cloud = a.cloud + (b.cloud - a.cloud) * t
    atmoOut.rain = a.rain + (b.rain - a.rain) * t; atmoOut.snow = a.snow + (b.snow - a.snow) * t
    return atmoOut
  }

  const gates = ZONES.map((z, idx) => ({ s: zoneStarts[idx], zone: idx, name: z.title }))
  const zIdx = [0, 0, 0, 0]
  for (let k = 1; k < 4; k++) { let i = 0; while (i < count && zone[i] < k) i++; zIdx[k] = i }

  // --- 4. Terrain (6 m spacing, 240 m frustum-culled tiles, 20 m coarse Voronoi) ---
  const TILE = 240, TSTEP = 6, TSEG = 40
  const tCols = Math.ceil((maxX - minX + 760) / TILE), tRows = Math.ceil((maxZ - minZ + 760) / TILE)
  const tMinX = 0.5 * (minX + maxX) - tCols * 120, tMinZ = 0.5 * (minZ + maxZ) - tRows * 120
  const nx = tCols * TSEG + 1, nz = tRows * TSEG + 1

  const CSTEP = 20, cCols = Math.ceil((tCols * TILE) / CSTEP) + 1, cRows = Math.ceil((tRows * TILE) / CSTEP) + 1
  const cIdx = new Int32Array(cCols * cRows).fill(-1), cD2 = new Float32Array(cCols * cRows).fill(1e30)
  for (let i = 0; i < count; i += 2) {
    const cc = clamp(Math.floor((X[i] - tMinX) / CSTEP), 0, cCols - 1), cr = clamp(Math.floor((Z[i] - tMinZ) / CSTEP), 0, cRows - 1)
    const id = cr * cCols + cc, d2 = (X[i] - (tMinX + (cc + 0.5) * CSTEP)) ** 2 + (Z[i] - (tMinZ + (cr + 0.5) * CSTEP)) ** 2
    if (d2 < cD2[id]) { cD2[id] = d2; cIdx[id] = i }
  }
  const relax = (id, nid, cx, cz) => { const si = cIdx[nid]; if (si < 0) return; const d2 = (cx - X[si]) ** 2 + (cz - Z[si]) ** 2; if (d2 < cD2[id]) { cD2[id] = d2; cIdx[id] = si } }
  for (let pass = 0; pass < 2; pass++) for (let dir = 1; dir >= -1; dir -= 2) {
    for (let r = dir > 0 ? 0 : cRows - 1; r >= 0 && r < cRows; r += dir) {
      const cz = tMinZ + (r + 0.5) * CSTEP, pr = r - dir
      for (let c = dir > 0 ? 0 : cCols - 1; c >= 0 && c < cCols; c += dir) {
        const id = r * cCols + c, cx = tMinX + (c + 0.5) * CSTEP, pc = c - dir
        if (pc >= 0 && pc < cCols) relax(id, r * cCols + pc, cx, cz)
        if (pr >= 0 && pr < cRows) {
          relax(id, pr * cCols + c, cx, cz)
          if (pc >= 0 && pc < cCols) relax(id, pr * cCols + pc, cx, cz)
          if (c + dir >= 0 && c + dir < cCols) relax(id, pr * cCols + c + dir, cx, cz)
        }
      }
    }
  }

  const gridH = new Float32Array(nx * nz), gridS = new Float32Array(nx * nz)
  for (let iz = 0; iz < nz; iz++) {
    const wz = tMinZ + iz * TSTEP, rowOff = iz * nx, gr = Math.floor((wz - gMinZ) / CELL)
    const cr = clamp(Math.floor((wz - tMinZ) / CSTEP), 0, cRows - 1)
    for (let ix = 0; ix < nx; ix++) {
      const wx = tMinX + ix * TSTEP, gc = Math.floor((wx - gMinX) / CELL)
      if (gr >= 0 && gr < gRows && gc >= 0 && gc < gCols && nearRoadCell[gr * gCols + gc]) {
        locateInto(wx, wz, -1, tmpLoc); gridH[rowOff + ix] = groundWithLoc(wx, wz, tmpLoc, lastT); gridS[rowOff + ix] = tmpLoc.s
      } else {
        gridH[rowOff + ix] = natural(wx, wz)
        const si = cIdx[cr * cCols + clamp(Math.floor((wx - tMinX) / CSTEP), 0, cCols - 1)]
        gridS[rowOff + ix] = si >= 0 ? S[si] : 0
      }
    }
  }

  const C = hex => new T.Color(hex), tmpC1 = new T.Color(), tmpC2 = new T.Color()
  const cSpr = C(0x86ad4e), cSprM = C(0xc9d86a), cSum = C(0x4d7d3a), cAut = C(0xa6894a)
  const cAutP = C(0xc0702e), cWin = C(0xeef3fa), cWinR = C(0x8d8f94), cRock = C(0x8a7f72), cSand = C(0x8c8466)
  const zoneColAt = (z, wx, wz, slope, out) => {
    if (z === 0) { out.copy(cSpr); const p = smoothstep(0.18, 0.52, vnoise(wx / 72, wz / 72)); if (p > 0) out.lerp(cSprM, p) }
    else if (z === 1) out.copy(cSum)
    else if (z === 2) { out.copy(cAut); const p = smoothstep(0.08, 0.48, vnoise(wx / 68, wz / 68)); if (p > 0) out.lerp(cAutP, p) }
    else { out.copy(cWin); if (slope > 0.42) out.lerp(cWinR, smoothstep(0.42, 0.56, slope)) }
    if (z !== 3 && slope > 0.56) out.lerp(cRock, smoothstep(0.56, 0.72, slope))
    return out
  }

  const gridRGB = new Float32Array(nx * nz * 3), gridN = new Float32Array(nx * nz * 3)
  for (let iz = 0; iz < nz; iz++) {
    const wz = tMinZ + iz * TSTEP, rowOff = iz * nx, iz0 = iz > 0 ? iz - 1 : 0, iz1 = iz + 1 < nz ? iz + 1 : nz - 1
    for (let ix = 0; ix < nx; ix++) {
      const wx = tMinX + ix * TSTEP, idx = rowOff + ix, o3 = idx * 3
      const ix0 = ix > 0 ? ix - 1 : 0, ix1 = ix + 1 < nx ? ix + 1 : nx - 1
      const dhdx = (gridH[rowOff + ix1] - gridH[rowOff + ix0]) / ((ix1 - ix0) * TSTEP)
      const dhdz = (gridH[iz1 * nx + ix] - gridH[iz0 * nx + ix]) / ((iz1 - iz0) * TSTEP)
      const invN = 1 / Math.hypot(dhdx, 1, dhdz), slope = Math.hypot(dhdx, dhdz), h = gridH[idx], bl = zoneBlend(gridS[idx])
      gridN[o3] = -dhdx * invN; gridN[o3 + 1] = invN; gridN[o3 + 2] = -dhdz * invN
      zoneColAt(bl.a, wx, wz, slope, tmpC1)
      if (bl.t > 0) tmpC1.lerp(zoneColAt(bl.b, wx, wz, slope, tmpC2), bl.t)
      if (h < WATER + 0.8) tmpC1.lerp(cSand, 1 - smoothstep(WATER + 0.2, WATER + 0.8, h))
      const br = 1 + 0.08 * hash2(ix * 3 + 17, iz * 3 + 31)
      gridRGB[o3] = tmpC1.r * br; gridRGB[o3 + 1] = tmpC1.g * br; gridRGB[o3 + 2] = tmpC1.b * br
    }
  }

  const tileIdxArr = new Uint16Array(TSEG * TSEG * 6)
  for (let r = 0, p = 0; r < TSEG; r++) for (let c = 0; c < TSEG; c++) {
    const a = r * (TSEG + 1) + c, b = a + 1, d = a + TSEG + 1
    tileIdxArr[p++] = a; tileIdxArr[p++] = d; tileIdxArr[p++] = b; tileIdxArr[p++] = b; tileIdxArr[p++] = d; tileIdxArr[p++] = d + 1
  }
  const tileIdxAttr = new T.BufferAttribute(tileIdxArr, 1), tvN = (TSEG + 1) * (TSEG + 1)
  const terrainMat = matStd({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true, envMapIntensity: 0.6 })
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

  // --- 5. Water & Road ribbons (4 zones) ---
  const waterGeo = new T.PlaneGeometry(520, 840); waterGeo.rotateX(-PI * 0.5)
  addMesh(waterGeo, matStd({ color: 0x2e5a6a, roughness: 0.12, metalness: 0.25, transparent: false }), true).position.set(640, WATER, 0)

  const makeRoadTex = (baseHex, mode) => {
    const t = tex(512, 512, ctx => {
      ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 512, 512)
      const band = (cx, w, col) => {
        const g = ctx.createLinearGradient(cx - w, 0, cx + w, 0)
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g; ctx.fillRect(cx - w, 0, w * 2, 512)
      }
      // u = lateral/7 places wheel tracks (l=+-1.75) at x=128 and wrapped x=384
      const trk = mode === 'gravel' ? [62, 'rgba(58,48,36,0.34)'] : mode === 'snow' ? [58, 'rgba(130,152,178,0.42)'] : [52, mode === 'wet' ? 'rgba(18,22,26,0.28)' : 'rgba(40,42,46,0.2)']
      band(128, trk[0], trk[1]); band(384, trk[0], trk[1])
      for (let i = 0, n = mode === 'snow' ? 5000 : 8500; i < n; i++) {
        const x = random() * 512, y = random() * 512, sz = 1 + random() * (mode === 'gravel' ? 3.2 : 2.2)
        if (mode === 'gravel') { const v = 105 + Math.floor(random() * 80); ctx.fillStyle = `rgb(${v},${v - 8},${v - 20})` }
        else if (mode === 'snow') { const v = 212 + Math.floor(random() * 42); ctx.fillStyle = `rgba(${v},${v + 3},${Math.min(255, v + 8)},0.45)` }
        else { const v = (mode === 'wet' ? 44 : 66) + Math.floor((random() - 0.5) * 26); ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})` }
        ctx.fillRect(x, y, sz, sz)
      }
      if (mode === 'snow') { ctx.fillStyle = 'rgba(145,165,188,0.22)'; for (const cx of [112, 144, 368, 400]) ctx.fillRect(cx, 0, 5, 512) }
    })
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t
  }

  const roadBaseHex = [0x45464b, 0x2f3338, 0x9d907e, 0xe6eef7]
  const roadMats = [
    matStd({ map: makeRoadTex('#45464b', 'asphalt'), vertexColors: true, roughness: 0.9 }),
    matStd({ map: makeRoadTex('#2f3338', 'wet'), vertexColors: true, roughness: 0.58, metalness: 0, envMapIntensity: 0.12 }),
    matStd({ map: makeRoadTex('#9d907e', 'gravel'), vertexColors: true, roughness: 1 }),
    matStd({ map: makeRoadTex('#e6eef7', 'snow'), vertexColors: true, roughness: 0.85, envMapIntensity: 0.5 }),
  ]
  const OFFS = [-9.5, -6, -HW - 1.2, -HW, 0, HW, HW + 1.2, 6, 9.5], VERGE_W = [1, 0.78, 0.28, 0, 0, 0, 0.28, 0.78, 1]
  for (let z = 0; z < 4; z++) {
    const i0 = zIdx[z], i1 = z < 3 ? zIdx[z + 1] : count, rows = i1 - i0 + 1, vCount = rows * 9, iCount = (rows - 1) * 48
    const pos = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2), col = new Float32Array(vCount * 3)
    const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount)
    // Scale outer verge vertex color by 1/texBase so (tex * vColor) matches zone grass seamlessly
    const vc = C(ZONE_VERGE[z]), tb = C(roadBaseHex[z]), dim = z === 1 ? 0.82 : 1
    const tr = (vc.r * dim) / Math.max(0.02, tb.r), tg = (vc.g * dim) / Math.max(0.02, tb.g), tb2 = (vc.b * dim) / Math.max(0.02, tb.b)
    for (let r = 0; r < rows; r++) {
      const rawI = i0 + r, si = rawI % count, sVal = rawI === count ? length : S[si], lx = -Math.cos(A[si]), lz = Math.sin(A[si])
      for (let c = 0; c < 9; c++) {
        const l = OFFS[c], vi = r * 9 + c, v3 = vi * 3, v2 = vi * 2, w = VERGE_W[c]
        pos[v3] = X[si] + lx * l; pos[v3 + 1] = roadProfileY(H[si], K[si], l); pos[v3 + 2] = Z[si] + lz * l
        uv[v2] = l / 7; uv[v2 + 1] = sVal / 7
        col[v3] = 1 + (tr - 1) * w; col[v3 + 1] = 1 + (tg - 1) * w; col[v3 + 2] = 1 + (tb2 - 1) * w
      }
    }
    for (let r = 0, p = 0; r < rows - 1; r++) for (let c = 0; c < 8; c++) {
      const a = r * 9 + c, b = a + 9
      idx[p++] = a; idx[p++] = b; idx[p++] = a + 1; idx[p++] = b; idx[p++] = b + 1; idx[p++] = a + 1
    }
    addMesh(mkGeo(pos, idx, null, uv, col), roadMats[z], true)
  }

  // --- 6. Road markings (zones 0 & 1) + Start grid + Winter snow banks ---
  const mPos = [], mIdx = [], mp = [0, 0, 0, 0, 0]
  const addQuad = (s0, s1, l0, l1, dy) => {
    const base = mPos.length / 3
    for (const [sv, lv] of [[s0, l0], [s1, l0], [s0, l1], [s1, l1]]) { samplePose(sv, lv, mp); mPos.push(mp[0], roadY(mp[3], mp[4], lv) + dy, mp[1]) }
    mIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
  }
  for (const side of [-1, 1]) {
    const l0 = side * (HW - 0.25) - 0.075, l1 = l0 + 0.15, base = mPos.length / 3
    for (let i = 0; i <= zIdx[2]; i++) {
      const si = i % count, lx = -Math.cos(A[si]), lz = Math.sin(A[si])
      mPos.push(X[si] + lx * l0, roadY(H[si], K[si], l0) + 0.01, Z[si] + lz * l0, X[si] + lx * l1, roadY(H[si], K[si], l1) + 0.01, Z[si] + lz * l1)
      if (i < zIdx[2]) { const a = base + i * 2, b = a + 2; mIdx.push(a, b, a + 1, b, b + 1, a + 1) }
    }
  }
  for (let s = 2; s + 3 < zoneStarts[2]; s += 9) { addQuad(s, s + 1.5, -0.075, 0.075, 0.01); addQuad(s + 1.5, s + 3, -0.075, 0.075, 0.01) }
  addQuad(-0.3, 0.3, -HW, 0, 0.014); addQuad(-0.3, 0.3, 0, HW, 0.014)
  addMesh(mkGeo(new Float32Array(mPos), mPos.length / 3 > 65535 ? new Uint32Array(mIdx) : new Uint16Array(mIdx)),
    matStd({ color: 0xf4f5f0, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), true)

  const sbDL = [-0.8, -0.5, 0, 0.5, 0.8], sbDY = [-0.22, 0.36, 0.55, 0.36, -0.22], wStart = zIdx[3], wRows = count - wStart + 1
  const sbPos = new Float32Array(wRows * 30), sbIdx = new Uint32Array((wRows - 1) * 48)
  for (let sIdx = 0, p = 0; sIdx < 2; sIdx++) {
    const lC = (sIdx ? 1 : -1) * (HW + 1.4), vBase = sIdx * wRows * 5
    for (let r = 0; r < wRows; r++) {
      const si = (wStart + r) % count, lx = -Math.cos(A[si]), lz = Math.sin(A[si])
      const fade = Math.min(1, r / 10, (wRows - 1 - r) / 10), baseY = roadY(H[si], K[si], lC)
      for (let c = 0; c < 5; c++) {
        const l = lC + sbDL[c], v3 = (vBase + r * 5 + c) * 3
        sbPos[v3] = X[si] + lx * l; sbPos[v3 + 1] = baseY + (sbDY[c] > 0 ? sbDY[c] * fade : sbDY[c]); sbPos[v3 + 2] = Z[si] + lz * l
      }
      if (r < wRows - 1) for (let c = 0; c < 4; c++) {
        const a = vBase + r * 5 + c, b = a + 5
        sbIdx[p++] = a; sbIdx[p++] = b; sbIdx[p++] = a + 1; sbIdx[p++] = b; sbIdx[p++] = b + 1; sbIdx[p++] = a + 1
      }
    }
  }
  addMesh(mkGeo(sbPos, sbIdx), matStd({ color: 0xf4f8fc, roughness: 0.85 }), true)

  // --- 7. Trees (5000), Rocks (600) & Collision grid ---
  const obsX = [], obsZ = [], obsR = [], trunks = [], cones = [], rounds = [], snowCaps = [], rocks = []
  const pick = arr => arr[Math.floor(random() * arr.length)]
  const C_CHERRY = [0xf4b6c8, 0xeba3bd, 0xf7d0dc], C_SPR = [0x7fb04a, 0x93c05a]
  const C_SUM = [0x2f6b34, 0x3f7f3a, 0x4d8a3e], C_AUT = [0xb83c26, 0xd55724, 0xfa9b25, 0xe27523, 0xe99624, 0xb5a039]

  function placeQuery(px, pz, minClear, out) {
    const gc = Math.floor((px - gMinX) / CELL), gr = Math.floor((pz - gMinZ) / CELL)
    if (gr >= 0 && gr < gRows && gc >= 0 && gc < gCols && nearRoadCell[gr * gCols + gc]) {
      locateInto(px, pz, -1, tmpLoc)
      if (tmpLoc.dist < minClear) return false
      out[0] = groundWithLoc(px, pz, tmpLoc, lastT); out[1] = tmpLoc.dist; out[2] = zoneAt(tmpLoc.s)
    } else {
      const si = cIdx[clamp(Math.floor((pz - tMinZ) / CSTEP), 0, cRows - 1) * cCols + clamp(Math.floor((px - tMinX) / CSTEP), 0, cCols - 1)]
      out[0] = natural(px, pz); out[1] = 100; out[2] = si >= 0 ? zone[si] : 0
    }
    return true
  }
  const pq = [0, 0, 0]

  for (let placed = 0, tries = 0; placed < 5000 && tries < 60000; tries++) {
    const si = Math.floor(random() * count)
    if (zone[si] !== 2 && random() < 0.5) continue // double density in autumn forest
    const u = random(), lat = (random() < 0.5 ? 1 : -1) * (10 + 150 * u * u)
    const tx = X[si] - Math.cos(A[si]) * lat, tz = Z[si] + Math.sin(A[si]) * lat
    if (!placeQuery(tx, tz, 10, pq) || pq[0] < WATER + 0.8) continue
    const zi = pq[2], h = 5 + random() * 9, ry = random() * TAU, ts = 0.85 + random() * 0.35, y0 = pq[0] - 0.45, r = random()
    const addLeaf = col => { trunks.push([tx, y0, tz, ts, h * 0.52, ts, ry, 0x50342e]); const cr = h * (0.29 + random() * 0.1); rounds.push([tx, y0 + h * 0.68, tz, cr, h * (0.27 + random() * 0.08), cr, ry, col]) }
    const addPine = (col, snowy) => {
      trunks.push([tx, y0, tz, ts, h * 0.38, ts, ry, 0x50342e]); const cr = h * (0.23 + random() * 0.08)
      cones.push([tx, y0 + h * 0.24, tz, cr, h * 0.78, cr, ry, col])
      if (snowy) snowCaps.push([tx, y0 + h * 0.54, tz, cr * 0.72, h * 0.52, cr * 0.72, ry, 0xf3f7fc])
    }
    if (zi === 0) r < 0.85 ? addLeaf(r < 0.45 ? pick(C_CHERRY) : pick(C_SPR)) : addPine(0x2f5d3a, false)
    else if (zi === 1) r < 0.55 ? addLeaf(pick(C_SUM)) : addPine(0x24503a, false)
    else if (zi === 2) r < 0.7 ? addLeaf(pick(C_AUT)) : addPine(0x2d5438, false)
    else if (r < 0.75) addPine(0x2a4a48, true)
    else trunks.push([tx, y0, tz, ts * 0.85, h * 1.15, ts * 0.85, ry, 0x4a3b33])
    if (pq[1] <= 16) { obsX.push(tx); obsZ.push(tz); obsR.push(0.35) }
    placed++
  }

  for (let placed = 0, tries = 0; placed < 600 && tries < 10000; tries++) {
    const si = Math.floor(random() * count)
    if (zone[si] < 2 && random() < 0.78) continue
    const u = random(), lat = (random() < 0.5 ? 1 : -1) * (7 + 53 * u * u)
    const rx = X[si] - Math.cos(A[si]) * lat, rz = Z[si] + Math.sin(A[si]) * lat
    if (!placeQuery(rx, rz, 6.8, pq) || pq[0] < WATER + 0.3) continue
    const s = 0.6 + random() * 1.6, sx = s * (0.85 + random() * 0.3), sy = s * (0.55 + random() * 0.35), sz = s * (0.85 + random() * 0.3)
    rocks.push([rx, pq[0] + sy * 0.3, rz, sx, sy, sz, random() * TAU, random() < 0.5 ? 0x7d7a75 : 0x8f8a80, random() * TAU, random() * TAU])
    if (pq[1] <= 16) { obsX.push(rx); obsZ.push(rz); obsR.push(Math.max(sx, sz) * 0.85) }
    placed++
  }

  const dummy = new T.Object3D(), tmpCol = new T.Color()
  const buildIM = (geo, mat, list, cast) => {
    if (!list.length) return
    const im = new T.InstancedMesh(geo, mat, list.length)
    for (let i = 0; i < list.length; i++) {
      const e = list[i]
      dummy.position.set(e[0], e[1], e[2]); dummy.rotation.set(e[8] || 0, e[6], e[9] || 0); dummy.scale.set(e[3], e[4], e[5])
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix)
      if (e[7] !== undefined) im.setColorAt(i, tmpCol.setHex(e[7]))
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true
    im.computeBoundingSphere(); im.castShadow = cast; group.add(im)
  }

  const treeMat = matStd({ color: 0xffffff, roughness: 0.9, flatShading: true })
  const trunkGeo = new T.CylinderGeometry(0.14, 0.28, 1, 6); trunkGeo.translate(0, 0.5, 0)
  const coneGeo = new T.ConeGeometry(1, 1, 6); coneGeo.translate(0, 0.5, 0)
  const icoGeo = new T.IcosahedronGeometry(1, 0)
  buildIM(trunkGeo, treeMat, trunks, true); buildIM(coneGeo, treeMat, cones, true)
  buildIM(icoGeo, treeMat, rounds, true); buildIM(coneGeo, treeMat, snowCaps, true)
  buildIM(icoGeo, matStd({ color: 0xffffff, roughness: 0.95, flatShading: true }), rocks, true)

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

  // --- 8. Marker posts, Corner chevrons, Gates ---
  const nearGate = s => { for (let b = 0; b < 4; b++) { let d = Math.abs(s - zoneStarts[b]); if (d > halfLen) d = length - d; if (d < 8) return true } return false }
  const wPosts = [], rRefs = [], sPoles = []
  for (let s = 20; s < length - 10; s += 40) {
    if (nearGate(s)) continue
    const zi = zoneAt(s)
    for (const side of [-1, 1]) {
      const l = side * (HW + 1.6); samplePose(s, l, tmpPose)
      const py = roadProfileY(tmpPose[3], tmpPose[4], l)
      if (zi === 3) sPoles.push([tmpPose[0], py + 0.85, tmpPose[1], 1, 1, 1, tmpPose[2]])
      else { wPosts.push([tmpPose[0], py + 0.45, tmpPose[1], 1, 1, 1, tmpPose[2]]); rRefs.push([tmpPose[0], py + 0.78, tmpPose[1], 1, 1, 1, tmpPose[2]]) }
    }
  }
  buildIM(new T.BoxGeometry(0.12, 1.0, 0.12), matStd({ color: 0xf2f2f2, roughness: 0.7 }), wPosts, true)
  buildIM(new T.BoxGeometry(0.13, 0.14, 0.13), matStd({ color: 0xe62020, emissive: 0x3a0606, roughness: 0.25 }), rRefs, false)
  buildIM(new T.BoxGeometry(0.09, 1.8, 0.09), matStd({ color: 0xff6a1a, roughness: 0.55 }), sPoles, true)

  const makeChevronTex = dir => {
    const t = tex(256, 170, ctx => {
      ctx.fillStyle = '#c82020'; ctx.fillRect(0, 0, 256, 170); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 244, 158)
      ctx.fillStyle = '#ffffff'
      for (const cx of (dir > 0 ? [90, 176] : [80, 166])) {
        ctx.beginPath(); ctx.moveTo(cx + dir * 28, 85); ctx.lineTo(cx - dir * 18, 28); ctx.lineTo(cx - dir * 42, 28)
        ctx.lineTo(cx + dir * 4, 85); ctx.lineTo(cx - dir * 42, 142); ctx.lineTo(cx - dir * 18, 142); ctx.closePath(); ctx.fill()
      }
    })
    t.anisotropy = 4; return t
  }
  const chevL = [], chevR = [], chevPosts = [], K_MIN = 1 / 55
  for (let s = 7; s < length - 7; s += 14) {
    if (nearGate(s)) continue
    const k = K[Math.floor(s / step) % count]; if (Math.abs(k) <= K_MIN) continue
    const isLeft = k > 0, l = (isLeft ? -1 : 1) * (HW + 2.4); samplePose(s, l, tmpPose)
    const py = roadProfileY(tmpPose[3], tmpPose[4], l)
    ;(isLeft ? chevL : chevR).push([tmpPose[0], py + 1.45, tmpPose[1], 1, 1, 1, tmpPose[2]])
    chevPosts.push([tmpPose[0], py, tmpPose[1], 1, 1, 1, tmpPose[2]])
  }
  const cPostGeo = new T.BoxGeometry(0.08, 1.8, 0.08); cPostGeo.translate(0, 0.8, -0.07)
  const cBackGeo = new T.BoxGeometry(1.22, 0.82, 0.04); cBackGeo.translate(0, 1.45, -0.03)
  buildIM(mergeGeos([cPostGeo, cBackGeo]), matStd({ color: 0x3b3e44, roughness: 0.7 }), chevPosts, true)
  buildIM(new T.PlaneGeometry(1.2, 0.8), matStd({ map: makeChevronTex(-1), roughness: 0.45 }), chevL, false)
  buildIM(new T.PlaneGeometry(1.2, 0.8), matStd({ map: makeChevronTex(1), roughness: 0.45 }), chevR, false)

  const gateSpecs = [
    ['#8f1d21', 'iKun拉力 · 山麓赛段', 'START · FINISH'],
    ['#2c6f9c', ZONES[1].title, '赛段 2 / 4'],
    ['#b55d1c', ZONES[2].title, '赛段 3 / 4'],
    ['#486c90', ZONES[3].title, '赛段 4 / 4'],
  ]
  const bannerTex = tex(1024, 768, ctx => {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (let g = 0; g < 4; g++) {
      const y0 = g * 192, [bg, title, sub] = gateSpecs[g]
      ctx.fillStyle = bg; ctx.fillRect(0, y0, 1024, 192)
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(0, y0 + 8, 1024, 5); ctx.fillRect(0, y0 + 179, 1024, 5)
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 80px "Microsoft YaHei", "PingFang SC", sans-serif'; ctx.fillText(title, 512, y0 + 76, 940)
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", sans-serif'; ctx.fillText(sub, 512, y0 + 148, 940)
    }
  })
  bannerTex.anisotropy = 4
  const frameGeos = [], bannerGeos = [], mat4 = new T.Matrix4()
  for (let g = 0; g < 4; g++) {
    samplePose(zoneStarts[g], 0, tmpPose)
    const main = g === 0, postH = main ? 6.0 : 5.4, postW = main ? 0.34 : 0.24
    const span = (HW + 1.5) * 2, bw = main ? 9.6 : 9.5, bh = main ? 1.4 : 1.25, by = main ? 4.9 : 4.5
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
  addMesh(mergeGeos(bannerGeos), matStd({ map: bannerTex, roughness: 0.65 }), false, true)

  // --- 9. Minimap SVG ---
  function minimap(svg) {
    const NS = 'http://www.w3.org/2000/svg'
    const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e }
    svg.setAttribute('viewBox', `${(minX - 60).toFixed(0)} ${(minZ - 60).toFixed(0)} ${(maxX - minX + 120).toFixed(0)} ${(maxZ - minZ + 120).toFixed(0)}`)
    svg.replaceChildren()
    for (let z = 0; z < 4; z++) {
      const i0 = zIdx[z], i1 = z < 3 ? zIdx[z + 1] : count, ptsStr = []
      for (let i = i0; i < i1; i += 4) ptsStr.push(`${X[i].toFixed(1)},${Z[i].toFixed(1)}`)
      const ei = i1 % count; ptsStr.push(`${X[ei].toFixed(1)},${Z[ei].toFixed(1)}`)
      svg.appendChild(el('polyline', { points: ptsStr.join(' '), fill: 'none', stroke: ZONE_MINI[z], 'stroke-width': 26, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.9 }))
    }
    const lx0 = -Math.cos(A[0]) * 34, lz0 = Math.sin(A[0]) * 34
    svg.appendChild(el('line', { x1: (X[0] - lx0).toFixed(1), y1: (Z[0] - lz0).toFixed(1), x2: (X[0] + lx0).toFixed(1), y2: (Z[0] + lz0).toFixed(1), stroke: '#ffffff', 'stroke-width': 14, 'stroke-linecap': 'round' }))
    const marker = el('path', { id: 'location', d: 'M 0 -42 L 26 28 L 0 14 L -26 28 Z', fill: '#ff3b30', stroke: '#ffffff', 'stroke-width': 6, 'stroke-linejoin': 'round' })
    svg.appendChild(marker)
    const R2D = 180 / PI
    return state => marker.setAttribute('transform', `translate(${(state.x || 0).toFixed(1)} ${(state.z || 0).toFixed(1)}) rotate(${(-(state.a || 0) * R2D).toFixed(1)})`)
  }

  console.info('rally stage', length.toFixed(0) + ' m', (performance.now() - t0).toFixed(0) + ' ms')
  return {
    group, length, samples: { X, Z, H, S, A, K, zone, count }, zoneStarts,
    locate: (x, z, hint = -1) => locateInto(x, z, hint, pubLoc),
    height, surfaceAt, zoneAt, pose, gates, collide, minimap, atmosphere,
  }
}
