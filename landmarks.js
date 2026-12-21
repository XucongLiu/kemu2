import * as T from 'three'

const PI = Math.PI
const TAU = PI * 2
const { sin, cos, abs, min, max, floor, ceil, sqrt, hypot, atan2, pow } = Math

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const lerp = (a, b, t) => a + (b - a) * t
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

function hash2(ix, iz) {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) | 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

function vnoise(x, z) {
  const ix = floor(x), iz = floor(z)
  const fx = x - ix, fz = z - iz
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz), b = hash2(ix + 1, iz)
  const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1)
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

// Reusable scratch color and transform helpers
const _col = new T.Color()
const _col2 = new T.Color()
const _m4 = new T.Matrix4()
const _q = new T.Quaternion()
const _vA = new T.Vector3()
const _vB = new T.Vector3()
const _vC = new T.Vector3()
const _vUp = new T.Vector3(0, 1, 0)
const _eul = new T.Euler()
const _dummy = new T.Object3D()

function toRGB(hex, shade = 1) {
  _col.setHex(hex)
  return [_col.r * shade, _col.g * shade, _col.b * shade]
}

function lerpRGB(hexA, hexB, t, shade = 1) {
  _col.setHex(hexA).lerp(_col2.setHex(hexB), clamp(t, 0, 1))
  return [_col.r * shade, _col.g * shade, _col.b * shade]
}

// ---------------------------------------------------------------------------
// Spatial-chunked flat-shaded vertex-colored geometry accumulator
// Keeps draw calls low while enabling per-tile frustum culling & clean disposal.
// ---------------------------------------------------------------------------
class SpatialBatch {
  constructor(cellSize = 320, withUV = false) {
    this.cellSize = cellSize
    this.withUV = withUV
    this.cells = new Map()
  }

  _bucket(cx, cz) {
    const gx = floor(cx / this.cellSize)
    const gz = floor(cz / this.cellSize)
    const key = gx * 65536 + gz
    let b = this.cells.get(key)
    if (!b) {
      b = { pos: [], nor: [], col: [], uv: this.withUV ? [] : null }
      this.cells.set(key, b)
    }
    return b
  }

  tri(b, x0, y0, z0, x1, y1, z1, x2, y2, z2, r, g, bl, u0 = 0, v0 = 0, u1 = 0, v1 = 0, u2 = 0, v2 = 0) {
    const ax = x1 - x0, ay = y1 - y0, az = z1 - z0
    const bx = x2 - x0, by = y2 - y0, bz = z2 - z0
    let nx = ay * bz - az * by
    let ny = az * bx - ax * bz
    let nz = ax * by - ay * bx
    const inv = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1)
    nx *= inv; ny *= inv; nz *= inv
    const pos = b.pos, nor = b.nor, col = b.col
    pos.push(x0, y0, z0, x1, y1, z1, x2, y2, z2)
    nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz)
    col.push(r, g, bl, r, g, bl, r, g, bl)
    if (b.uv) b.uv.push(u0, v0, u1, v1, u2, v2)
  }

  quad(b, p0, p1, p2, p3, rgb, uvs) {
    const r = rgb[0], g = rgb[1], bl = rgb[2]
    if (uvs) {
      this.tri(b, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], r, g, bl, uvs[0], uvs[1], uvs[2], uvs[3], uvs[4], uvs[5])
      this.tri(b, p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], r, g, bl, uvs[0], uvs[1], uvs[4], uvs[5], uvs[6], uvs[7])
    } else {
      this.tri(b, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], r, g, bl)
      this.tri(b, p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], r, g, bl)
    }
  }

  flush(group, material, castShadow = false, receiveShadow = false) {
    const meshes = []
    for (const b of this.cells.values()) {
      if (!b.pos.length) continue
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(b.nor, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(b.col, 3))
      if (b.uv) g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
      g.computeBoundingSphere()
      const m = new T.Mesh(g, material)
      m.castShadow = castShadow
      m.receiveShadow = receiveShadow
      group.add(m)
      meshes.push(m)
    }
    this.cells.clear()
    return meshes
  }
}

// Single-bucket prototype builder for InstancedMesh (returns non-indexed BufferGeometry)
class ProtoBuilder {
  constructor() {
    this.b = { pos: [], nor: [], col: [], uv: null }
  }
  _bucket() { return this.b }
  tri(b, x0, y0, z0, x1, y1, z1, x2, y2, z2, r, g, bl) {
    SpatialBatch.prototype.tri.call(this, b, x0, y0, z0, x1, y1, z1, x2, y2, z2, r, g, bl)
  }
  quad(b, p0, p1, p2, p3, rgb) {
    SpatialBatch.prototype.quad.call(this, b, p0, p1, p2, p3, rgb)
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.b.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.b.nor, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.b.col, 3))
    g.computeBoundingSphere()
    return g
  }
}

// ---------------------------------------------------------------------------
// 3D Faceted Primitive Builders (write directly into SpatialBatch or ProtoBuilder)
// All outward-facing CCW winding verified analytically.
// ---------------------------------------------------------------------------
function makeXform(x, y, z, yaw = 0, pitch = 0, roll = 0) {
  _eul.set(pitch, yaw, roll, 'YXZ')
  _q.setFromEuler(_eul)
  _m4.compose(_vA.set(x, y, z), _q, _vB.set(1, 1, 1))
  return _m4.elements
}

function xfPt(e, lx, ly, lz) {
  return [
    e[0] * lx + e[4] * ly + e[8] * lz + e[12],
    e[1] * lx + e[5] * ly + e[9] * lz + e[13],
    e[2] * lx + e[6] * ly + e[10] * lz + e[14],
  ]
}

// Oriented 3D box centered at (cx, cy, cz) with half-extents (w/2, h/2, d/2)
function addBox(batch, cx, cy, cz, w, h, d, hex, yaw = 0, pitch = 0, roll = 0, shade = 1, skipBot = false) {
  const b = batch._bucket(cx, cz)
  const e = makeXform(cx, cy, cz, yaw, pitch, roll)
  const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5
  const v = [
    xfPt(e, -hw, -hh, -hd), xfPt(e, hw, -hh, -hd), xfPt(e, hw, hh, -hd), xfPt(e, -hw, hh, -hd),
    xfPt(e, -hw, -hh, hd),  xfPt(e, hw, -hh, hd),  xfPt(e, hw, hh, hd),  xfPt(e, -hw, hh, hd),
  ]
  const cTop = toRGB(hex, shade * 1.07)
  const cSid1 = toRGB(hex, shade * 0.98)
  const cSid2 = toRGB(hex, shade * 0.88)
  const cBot = toRGB(hex, shade * 0.72)
  batch.quad(b, v[4], v[5], v[6], v[7], cSid1) // +Z
  batch.quad(b, v[1], v[0], v[3], v[2], cSid2) // -Z
  batch.quad(b, v[5], v[1], v[2], v[6], cSid1) // +X
  batch.quad(b, v[0], v[4], v[7], v[3], cSid2) // -X
  batch.quad(b, v[3], v[7], v[6], v[2], cTop)  // +Y
  if (!skipBot) batch.quad(b, v[0], v[1], v[5], v[4], cBot) // -Y
}

// Oriented box specified in local space of an anchor (ax, ay, az, yaw)
function addLocalBox(batch, ax, ay, az, yaw, lx, ly, lz, w, h, d, hex, lPitch = 0, lRoll = 0, shade = 1, skipBot = false) {
  const c = cos(yaw), s = sin(yaw)
  const wx = ax + lx * c + lz * s
  const wz = az - lx * s + lz * c
  addBox(batch, wx, ay + ly, wz, w, h, d, hex, yaw, lPitch, lRoll, shade, skipBot)
}

// Single textured quad (optionally double-sided via back=true) in local space of anchor
function addLocalPanel(batch, ax, ay, az, yaw, lx, ly, lz, w, h, u0, v0, u1, v1, hex = 0xffffff, localYaw = 0, back = false) {
  const c = cos(yaw), s = sin(yaw)
  const wx = ax + lx * c + lz * s
  const wz = az - lx * s + lz * c
  const b = batch._bucket(wx, wz)
  const e = makeXform(wx, ay + ly, wz, yaw + localYaw, 0, 0)
  const hw = w * 0.5, hh = h * 0.5
  const p0 = xfPt(e, -hw, -hh, 0), p1 = xfPt(e, hw, -hh, 0)
  const p2 = xfPt(e, hw, hh, 0),   p3 = xfPt(e, -hw, hh, 0)
  const rgb = toRGB(hex, 1)
  batch.quad(b, p0, p1, p2, p3, rgb, [u0, v0, u1, v0, u1, v1, u0, v1])
  if (back) batch.quad(b, p1, p0, p3, p2, rgb, [u0, v0, u1, v0, u1, v1, u0, v1])
}

// Tapered elliptical prism / cone / cylinder with base at (cx, y0, cz), height h
function addPrism(batch, cx, y0, cz, rxBot, rzBot, rxTop, rzTop, h, sides, hex, yaw = 0, shade = 1, capTop = true, capBot = false, wobble = 0, seed = 1) {
  const b = batch._bucket(cx, cz)
  const cY = cos(yaw), sY = sin(yaw)
  const bot = [], top = []
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * TAU
    const jB = wobble ? 1 + (hash2(i * 17 + seed, seed * 3) - 0.5) * wobble : 1
    const jT = wobble ? 1 + (hash2(i * 29 + seed + 7, seed * 5) - 0.5) * wobble : 1
    const ca = cos(a), sa = -sin(a) // CCW viewed from +Y
    const lbx = ca * rxBot * jB, lbz = sa * rzBot * jB
    const ltx = ca * rxTop * jT, ltz = sa * rzTop * jT
    bot.push([cx + lbx * cY + lbz * sY, y0, cz - lbx * sY + lbz * cY])
    top.push([cx + ltx * cY + ltz * sY, y0 + h, cz - ltx * sY + ltz * cY])
  }
  const cTop = toRGB(hex, shade * 1.07)
  const cBot = toRGB(hex, shade * 0.72)
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    const sunMod = 0.88 + 0.18 * (0.5 + 0.5 * cos((i / sides) * TAU - 0.6))
    const cS = toRGB(hex, shade * sunMod)
    if (rxTop > 1e-4 || rzTop > 1e-4) {
      batch.quad(b, bot[i], bot[j], top[j], top[i], cS)
    } else {
      batch.tri(b, bot[i][0], bot[i][1], bot[i][2], bot[j][0], bot[j][1], bot[j][2], cx, y0 + h, cz, cS[0], cS[1], cS[2])
    }
  }
  if (capTop && (rxTop > 1e-4 || rzTop > 1e-4)) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      batch.tri(b, cx, y0 + h, cz, top[i][0], top[i][1], top[i][2], top[j][0], top[j][1], top[j][2], cTop[0], cTop[1], cTop[2])
    }
  }
  if (capBot && (rxBot > 1e-4 || rzBot > 1e-4)) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      batch.tri(b, cx, y0, cz, bot[j][0], bot[j][1], bot[j][2], bot[i][0], bot[i][1], bot[i][2], cBot[0], cBot[1], cBot[2])
    }
  }
}

// Segment tube connecting p0=[x,y,z] -> p1=[x,y,z] with radius r0 -> r1 (for cables, branches, pilings, masts)
function addTube(batch, p0, p1, r0, r1, sides, hex, shade = 1) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2]
  const len = sqrt(dx * dx + dy * dy + dz * dz)
  if (len < 1e-4) return
  const b = batch._bucket((p0[0] + p1[0]) * 0.5, (p0[2] + p1[2]) * 0.5)
  const ux = dx / len, uy = dy / len, uz = dz / len
  // Build orthonormal frame (tx,ty,tz), (bx,by,bz) perpendicular to u
  let rx = abs(uy) < 0.9 ? 0 : 1, ry = abs(uy) < 0.9 ? 1 : 0, rz = 0
  let tx = uy * rz - uz * ry, ty = uz * rx - ux * rz, tz = ux * ry - uy * rx
  const tl = sqrt(tx * tx + ty * ty + tz * tz) || 1
  tx /= tl; ty /= tl; tz /= tl
  const bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx
  const ring0 = [], ring1 = []
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * TAU, ca = cos(a), sa = sin(a)
    const ox = tx * ca + bx * sa, oy = ty * ca + by * sa, oz = tz * ca + bz * sa
    ring0.push([p0[0] + ox * r0, p0[1] + oy * r0, p0[2] + oz * r0])
    ring1.push([p1[0] + ox * r1, p1[1] + oy * r1, p1[2] + oz * r1])
  }
  const rgb = toRGB(hex, shade)
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    const m = 0.88 + 0.16 * (0.5 + 0.5 * cos((i / sides) * TAU))
    batch.quad(b, ring0[i], ring0[j], ring1[j], ring1[i], [rgb[0] * m, rgb[1] * m, rgb[2] * m])
  }
}

// Sculpted faceted icosahedron blob (for boulders, stylized foliage crowns, bushes)
const ICO_PHI = (1 + sqrt(5)) * 0.5
const ICO_V = [
  [-1, ICO_PHI, 0], [1, ICO_PHI, 0], [-1, -ICO_PHI, 0], [1, -ICO_PHI, 0],
  [0, -1, ICO_PHI], [0, 1, ICO_PHI], [0, -1, -ICO_PHI], [0, 1, -ICO_PHI],
  [ICO_PHI, 0, -1], [ICO_PHI, 0, 1], [-ICO_PHI, 0, -1], [-ICO_PHI, 0, 1],
].map(v => { const l = hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l] })
const ICO_F = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
]

function addBlob(batch, cx, cy, cz, rx, ry, rz, hex, yaw = 0, jitter = 0.16, seed = 1, shade = 1) {
  const b = batch._bucket(cx, cz)
  const cY = cos(yaw), sY = sin(yaw)
  const pts = ICO_V.map((v, idx) => {
    const k = 1 + (hash2(idx * 13 + seed, seed * 7 + idx) - 0.5) * 2 * jitter
    const lx = v[0] * rx * k, ly = v[1] * ry * k, lz = v[2] * rz * k
    return [cx + lx * cY + lz * sY, cy + ly, cz - lx * sY + lz * cY]
  })
  for (let i = 0; i < ICO_F.length; i++) {
    const [a, c, d] = ICO_F[i]
    const p0 = pts[a], p1 = pts[c], p2 = pts[d]
    const avgY = ((p0[1] + p1[1] + p2[1]) / 3 - cy) / (ry || 1)
    const mod = shade * (0.92 + 0.14 * avgY + (hash2(i + seed, seed * 11) - 0.5) * 0.08)
    const rgb = toRGB(hex, mod)
    batch.tri(b, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], rgb[0], rgb[1], rgb[2])
  }
}

// Multi-tier stratified faceted landform (mesas, buttes, rocky headlands, alpine peaks)
// layers: array of { y, rx, rz, color, ox?, oz?, noise? }
function addStratified(batch, cx, baseY, cz, layers, sides, yaw, seed, capColor = null) {
  const b = batch._bucket(cx, cz)
  const cY = cos(yaw), sY = sin(yaw)
  // Consistent directional lobe shape around the landform for authentic geological ribs
  const lobe = new Float32Array(sides)
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * TAU
    lobe[i] = 1 + 0.18 * sin(a * 2 + seed) + 0.13 * cos(a * 3 - seed * 1.7) + 0.08 * sin(a * 5 + seed * 0.7)
  }
  const rings = layers.map((L, li) => {
    const pts = []
    const ox = L.ox || 0, oz = L.oz || 0, nAmp = L.noise ?? 0.12
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU
      const k = lobe[i] * (1 + (hash2(i * 19 + li * 7 + seed, seed * 3 + li) - 0.5) * nAmp)
      const lx = ox + cos(a) * L.rx * k
      const lz = oz - sin(a) * L.rz * k
      pts.push([cx + lx * cY + lz * sY, baseY + L.y, cz - lx * sY + lz * cY])
    }
    return pts
  })
  for (let li = 0; li < layers.length - 1; li++) {
    const r0 = rings[li], r1 = rings[li + 1], colHex = layers[li + 1].color
    const altHex = layers[li + 1].shadowColor ?? colHex
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const sunDot = 0.5 + 0.5 * cos((i / sides) * TAU + yaw - 0.4)
      const jitter = 0.94 + hash2(i * 11 + li * 31, seed) * 0.12
      const rgb = altHex !== colHex ? lerpRGB(altHex, colHex, sunDot, jitter) : toRGB(colHex, (0.86 + 0.2 * sunDot) * jitter)
      if (layers[li + 1].rx < 0.05 && layers[li + 1].rz < 0.05) {
        const apex = r1[0]
        batch.tri(b, r0[i][0], r0[i][1], r0[i][2], r0[j][0], r0[j][1], r0[j][2], apex[0], apex[1], apex[2], rgb[0], rgb[1], rgb[2])
      } else {
        batch.quad(b, r0[i], r0[j], r1[j], r1[i], rgb)
      }
    }
  }
  const topL = layers[layers.length - 1]
  if (capColor != null && (topL.rx >= 0.05 || topL.rz >= 0.05)) {
    const topR = rings[rings.length - 1]
    const tx = cx + (topL.ox || 0) * cY + (topL.oz || 0) * sY
    const tz = cz - (topL.ox || 0) * sY + (topL.oz || 0) * cY
    const ty = baseY + topL.y + (topL.capLift || 0)
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const rgb = toRGB(capColor, 1.0 + (hash2(i * 7 + seed, 91) - 0.5) * 0.08)
      batch.tri(b, tx, ty, tz, topR[i][0], topR[i][1], topR[i][2], topR[j][0], topR[j][1], topR[j][2], rgb[0], rgb[1], rgb[2])
    }
  }
}

// Swept traditional East Asian curved hip roof (pagoda tiers & temple roofs)
function addCurvedRoof(batch, cx, y0, cz, wBot, dBot, wTop, dTop, h, yaw, roofHex, trimHex, overhangFlare = 0.22) {
  const b = batch._bucket(cx, cz)
  const cY = cos(yaw), sY = sin(yaw)
  const pt = (lx, ly, lz) => [cx + lx * cY + lz * sY, y0 + ly, cz - lx * sY + lz * cY]
  const steps = 3
  const rings = []
  for (let s = 0; s <= steps; s++) {
    const t = s / steps
    // Concave sweep: eaves flare wide and curl gently upward at tips
    const u = 1 - pow(1 - t, 1.65)
    const hw = lerp(wBot * 0.5, wTop * 0.5, u)
    const hd = lerp(dBot * 0.5, dTop * 0.5, u)
    const y = h * pow(t, 1.25)
    const cornerLift = s === 0 ? overhangFlare * h : s === 1 ? overhangFlare * 0.25 * h : 0
    rings.push([
      pt(-hw, y + cornerLift, -hd),
      pt(0, y, -hd * 0.96),
      pt(hw, y + cornerLift, -hd),
      pt(hw * 0.96, y, 0),
      pt(hw, y + cornerLift, hd),
      pt(0, y, hd * 0.96),
      pt(-hw, y + cornerLift, hd),
      pt(-hw * 0.96, y, 0),
    ])
  }
  for (let s = 0; s < steps; s++) {
    const r0 = rings[s], r1 = rings[s + 1]
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      const sun = 0.84 + 0.22 * (i < 4 ? 1 : 0.45) + s * 0.04
      const rgb = toRGB(roofHex, sun)
      // Outward facing: ring goes clockwise around -Z->+X->+Z->-X? Let's check:
      // (-x,-z) -> (0,-z) -> (+x,-z) -> (+x,0) -> (+x,+z) -> (0,+z) -> (-x,+z) -> (-x,0)
      // That's clockwise when viewed from +Y, so r0[j]->r0[i] is CCW -> outward!
      batch.quad(b, r0[j], r0[i], r1[i], r1[j], rgb)
    }
  }
  // Soffit underside + eaves trim
  const eave = rings[0]
  const trimRGB = toRGB(trimHex, 0.82)
  const icx = cx, icy = y0 + 0.08, icz = cz
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    batch.tri(b, icx, icy, icz, eave[i][0], eave[i][1], eave[i][2], eave[j][0], eave[j][1], eave[j][2], trimRGB[0], trimRGB[1], trimRGB[2])
  }
  // Top ridge cap
  if (wTop > 0.05 || dTop > 0.05) {
    const topR = rings[steps]
    const capRGB = toRGB(roofHex, 1.06)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      batch.tri(b, cx, y0 + h + 0.12, cz, topR[j][0], topR[j][1], topR[j][2], topR[i][0], topR[i][1], topR[i][2], capRGB[0], capRGB[1], capRGB[2])
    }
  }
}

// Pitched gabled roof (alpine chalets, stilt houses, lighthouse cottages) with optional snow blanket
function addGableRoof(batch, cx, y0, cz, spanX, lenZ, rise, yaw, roofHex, gableHex, snowHex = null) {
  const b = batch._bucket(cx, cz)
  const cY = cos(yaw), sY = sin(yaw)
  const pt = (lx, ly, lz) => [cx + lx * cY + lz * sY, y0 + ly, cz - lx * sY + lz * cY]
  const hx = spanX * 0.5, hz = lenZ * 0.5, th = 0.24
  // Gable triangles at +Z and -Z
  const gRGB = toRGB(gableHex, 0.94)
  const fl = pt(-hx * 0.9, 0, hz * 0.92), fr = pt(hx * 0.9, 0, hz * 0.92), ft = pt(0, rise, hz * 0.92)
  const bl = pt(-hx * 0.9, 0, -hz * 0.92), br = pt(hx * 0.9, 0, -hz * 0.92), bt = pt(0, rise, -hz * 0.92)
  batch.tri(b, fl[0], fl[1], fl[2], fr[0], fr[1], fr[2], ft[0], ft[1], ft[2], gRGB[0], gRGB[1], gRGB[2])
  batch.tri(b, br[0], br[1], br[2], bl[0], bl[1], bl[2], bt[0], bt[1], bt[2], gRGB[0] * 0.86, gRGB[1] * 0.86, gRGB[2] * 0.86)
  // Two sloped roof slabs
  const rA = toRGB(roofHex, 1.05), rB = toRGB(roofHex, 0.86)
  const eLF = pt(-hx, 0, hz), eLB = pt(-hx, 0, -hz), rF = pt(0, rise, hz), rB0 = pt(0, rise, -hz)
  const eRF = pt(hx, 0, hz), eRB = pt(hx, 0, -hz)
  const eLFd = pt(-hx, -th, hz), eLBd = pt(-hx, -th, -hz), eRFd = pt(hx, -th, hz), eRBd = pt(hx, -th, -hz)
  const rFd = pt(0, rise - th, hz), rBd = pt(0, rise - th, -hz)
  // Top planes
  batch.quad(b, eLF, rF, rB0, eLB, rA)
  batch.quad(b, rF, eRF, eRB, rB0, rB)
  // Underside fascia
  const dark = toRGB(roofHex, 0.65)
  batch.quad(b, eLFd, eLF, eLB, eLBd, dark)
  batch.quad(b, eRF, eRFd, eRBd, eRB, dark)
  batch.quad(b, eLFd, eLF, rF, rFd, dark)
  batch.quad(b, rFd, rF, eRF, eRFd, dark)
  batch.quad(b, eLB, eLBd, rBd, rB0, dark)
  batch.quad(b, rB0, rBd, eRBd, eRB, dark)
  // Optional thick snow blanket on roof
  if (snowHex != null) {
    const sTop = toRGB(snowHex, 1.02), sSide = toRGB(snowHex, 0.88)
    const sh = 0.42
    const sLF = pt(-hx - 0.14, sh * 0.65, hz + 0.12), sLB = pt(-hx - 0.14, sh * 0.65, -hz - 0.12)
    const sRF = pt(hx + 0.14, sh * 0.65, hz + 0.12),  sRB = pt(hx + 0.14, sh * 0.65, -hz - 0.12)
    const srF = pt(0, rise + sh, hz + 0.12), srB = pt(0, rise + sh, -hz - 0.12)
    batch.quad(b, sLF, srF, srB, sLB, sTop)
    batch.quad(b, srF, sRF, sRB, srB, sSide)
    batch.quad(b, eLF, sLF, sLB, eLB, sSide)
    batch.quad(b, sRF, eRF, eRB, sRB, sSide)
    batch.quad(b, eLF, eLF, sLF, srF, sSide)
    batch.quad(b, eLF, srF, sLF, eLF, sSide) // edge caps
    batch.quad(b, eLF, rF, srF, sLF, sSide)
    batch.quad(b, rF, eRF, sRF, srF, sSide)
    batch.quad(b, rB0, eLB, sLB, srB, sSide)
    batch.quad(b, eRB, rB0, srB, sRB, sSide)
  }
}

// ---------------------------------------------------------------------------
// InstancedMesh helper (supports multi-part vertex-colored prototypes)
// ---------------------------------------------------------------------------
function addInstanced(group, geo, mat, items, castShadow = true, receiveShadow = false) {
  if (!items.length) {
    geo.dispose()
    mat.dispose()
    return null
  }
  const im = new T.InstancedMesh(geo, mat, items.length)
  let hasTint = false
  for (let i = 0; i < items.length; i++) {
    const it = items[i]
    _dummy.position.set(it.x, it.y, it.z)
    _dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0, 'YXZ')
    _dummy.scale.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1)
    _dummy.updateMatrix()
    im.setMatrixAt(i, _dummy.matrix)
    if (it.tint != null) {
      im.setColorAt(i, _col.setHex(it.tint))
      hasTint = true
    }
  }
  im.instanceMatrix.needsUpdate = true
  if (hasTint && im.instanceColor) im.instanceColor.needsUpdate = true
  im.computeBoundingSphere()
  im.castShadow = castShadow
  im.receiveShadow = receiveShadow
  group.add(im)
  return im
}

// ---------------------------------------------------------------------------
// Stage Spatial Analyzer & Switchback-Safe Clearance Manager
// ---------------------------------------------------------------------------
function createStageEnv({ group, random, tex, length, pose, height, locate }) {
  const rnd = typeof random === 'function' ? random : (() => { let s = 1337; return () => (s = (s * 16807) % 2147483647) / 2147483647 })()
  const rand = (a, b) => a + rnd() * (b - a)
  const pick = arr => arr[floor(rnd() * arr.length)]
  const groundY = (x, z) => height(z, x)
  const roadDist = (x, z) => abs(locate(x, z).lateral)

  // Sample road profile along full stage length
  const sampleStep = clamp(length / 260, 8, 22)
  const nRoad = max(32, floor(length / sampleStep))
  const samples = []
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9
  let minRoadY = 1e9, maxRoadY = -1e9, sumRoadY = 0
  let sumLeftDiff = 0, sumRightDiff = 0, flankSamples = 0
  const flankHeights = []

  for (let i = 0; i < nRoad; i++) {
    const s = (i / nRoad) * length
    const p = pose(s, 0)
    const x = p[0], z = p[1], yaw = p[2]
    const y = groundY(x, z)
    samples.push({ s, x, z, yaw, y })
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (z < minZ) minZ = z
    if (z > maxZ) maxZ = z
    if (y < minRoadY) minRoadY = y
    if (y > maxRoadY) maxRoadY = y
    sumRoadY += y
    if (i % 3 === 0) {
      const pL = pose(s, 55), pR = pose(s, -55)
      const yL = groundY(pL[0], pL[1]), yR = groundY(pR[0], pR[1])
      sumLeftDiff += yL - y
      sumRightDiff += yR - y
      flankSamples++
      flankHeights.push(yL, yR)
    }
  }
  flankHeights.sort((a, b) => a - b)
  const p15Y = flankHeights.length ? flankHeights[floor(flankHeights.length * 0.15)] : minRoadY
  const p85Y = flankHeights.length ? flankHeights[floor(flankHeights.length * 0.85)] : maxRoadY
  const avgRoadY = sumRoadY / nRoad
  const downhillSide = (sumLeftDiff / max(1, flankSamples)) < (sumRightDiff / max(1, flankSamples)) ? 1 : -1

  const startPose = pose(0, 0)
  const spawnPose = pose(min(6, length * 0.05), 0)
  const endPose = pose(max(0, length - 2), 0)
  const isLoop = hypot(startPose[0] - endPose[0], startPose[1] - endPose[1]) < 45

  // Spatial overlap hash for placed landmarks
  const OCELL = 32
  const occ = new Map()
  const occKey = (gx, gz) => gx * 65536 + gz

  function overlaps(x, z, r, pad = 0.5) {
    const reach = r + pad + 42
    const c0 = floor((x - reach) / OCELL), c1 = floor((x + reach) / OCELL)
    const r0 = floor((z - reach) / OCELL), r1 = floor((z + reach) / OCELL)
    for (let gz = r0; gz <= r1; gz++) {
      for (let gx = c0; gx <= c1; gx++) {
        const list = occ.get(occKey(gx, gz))
        if (!list) continue
        for (let k = 0; k < list.length; k++) {
          const o = list[k]
          const rr = r + o.r + pad
          const dx = x - o.x, dz = z - o.z
          if (dx * dx + dz * dz < rr * rr) return true
        }
      }
    }
    return false
  }

  function register(x, z, r) {
    const key = occKey(floor(x / OCELL), floor(z / OCELL))
    let list = occ.get(key)
    if (!list) { list = []; occ.set(key, list) }
    list.push({ x, z, r })
  }

  // Strict road + switchback + start/finish camera clearance check
  // Default minEdge = 15.0 m from centerline (11.5 m clear of 3.5 m lane, 9+ m clear of 6 m verge)
  function checkSpot(x, z, radius, opts = {}) {
    const minEdge = opts.minEdge ?? 15.0
    const maxSlope = opts.maxSlope ?? 999
    const checkOcc = opts.checkOcc !== false
    const pad = opts.pad ?? 1.0

    const loc0 = locate(x, z)
    const d0 = abs(loc0.lateral)
    const nearS = loc0.s ?? 0
    if (d0 < minEdge + radius) return null

    // Keep start/finish grid and opening/closing camera corridors crisp and unobstructed
    const dStart = hypot(x - startPose[0], z - startPose[1])
    const dSpawn = hypot(x - spawnPose[0], z - spawnPose[1])
    const dEnd = hypot(x - endPose[0], z - endPose[1])
    const minEndDist = min(dStart, dSpawn, dEnd)
    if (minEndDist < 28 + radius) return null
    if (d0 < 38 && (minEndDist < 48 + radius || nearS < 40 || nearS > length - 40)) return null

    if (checkOcc && overlaps(x, z, radius, pad)) return null

    // Sample perimeter & interior rings to guarantee clearance around tight switchbacks
    const yc = groundY(x, z)
    let minY = yc, maxY = yc
    if (radius > 1.2) {
      const rings = radius > 14 ? [radius, radius * 0.55] : [radius]
      const nPts = radius > 6 ? 8 : 6
      for (let ri = 0; ri < rings.length; ri++) {
        const rad = rings[ri]
        for (let k = 0; k < nPts; k++) {
          const a = (k / nPts) * TAU + ri * 0.39
          const px = x + cos(a) * rad, pz = z + sin(a) * rad
          if (roadDist(px, pz) < minEdge) return null
          if (ri === 0) {
            const py = groundY(px, pz)
            if (py < minY) minY = py
            if (py > maxY) maxY = py
          }
        }
      }
    }
    const slope = maxY - minY
    if (slope > maxSlope) return null
    if (opts.minY != null && minY < opts.minY) return null
    if (opts.maxY != null && maxY > opts.maxY) return null
    return { x, z, y: yc, minY, maxY, slope, dist: d0, nearS }
  }

  // Test a linear span (bridges, elevated viaducts, chairlifts, piers) every ~4.5 m
  function checkSpan(x0, z0, x1, z1, halfW, minEdge = 15.5) {
    const dx = x1 - x0, dz = z1 - z0
    const len = hypot(dx, dz)
    if (len < 1e-3) return false
    const nx = -dz / len, nz = dx / len
    const steps = max(4, ceil(len / 4.5))
    for (let i = 0; i <= steps; i++) {
      const f = i / steps
      const cx = x0 + dx * f, cz = z0 + dz * f
      const dStart = hypot(cx - startPose[0], cz - startPose[1])
      const dSpawn = hypot(cx - spawnPose[0], cz - spawnPose[1])
      const dEnd = hypot(cx - endPose[0], cz - endPose[1])
      if (min(dStart, dSpawn, dEnd) < 34 + halfW) return false
      if (roadDist(cx, cz) < minEdge + halfW) return false
      if (halfW > 1.2) {
        if (roadDist(cx + nx * halfW, cz + nz * halfW) < minEdge) return false
        if (roadDist(cx - nx * halfW, cz - nz * halfW) < minEdge) return false
      }
    }
    return true
  }

  // Try to place an iconic vista landmark visible ahead from the start grid
  function findStartVista(distRange, latRange, radius, opts = {}) {
    const yaw0 = startPose[2]
    const fx = -sin(yaw0), fz = -cos(yaw0)
    const lx = -cos(yaw0), lz = sin(yaw0)
    for (let tries = 0; tries < 40; tries++) {
      const ahead = rand(distRange[0], distRange[1])
      const side = (opts.side != null ? opts.side : (tries % 2 === 0 ? 1 : -1)) * rand(latRange[0], latRange[1])
      const x = startPose[0] + fx * ahead + lx * side
      const z = startPose[1] + fz * ahead + lz * side
      const hit = checkSpot(x, z, radius, { minEdge: max(18, opts.minEdge ?? 20), maxSlope: opts.maxSlope ?? 999, pad: opts.pad ?? 2 })
      if (hit) return { ...hit, yaw: yaw0 + (side >= 0 ? PI * 0.5 : -PI * 0.5), side: side >= 0 ? 1 : -1 }
    }
    return null
  }

  // Stratified scenic placement along the stage (evenly paced, varied lateral offsets)
  function scatterAlong(targetCount, latMin, latMax, radius, opts = {}) {
    const found = []
    const slots = max(1, targetCount)
    const maxTriesPerSlot = opts.triesPerSlot ?? 14
    const sStart = opts.sStart ?? 55
    const sEnd = opts.sEnd ?? max(sStart + 20, length - 55)
    const span = max(10, sEnd - sStart)
    for (let i = 0; i < slots; i++) {
      const baseS = sStart + ((i + 0.5) / slots) * span
      for (let t = 0; t < maxTriesPerSlot; t++) {
        const s = clamp(baseS + (rnd() - 0.5) * (span / slots) * 1.15, 0, length)
        const side = opts.side != null ? opts.side : (rnd() < 0.5 ? 1 : -1)
        const u = opts.biasNear ? rnd() * rnd() : rnd()
        const lat = side * (latMin + (latMax - latMin) * u)
        const p = pose(s, lat)
        const hit = checkSpot(p[0], p[1], radius, opts)
        if (hit) {
          if (opts.register !== false) register(hit.x, hit.z, opts.occRadius ?? radius)
          found.push({
            ...hit,
            s,
            side,
            roadYaw: p[2],
            faceRoadYaw: p[2] + (side >= 0 ? PI * 0.5 : -PI * 0.5),
          })
          break
        }
      }
    }
    return found
  }

  const stageScale = clamp(length / 3400, 0.55, 2.2)

  return {
    group, rnd, rand, pick, tex, length, pose, groundY, roadDist, locate,
    samples, minX, maxX, minZ, maxZ, minRoadY, maxRoadY, avgRoadY, p15Y, p85Y,
    downhillSide, startPose, spawnPose, endPose, isLoop, stageScale,
    checkSpot, checkSpan, register, findStartVista, scatterAlong,
  }
}

// ---------------------------------------------------------------------------
// Procedural Canvas Textures (bilingual signs, midnight windows, neon atlas)
// ---------------------------------------------------------------------------
function makePlaqueTex(tex, entries) {
  if (!tex) return null
  const rows = entries.length
  const t = tex(512, rows * 128, ctx => {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = 0; i < rows; i++) {
      const { bg, border, fg, sub, zh, en } = entries[i]
      const y0 = i * 128
      ctx.fillStyle = bg
      ctx.fillRect(0, y0, 512, 128)
      ctx.strokeStyle = border
      ctx.lineWidth = 6
      ctx.strokeRect(8, y0 + 8, 496, 112)
      ctx.fillStyle = fg
      ctx.font = 'bold 46px "Microsoft YaHei", "PingFang SC", sans-serif'
      ctx.fillText(zh, 256, y0 + 48, 460)
      ctx.fillStyle = sub
      ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif'
      ctx.fillText(en, 256, y0 + 96, 460)
    }
  })
  t.anisotropy = 4
  return t
}

function makeNeonAtlas(tex, signs) {
  if (!tex) return null
  const cols = 2, rows = ceil(signs.length / 2)
  const cw = 256, ch = 128
  const t = tex(cols * cw, rows * ch, ctx => {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = 0; i < signs.length; i++) {
      const s = signs[i]
      const cx = (i % cols) * cw, cy = floor(i / cols) * ch
      ctx.fillStyle = s.bg
      ctx.fillRect(cx, cy, cw, ch)
      // Outer glowing neon tube frame
      ctx.strokeStyle = s.glow
      ctx.lineWidth = 7
      ctx.strokeRect(cx + 8, cy + 8, cw - 16, ch - 16)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.strokeRect(cx + 10, cy + 10, cw - 20, ch - 20)
      // Accent bar
      ctx.fillStyle = s.accent
      ctx.fillRect(cx + 18, cy + 18, 12, ch - 36)
      ctx.fillRect(cx + cw - 30, cy + 18, 12, ch - 36)
      // Crisp bilingual glowing text
      ctx.shadowColor = s.glow
      ctx.shadowBlur = 12
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 42px "Microsoft YaHei", "PingFang SC", sans-serif'
      ctx.fillText(s.zh, cx + cw * 0.5, cy + 48, cw - 72)
      ctx.fillStyle = s.sub
      ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif'
      ctx.fillText(s.en, cx + cw * 0.5, cy + 92, cw - 72)
      ctx.shadowBlur = 0
    }
  })
  t.anisotropy = 4
  return t
}

function makeSkyscraperWindowTex(tex, rnd) {
  if (!tex) return null
  const t = tex(512, 512, ctx => {
    ctx.fillStyle = '#0d1420'
    ctx.fillRect(0, 0, 512, 512)
    // Subtle dark architectural mullion grid
    ctx.fillStyle = '#182436'
    for (let x = 0; x < 512; x += 32) ctx.fillRect(x, 0, 4, 512)
    for (let y = 0; y < 512; y += 24) ctx.fillRect(0, y, 512, 5)
    // Illuminated office & apartment windows in warm tungsten, soft cyan, cream, and neon accents
    const cols = 16, rows = 21
    const pal = ['#ffd382', '#ffbc5e', '#b9e7ff', '#e8f4ff', '#ffe6b8', '#78e6ff', '#ff98b6']
    for (let r = 0; r < rows; r++) {
      const floorLit = rnd() < 0.72
      const bandColor = pal[floor(rnd() * 5)]
      for (let c = 0; c < cols; c++) {
        const lit = floorLit ? rnd() < 0.58 : rnd() < 0.16
        if (!lit) continue
        const col = rnd() < 0.65 ? bandColor : pal[floor(rnd() * pal.length)]
        ctx.fillStyle = col
        ctx.fillRect(c * 32 + 6, r * 24 + 6, 22, 13)
        // Brighter upper reflection strip
        ctx.fillStyle = 'rgba(255,255,255,0.35)'
        ctx.fillRect(c * 32 + 6, r * 24 + 6, 22, 4)
      }
    }
  })
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}

// ---------------------------------------------------------------------------
// BIOME 0: CANYON — Red Sandstone Mesas, Natural Arches & Saguaro Cacti
// ---------------------------------------------------------------------------
function buildCanyon(env) {
  const { group, rnd, rand, pick, stageScale, findStartVista, scatterAlong, checkSpot, register, groundY, tex } = env
  const rockB = new SpatialBatch(320)
  const propB = new SpatialBatch(260)
  const signB = new SpatialBatch(320, true)

  const STRATA = [0x823726, 0xa8472e, 0xc95e38, 0xd87c45, 0xe1a266, 0x9b4129]
  const CAP = [0xdf9e63, 0xd5864e, 0xe4b279]

  function addMesa(cx, minY, cz, w, d, h, yaw, seed) {
    const base = minY - 12
    const c1 = pick([0x993e29, 0xa6452d])
    const c2 = pick([0xc65b36, 0xd26a3d])
    const c3 = pick([0xde9153, 0xe2a467])
    const c4 = pick([0xb54b30, 0xc35835])
    const layers = [
      { y: 0, rx: w * 1.18, rz: d * 1.18, color: 0x7e3927, shadowColor: 0x622b1e, noise: 0.16 },
      { y: 12 + h * 0.24, rx: w * 0.84, rz: d * 0.84, color: c1, shadowColor: 0x753022, noise: 0.14 },
      { y: 12 + h * 0.42, rx: w * 0.72, rz: d * 0.72, color: c2, shadowColor: 0x8e3d28, noise: 0.11 },
      { y: 12 + h * 0.68, rx: w * 0.68, rz: d * 0.68, color: c3, shadowColor: 0xa85f36, noise: 0.1 },
      { y: 12 + h * 0.86, rx: w * 0.64, rz: d * 0.64, color: c4, shadowColor: 0x8a3824, noise: 0.09 },
      { y: 12 + h, rx: w * 0.59, rz: d * 0.59, color: c2, shadowColor: 0x94412a, noise: 0.08, capLift: 0.6 },
    ]
    addStratified(rockB, cx, base, cz, layers, 9, yaw, seed, pick(CAP))
    // Occasional smaller secondary butte shoulder ("Mitten" thumb)
    if (rnd() < 0.55) {
      const a = yaw + (rnd() < 0.5 ? 0.8 : -0.8)
      const ox = cx + cos(a) * w * 0.62, oz = cz - sin(a) * d * 0.62
      const mh = h * rand(0.45, 0.72), mw = w * rand(0.24, 0.34)
      addStratified(rockB, ox, base, oz, [
        { y: 0, rx: mw * 1.3, rz: mw * 1.3, color: 0x7e3927, shadowColor: 0x602b1d, noise: 0.15 },
        { y: 12 + mh * 0.4, rx: mw * 0.8, rz: mw * 0.8, color: c2, shadowColor: 0x863a25, noise: 0.14 },
        { y: 12 + mh * 0.85, rx: mw * 0.68, rz: mw * 0.68, color: c3, shadowColor: 0xa25b34, noise: 0.12 },
        { y: 12 + mh, rx: mw * 0.45, rz: mw * 0.45, color: c4, shadowColor: 0x803523, noise: 0.1 },
      ], 7, yaw + 0.4, seed + 53, pick(CAP))
    }
  }

  function addButte(cx, minY, cz, r, h, yaw, seed) {
    const base = minY - 10
    addStratified(rockB, cx, base, cz, [
      { y: 0, rx: r * 1.28, rz: r * 1.15, color: 0x833827, shadowColor: 0x642a1e, noise: 0.18 },
      { y: 10 + h * 0.3, rx: r * 0.78, rz: r * 0.72, color: 0xb94f31, shadowColor: 0x883824, noise: 0.16 },
      { y: 10 + h * 0.62, rx: r * 0.56, rz: r * 0.5, color: 0xd97d46, shadowColor: 0xa45731, noise: 0.15 },
      { y: 10 + h * 0.88, rx: r * 0.62, rz: r * 0.54, color: 0xc25834, shadowColor: 0x8d3d26, noise: 0.12 },
      { y: 10 + h, rx: r * 0.46, rz: r * 0.42, color: 0xdf9c60, shadowColor: 0xaa6c3e, noise: 0.1 },
    ], 7, yaw, seed, pick(CAP))
  }

  // Physically modeled faceted sandstone arch rising from twin buttressed piers
  function addSandstoneArch(cx, minY, cz, yaw, span, archH, thick, seed) {
    const b = rockB._bucket(cx, cz)
    const cY = cos(yaw), sY = sin(yaw)
    const pt = (lx, ly, lz) => [cx + lx * cY + lz * sY, minY + ly, cz - lx * sY + lz * cY]
    const segs = 12, ringN = 6
    const rings = []
    for (let s = 0; s <= segs; s++) {
      const f = s / segs // 0..1 from -span/2 to +span/2
      const u = (f - 0.5) * 2 // -1..1
      const ax = u * span * 0.5
      const ay = (1 - u * u) * archH
      // Tangent along parabola: (span*0.5, -2*u*archH)
      const tx = span * 0.5, ty = -2 * u * archH
      const tl = hypot(tx, ty) || 1
      const nx = -ty / tl, ny = tx / tl // inward/upward normal in arch plane
      const taper = 1 + 0.55 * u * u // thick sturdy piers, sleeker graceful crown
      const radV = thick * taper * (0.85 + 0.18 * sin(f * PI * 3 + seed))
      const radZ = thick * 1.15 * taper
      const ring = []
      for (let k = 0; k < ringN; k++) {
        const a = (k / ringN) * TAU
        const jit = 1 + (hash2(s * 17 + k * 7 + seed, seed) - 0.5) * 0.24
        const offN = cos(a) * radV * jit
        const offZ = -sin(a) * radZ * jit
        ring.push(pt(ax + nx * offN, ay + ny * offN - (s === 0 || s === segs ? 7 : 0), offZ))
      }
      rings.push(ring)
    }
    for (let s = 0; s < segs; s++) {
      const r0 = rings[s], r1 = rings[s + 1]
      const colA = STRATA[(s + seed) % STRATA.length]
      const colB = STRATA[(s + 2 + seed) % STRATA.length]
      for (let k = 0; k < ringN; k++) {
        const kn = (k + 1) % ringN
        const sun = 0.5 + 0.5 * cos((k / ringN) * TAU - 0.8)
        const rgb = lerpRGB(colA, colB, sun, 0.86 + 0.2 * sun)
        batchQuadSafe(rockB, b, r0[k], r1[k], r1[kn], r0[kn], rgb)
      }
    }
    // Buttressed rocky pedestals at both arch feet
    for (const side of [-1, 1]) {
      const fx = cx + side * span * 0.5 * cY
      const fz = cz - side * span * 0.5 * sY
      addStratified(rockB, fx, minY - 9, fz, [
        { y: 0, rx: thick * 2.5, rz: thick * 2.4, color: 0x863b28, shadowColor: 0x672c1e, noise: 0.2 },
        { y: 9 + archH * 0.24, rx: thick * 1.7, rz: thick * 1.65, color: 0xb95031, shadowColor: 0x8a3a24, noise: 0.16 },
        { y: 9 + archH * 0.42, rx: thick * 1.2, rz: thick * 1.2, color: 0xd47140, shadowColor: 0x9b4c2b, noise: 0.12 },
      ], 7, yaw, seed + (side > 0 ? 19 : 37), 0xd88c52)
    }
  }

  // 1. Opening Vista: grand red sandstone arch & towering mesa ahead of start
  const vistaMesa = findStartVista([120, 195], [35, 90], 34, { minEdge: 26 })
  if (vistaMesa) {
    register(vistaMesa.x, vistaMesa.z, 36)
    addMesa(vistaMesa.x, vistaMesa.minY, vistaMesa.z, rand(28, 40), rand(22, 34), rand(40, 56), rand(0, TAU), 101)
  }
  const vistaArch = findStartVista([65, 115], [26, 48], 16, { minEdge: 18, maxSlope: 12 })
  if (vistaArch) {
    register(vistaArch.x, vistaArch.z, 18)
    addSandstoneArch(vistaArch.x, vistaArch.minY, vistaArch.z, vistaArch.yaw + 0.35, rand(20, 26), rand(15, 20), rand(2.3, 3.1), 202)
  }

  // 2. Distant Monumental Mesas (framing the horizon)
  const mesas = scatterAlong(roundCount(14, stageScale, 9, 22), 75, 210, 32, { minEdge: 28, pad: 14, triesPerSlot: 16 })
  for (let i = 0; i < mesas.length; i++) {
    const m = mesas[i]
    addMesa(m.x, m.minY, m.z, rand(24, 46), rand(18, 38), rand(32, 62), rand(0, TAU), 300 + i * 17)
  }

  // 3. Midground Sculpted Sandstone Arches (angled obliquely to the road)
  const arches = scatterAlong(roundCount(7, stageScale, 4, 11), 26, 66, 15, { minEdge: 16.5, maxSlope: 11, pad: 8, triesPerSlot: 18 })
  for (let i = 0; i < arches.length; i++) {
    const a = arches[i]
    const span = rand(18, 28)
    addSandstoneArch(a.x, a.minY, a.z, a.roadYaw + rand(-0.55, 0.55), span, rand(14, 21), rand(2.1, 3.0), 500 + i * 23)
  }

  // 4. Midground Buttes & Spires
  const buttes = scatterAlong(roundCount(18, stageScale, 12, 28), 32, 105, 14, { minEdge: 18, pad: 6 })
  for (let i = 0; i < buttes.length; i++) {
    const bt = buttes[i]
    addButte(bt.x, bt.minY, bt.z, rand(8, 15), rand(18, 38), rand(0, TAU), 700 + i * 13)
  }

  // 5. Scenic bilingual weathered trailboards at 4 safe overlooks
  const plaqueTex = makePlaqueTex(tex, [
    { bg: '#6d3623', border: '#e5b27a', fg: '#fff4e0', sub: '#f3cfa0', zh: '红岩峡谷', en: 'RED SANDSTONE CANYON' },
    { bg: '#5a3122', border: '#dfa064', fg: '#fff4e0', sub: '#f0c591', zh: '拱门观景台', en: 'NATURAL ARCH OVERLOOK' },
  ])
  if (plaqueTex) {
    const signs = scatterAlong(roundCount(4, stageScale, 3, 6), 17, 23, 2.5, { minEdge: 15.5, maxSlope: 3, pad: 4 })
    for (let i = 0; i < signs.length; i++) {
      const s = signs[i], y = s.minY
      addLocalBox(propB, s.x, y, s.z, s.faceRoadYaw, -1.7, 1.3, 0, 0.22, 3.4, 0.22, 0x5c3e2c)
      addLocalBox(propB, s.x, y, s.z, s.faceRoadYaw, 1.7, 1.3, 0, 0.22, 3.4, 0.22, 0x5c3e2c)
      addLocalBox(propB, s.x, y, s.z, s.faceRoadYaw, 0, 2.25, -0.05, 3.8, 1.05, 0.14, 0x4e3222)
      const v0 = i % 2 === 0 ? 0.5 : 0.0, v1 = v0 + 0.5
      addLocalPanel(signB, s.x, y, s.z, s.faceRoadYaw, 0, 2.25, 0.06, 3.6, 0.92, 0, v0, 1, v1, 0xffffff, 0, true)
    }
  }

  // 6. Instanced Saguaro Cacti (2 rich sculpted variants), Prickly Pears & Red Boulders
  const buildSaguaro = (twoArms) => {
    const pb = new ProtoBuilder()
    addPrism(pb, 0, -0.5, 0, 0.42, 0.42, 0.34, 0.34, 6.2, 7, 0x4d7343, 0, 1, true, false)
    addBlob(pb, 0, 5.75, 0, 0.35, 0.45, 0.35, 0x5e844e, 0, 0.08, 11)
    // Right upturned arm
    addTube(pb, [0.22, 2.4, 0], [1.25, 2.75, 0.08], 0.27, 0.24, 6, 0x486d3f)
    addTube(pb, [1.22, 2.7, 0.08], [1.28, 4.9, 0.08], 0.25, 0.23, 6, 0x557b49)
    addBlob(pb, 1.28, 4.95, 0.08, 0.24, 0.3, 0.24, 0x618751, 0, 0.08, 17)
    if (twoArms) {
      addTube(pb, [-0.22, 3.15, -0.06], [-1.18, 3.45, -0.1], 0.25, 0.22, 6, 0x476b3e)
      addTube(pb, [-1.15, 3.4, -0.1], [-1.18, 5.3, -0.1], 0.23, 0.21, 6, 0x567c4a)
      addBlob(pb, -1.18, 5.35, -0.1, 0.22, 0.28, 0.22, 0x628852, 0, 0.08, 23)
    }
    return pb.build()
  }

  const buildRedBoulder = () => {
    const pb = new ProtoBuilder()
    addStratified(pb, 0, -0.6, 0, [
      { y: 0, rx: 1.5, rz: 1.3, color: 0x9b462e, shadowColor: 0x763222, noise: 0.22 },
      { y: 1.2, rx: 1.25, rz: 1.05, color: 0xc9663c, shadowColor: 0x944429, noise: 0.2 },
      { y: 1.9, rx: 0.72, rz: 0.62, color: 0xdf9558, shadowColor: 0xb06d3d, noise: 0.16 },
    ], 7, 0, 41, 0xe3a86d)
    return pb.build()
  }

  const buildScrub = () => {
    const pb = new ProtoBuilder()
    addBlob(pb, 0, 0.45, 0, 0.85, 0.55, 0.75, 0x737e47, 0, 0.24, 3)
    addBlob(pb, 0.55, 0.32, 0.3, 0.55, 0.42, 0.5, 0x5c7544, 0.9, 0.24, 9)
    addBlob(pb, -0.45, 0.28, -0.25, 0.52, 0.36, 0.48, 0x867d47, 1.7, 0.24, 15)
    return pb.build()
  }

  const sagA = [], sagB = [], boulders = [], scrubs = []
  const sagTints = [0xffffff, 0xf2f7eb, 0xe7f0df, 0xf8f3e4]
  const rockTints = [0xffffff, 0xf4dfd2, 0xe8ccbd, 0xfbe9d9]

  // Place varied cactus & boulder clusters along the whole canyon
  const clusters = scatterAlong(roundCount(95, stageScale, 55, 140), 17, 78, 3.0, { minEdge: 15.2, biasNear: true, register: false })
  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i]
    const nIn = 2 + floor(rnd() * 4)
    for (let k = 0; k < nIn; k++) {
      const ox = c.x + rand(-7, 7), oz = c.z + rand(-7, 7)
      const hit = checkSpot(ox, oz, 1.2, { minEdge: 15.0, checkOcc: true, pad: 0.6 })
      if (!hit) continue
      const sc = rand(0.65, 1.45)
      const item = { x: hit.x, y: hit.y - 0.15, z: hit.z, ry: rand(0, TAU), rx: rand(-0.05, 0.05), rz: rand(-0.05, 0.05), sx: sc, sy: sc * rand(0.85, 1.2), sz: sc, tint: pick(sagTints) }
      ;(rnd() < 0.6 ? sagA : sagB).push(item)
      if (rnd() < 0.65) {
        const bx = hit.x + rand(-3.5, 3.5), bz = hit.z + rand(-3.5, 3.5)
        if (env.roadDist(bx, bz) >= 15.0) {
          const rs = rand(0.6, 1.9)
          boulders.push({ x: bx, y: groundY(bx, bz) - 0.1, z: bz, ry: rand(0, TAU), sx: rs, sy: rs * rand(0.6, 1.15), sz: rs * rand(0.8, 1.25), tint: pick(rockTints) })
        }
      }
      if (rnd() < 0.85) {
        const sx = hit.x + rand(-4, 4), sz = hit.z + rand(-4, 4)
        if (env.roadDist(sx, sz) >= 15.0) {
          const ss = rand(0.7, 1.7)
          scrubs.push({ x: sx, y: groundY(sx, sz) - 0.15, z: sz, ry: rand(0, TAU), sx: ss, sy: ss * rand(0.7, 1.2), sz: ss, tint: pick(sagTints) })
        }
      }
    }
  }

  const rockMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.42 })
  const propMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.88, metalness: 0.03, envMapIntensity: 0.45 })
  rockB.flush(group, rockMat, false, true)
  propB.flush(group, propMat, true, true)
  if (plaqueTex) signB.flush(group, new T.MeshStandardMaterial({ map: plaqueTex, roughness: 0.72 }), false, false)

  addInstanced(group, buildSaguaro(true), propMat, sagA, true, false)
  addInstanced(group, buildSaguaro(false), propMat, sagB, true, false)
  addInstanced(group, buildRedBoulder(), rockMat, boulders, true, true)
  addInstanced(group, buildScrub(), propMat, scrubs, false, true)
}

// ---------------------------------------------------------------------------
// BIOME 1: DUNES — Windswept Razor-Crested Dunes, Oasis Lagoons & Date Palms
// ---------------------------------------------------------------------------
function buildDunes(env) {
  const { group, rnd, rand, pick, stageScale, findStartVista, scatterAlong, checkSpot, register, groundY, roadDist, tex } = env
  const sandB = new SpatialBatch(320)
  const waterB = new SpatialBatch(320)
  const propB = new SpatialBatch(260)
  const signB = new SpatialBatch(320, true)

  const windAng = rand(0.3, 1.1) // coherent desert wind direction across entire stage

  // Sculpted barchan/crescent windswept sand dune with sharp windward/leeward slip face
  function addWindsweptDune(cx, minY, cz, len, width, height, yaw, seed) {
    const b = sandB._bucket(cx, cz)
    const cY = cos(yaw), sY = sin(yaw)
    const pt = (lx, ly, lz) => [cx + lx * cY + lz * sY, minY - 7 + ly, cz - lx * sY + lz * cY]
    const segs = 10
    const windCols = [0xf2cf91, 0xebc17d, 0xe4b56d]
    const slipCols = [0xc28449, 0xb6773f, 0xcd9254]
    const curve = (hash2(seed, 19) - 0.5) * width * 0.65

    const wPts = [], cPts = [], sPts = []
    for (let i = 0; i <= segs; i++) {
      const f = i / segs, u = (f - 0.5) * 2
      const envH = pow(max(0, 1 - u * u), 0.75)
      const hHere = 7 + height * envH * (0.9 + 0.14 * sin(f * PI * 3 + seed))
      const zBend = curve * u * u + sin(f * TAU + seed) * width * 0.08
      const x = u * len * 0.5
      const wSpan = width * (0.35 + 0.65 * envH)
      // Windward slope is long and gentle (-Z side); leeward slip-face is steeper (+Z side)
      wPts.push(pt(x, 0, zBend - wSpan * 0.68))
      cPts.push(pt(x, hHere, zBend + wSpan * 0.08))
      sPts.push(pt(x, 0, zBend + wSpan * 0.42))
    }
    for (let i = 0; i < segs; i++) {
      const j = i + 1
      const cWind = toRGB(windCols[i % windCols.length], 0.96 + (hash2(i + seed, 3) - 0.5) * 0.08)
      const cSlip = toRGB(slipCols[i % slipCols.length], 0.94 + (hash2(i + seed, 7) - 0.5) * 0.08)
      // Windward slope faces -Z/+Y: quad (wPts[i], wPts[j], cPts[j], cPts[i]) -> cross((+x), (+z,+y)) = (-y... wait check!)
      // (+1,0,0) x (0,+y,+z) = (0, -z, +y) -> wait! We want +Y and -Z!
      // Swap order: (wPts[j], wPts[i], cPts[i], cPts[j]) -> (-1,0,0) x (0,+y,+z) = (0, +z, -y)? No: (-1,0,0)x(0,y,z) = (0, z, -y) -> still -y if z>0!
      // Let's compute carefully:
      // v1 = wPts[i+1] - wPts[i] ≈ (+dx, 0, 0)
      // v2 = cPts[i] - wPts[i] ≈ (0, +h, +dz)  (since cPts.z > wPts.z)
      // v1 x v2 = (+dx,0,0) x (0,+h,+dz) = (0, -dx*dz, +dx*h) -> has -Y!
      // So v2 x v1 = (0, +dx*dz, -dx*h) -> wait: (+dz > 0) means Y is POSITIVE and Z is NEGATIVE!
      // Thus (wPts[i], cPts[i], cPts[j], wPts[j]) has normal (0, +dx*dz, -dx*h) = UP and WINDWARD (-Z)!
      sandB.quad(b, wPts[i], cPts[i], cPts[j], wPts[j], cWind)
      // Leeward slip face: cPts[i] -> sPts[i] has (0, -h, +dz2)
      // v1 = cPts[j] - cPts[i] ≈ (+dx, 0, 0); v2 = sPts[i] - cPts[i] ≈ (0, -h, +dz2)
      // v1 x v2 = (0, -dx*dz2, -dx*h) -> -Y,-Z; so v2 x v1 = (0, +dx*dz2, +dx*h) = UP and LEEWARD (+Z)!
      sandB.quad(b, cPts[i], sPts[i], sPts[j], cPts[j], cSlip)
    }
  }

  // Sculpted date palm prototype (curved ringed trunk + lush radiating arching fronds + golden date cluster)
  const buildPalm = (bendDir) => {
    const pb = new ProtoBuilder()
    const segs = 7, h = 9.5
    let px = 0, py = -0.6, pz = 0
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs
      const nx = bendDir * pow(t1, 1.7) * 2.1
      const ny = -0.6 + t1 * (h + 0.6)
      const nz = bendDir * 0.35 * sin(t1 * PI)
      const r0 = lerp(0.42, 0.2, t0), r1 = lerp(0.42, 0.2, t1)
      addTube(pb, [px, py, pz], [nx, ny, nz], r0, r1, 6, i % 2 ? 0x8d6746 : 0x7b583b)
      px = nx; py = ny; pz = nz
    }
    // Date clusters under crown
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU
      addBlob(pb, px + cos(a) * 0.42, py - 0.35, pz + sin(a) * 0.42, 0.24, 0.36, 0.24, 0xd89b38, a, 0.14, k + 5)
    }
    // 9 radiating arching palm fronds built as 3-segment folded ribbons
    const b = pb._bucket()
    const frondHex = [0x4c823e, 0x5d9548, 0x3e6f35]
    for (let f = 0; f < 9; f++) {
      const a = (f / 9) * TAU + (f % 2) * 0.18
      const ca = cos(a), sa = sin(a), tx = -sa, tz = ca
      const fLen = 3.2 + (f % 3) * 0.45
      const lift = f % 2 === 0 ? 1.05 : 0.45
      const rgb = toRGB(frondHex[f % 3], 0.94 + (f % 3) * 0.06)
      const pts = []
      for (let s = 0; s <= 4; s++) {
        const u = s / 4
        const r = u * fLen
        const y = py + lift * sin(u * PI * 0.78) - u * u * 1.45
        const hw = 0.56 * sin(u * PI * 0.92 + 0.12)
        pts.push({
          c: [px + ca * r, y + 0.14, pz + sa * r],
          l: [px + ca * r + tx * hw, y - 0.12, pz + sa * r + tz * hw],
          r: [px + ca * r - tx * hw, y - 0.12, pz + sa * r - tz * hw],
        })
      }
      for (let s = 0; s < 4; s++) {
        const A = pts[s], B = pts[s + 1]
        pb.quad(b, A.c, B.c, B.l, A.l, rgb)
        pb.quad(b, A.c, A.r, B.r, B.c, [rgb[0] * 0.88, rgb[1] * 0.88, rgb[2] * 0.88])
      }
    }
    return pb.build()
  }

  const buildDuneGrass = () => {
    const pb = new ProtoBuilder()
    const b = pb._bucket()
    const cols = [0x9a934c, 0x848742, 0xb59f56]
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU, ca = cos(a), sa = sin(a)
      const lean = 0.75 + (i % 2) * 0.35, h = 1.05 + (i % 3) * 0.3
      const rgb = toRGB(cols[i % 3], 1)
      pb.tri(b, -sa * 0.16, -0.1, ca * 0.16, sa * 0.16, -0.1, -ca * 0.16, ca * lean, h, sa * lean, rgb[0], rgb[1], rgb[2])
    }
    return pb.build()
  }

  const palmsA = [], palmsB = [], grasses = []
  const palmTints = [0xffffff, 0xf6f8e8, 0xeaf3e4, 0xfdf5e2]

  // Complete oasis lagoon setpiece (recessed turquoise water pool, wet sand ring, palm grove, optional nomad pavilion)
  function addOasis(ox, minY, oz, r, yaw, withCamp, seed) {
    const wy = minY + 0.25
    // Sculpted sand basin rim grounding the pool on gentle slopes
    addStratified(sandB, ox, minY - 4.5, oz, [
      { y: 0, rx: r * 1.45, rz: r * 1.25, color: 0xd9a25c, shadowColor: 0xb77d42, noise: 0.14 },
      { y: 4.5, rx: r * 1.16, rz: r * 1.0, color: 0xb5864f, shadowColor: 0x996d3f, noise: 0.12 },
      { y: 4.9, rx: r * 0.96, rz: r * 0.82, color: 0x9c7244, shadowColor: 0x866139, noise: 0.1 },
    ], 11, yaw, seed, 0x7a6544)
    // Shimmering layered oasis lagoon (shallow turquoise rim + deeper emerald center)
    addPrism(waterB, ox, wy - 0.15, oz, r * 0.92, r * 0.78, r * 0.92, r * 0.78, 0.22, 11, 0x3eb3a7, yaw, 1, true, false, 0.1, seed + 5)
    addPrism(waterB, ox, wy - 0.05, oz, r * 0.56, r * 0.46, r * 0.56, r * 0.46, 0.18, 9, 0x227f84, yaw, 1, true, false, 0.1, seed + 9)

    // Lush ring of 14-20 date palms leaning toward the oasis water
    const nPalms = 13 + floor(rnd() * 8)
    for (let k = 0; k < nPalms; k++) {
      const a = (k / nPalms) * TAU + rand(-0.2, 0.2)
      const dist = r * rand(0.95, 1.48)
      const px = ox + cos(a) * dist, pz = oz + sin(a) * dist
      if (roadDist(px, pz) < 15.0) continue
      const sc = rand(0.75, 1.38)
      const item = { x: px, y: groundY(px, pz) - 0.25, z: pz, ry: atan2(ox - px, oz - pz) + rand(-0.6, 0.6), sx: sc, sy: sc * rand(0.88, 1.18), sz: sc, tint: pick(palmTints) }
      ;(k % 2 ? palmsA : palmsB).push(item)
      // Reeds/grass around oasis edge
      const gx = ox + cos(a + 0.15) * r * rand(0.86, 1.1), gz = oz + sin(a + 0.15) * r * rand(0.86, 1.1)
      if (roadDist(gx, gz) >= 15.0) {
        const gs = rand(0.9, 1.8)
        grasses.push({ x: gx, y: groundY(gx, gz) - 0.1, z: gz, ry: rand(0, TAU), sx: gs, sy: gs, sz: gs })
      }
    }

    // Sandstone oasis boulders
    for (let k = 0; k < 5; k++) {
      const a = rand(0, TAU), d = r * rand(0.85, 1.25)
      const rx = ox + cos(a) * d, rz = oz + sin(a) * d
      if (roadDist(rx, rz) < 15.2) continue
      addBlob(sandB, rx, groundY(rx, rz) + 0.3, rz, rand(1.1, 2.4), rand(0.7, 1.3), rand(1.0, 2.0), 0xbd8d5a, rand(0, TAU), 0.22, seed + k * 7)
    }

    // Desert rally camp / nomad canopy tent beside selected oases
    if (withCamp) {
      const ca = yaw + PI * 0.25
      const tx = ox + cos(ca) * (r * 1.35), tz = oz + sin(ca) * (r * 1.35)
      if (roadDist(tx, tz) >= 17.5) {
        const ty = groundY(tx, tz)
        const tentYaw = yaw + 0.5
        // Four slender wooden poles + billowing cream/terracotta awning roof
        for (const sx of [-2.4, 2.4]) for (const sz of [-1.8, 1.8]) {
          addLocalBox(propB, tx, ty, tz, tentYaw, sx, 1.2, sz, 0.14, 3.2, 0.14, 0x6b4b32)
        }
        addGableRoof(propB, tx, ty + 2.55, tz, 5.8, 4.4, 1.25, tentYaw, 0xf2e4c8, 0xc95233)
        // Rally raid pennant flagpole
        addLocalBox(propB, tx, ty, tz, tentYaw, 3.6, 3.2, 1.6, 0.12, 7.2, 0.12, 0x7c5c40)
        addLocalBox(propB, tx, ty, tz, tentYaw, 4.45, 6.1, 1.6, 1.6, 0.65, 0.06, 0xd44b2c)
      }
    }
  }

  // 1. Opening Vista: sweeping golden dune ridge + shimmering palm oasis ahead
  const vDune = findStartVista([105, 180], [32, 85], 32, { minEdge: 26 })
  if (vDune) {
    register(vDune.x, vDune.z, 34)
    addWindsweptDune(vDune.x, vDune.minY, vDune.z, rand(68, 95), rand(28, 42), rand(22, 34), windAng, 11)
  }
  const vOasis = findStartVista([58, 105], [24, 46], 16, { minEdge: 17, maxSlope: 4.8 })
  if (vOasis) {
    register(vOasis.x, vOasis.z, 20)
    addOasis(vOasis.x, vOasis.minY, vOasis.z, rand(11, 15), vOasis.yaw, true, 77)
  }

  // 2. Sweeping Distant & Midground Windswept Dunes
  const bigDunes = scatterAlong(roundCount(22, stageScale, 14, 34), 52, 200, 28, { minEdge: 24, pad: 12 })
  for (let i = 0; i < bigDunes.length; i++) {
    const d = bigDunes[i]
    addWindsweptDune(d.x, d.minY, d.z, rand(55, 105), rand(24, 44), rand(16, 36), windAng + rand(-0.28, 0.28), 100 + i * 13)
  }
  const midDunes = scatterAlong(roundCount(16, stageScale, 10, 26), 28, 68, 14, { minEdge: 16.5, pad: 4 })
  for (let i = 0; i < midDunes.length; i++) {
    const d = midDunes[i]
    addWindsweptDune(d.x, d.minY, d.z, rand(26, 46), rand(12, 20), rand(7, 14), windAng + rand(-0.35, 0.35), 300 + i * 11)
  }

  // 3. Desert Oases scattered along scenic flatter pockets
  const oases = scatterAlong(roundCount(6, stageScale, 4, 9), 26, 70, 15, { minEdge: 17, maxSlope: 5.5, pad: 10, triesPerSlot: 20 })
  for (let i = 0; i < oases.length; i++) {
    const o = oases[i]
    addOasis(o.x, o.minY, o.z, rand(10, 16), o.faceRoadYaw, i % 2 === 0, 500 + i * 29)
  }

  // 4. Wind-carved Desert Yardangs (sandstone outcrops) & Roadside Palm Clusters
  const yardangs = scatterAlong(roundCount(24, stageScale, 14, 36), 20, 75, 6, { minEdge: 15.8, pad: 3 })
  for (let i = 0; i < yardangs.length; i++) {
    const y0 = yardangs[i]
    addStratified(sandB, y0.x, y0.minY - 3, y0.z, [
      { y: 0, rx: rand(5, 9), rz: rand(2.5, 4.5), color: 0xb98550, shadowColor: 0x95683d, noise: 0.2 },
      { y: rand(4.5, 8.5), rx: rand(3.5, 6.5), rz: rand(1.6, 3.0), color: 0xd4a168, shadowColor: 0xaa7c4c, noise: 0.16 },
      { y: rand(6.5, 11.5), rx: rand(2.2, 4.2), rz: rand(1.0, 2.0), color: 0xe3b87e, shadowColor: 0xbc915e, noise: 0.14 },
    ], 7, windAng + rand(-0.2, 0.2), 700 + i * 17, 0xe8c38c)
  }

  // Scattered small desert palm groves & dune grass tufts along road flanks
  const palmSpots = scatterAlong(roundCount(55, stageScale, 32, 85), 17, 68, 2.5, { minEdge: 15.2, biasNear: true, register: false })
  for (let i = 0; i < palmSpots.length; i++) {
    const p = palmSpots[i]
    const n = 1 + floor(rnd() * 3)
    for (let k = 0; k < n; k++) {
      const px = p.x + rand(-6, 6), pz = p.z + rand(-6, 6)
      const hit = checkSpot(px, pz, 1.4, { minEdge: 15.0, pad: 0.6 })
      if (!hit) continue
      const sc = rand(0.7, 1.35)
      ;(rnd() < 0.5 ? palmsA : palmsB).push({ x: hit.x, y: hit.y - 0.2, z: hit.z, ry: rand(0, TAU), sx: sc, sy: sc * rand(0.85, 1.2), sz: sc, tint: pick(palmTints) })
    }
    for (let g = 0; g < 3; g++) {
      const gx = p.x + rand(-8, 8), gz = p.z + rand(-8, 8)
      if (roadDist(gx, gz) >= 15.0) {
        const gs = rand(0.75, 1.65)
        grasses.push({ x: gx, y: groundY(gx, gz) - 0.1, z: gz, ry: rand(0, TAU), sx: gs, sy: gs, sz: gs })
      }
    }
  }

  // Bilingual desert raid oasis waypost signs
  const plaqueTex = makePlaqueTex(tex, [
    { bg: '#8a552c', border: '#f4d398', fg: '#fff8ea', sub: '#f8dcb0', zh: '沙海绿洲', en: 'DESERT DUNES OASIS' },
    { bg: '#2f5a66', border: '#f2cf91', fg: '#ffffff', sub: '#c5e8e6', zh: '风蚀沙脊', en: 'WINDSWEPT RIDGE' },
  ])
  if (plaqueTex) {
    const posts = scatterAlong(roundCount(4, stageScale, 3, 6), 17, 23, 2.2, { minEdge: 15.5, maxSlope: 3, pad: 4 })
    for (let i = 0; i < posts.length; i++) {
      const s = posts[i], y = s.minY
      addLocalBox(propB, s.x, y, s.z, s.faceRoadYaw, -1.6, 1.3, 0, 0.2, 3.2, 0.2, 0x6f4d32)
      addLocalBox(propB, s.x, y, s.z, s.faceRoadYaw, 1.6, 1.3, 0, 0.2, 3.2, 0.2, 0x6f4d32)
      addLocalBox(propB, s.x, y, s.z, s.faceRoadYaw, 0, 2.2, -0.05, 3.6, 0.98, 0.14, 0x5c3e26)
      const v0 = i % 2 === 0 ? 0.5 : 0.0
      addLocalPanel(signB, s.x, y, s.z, s.faceRoadYaw, 0, 2.2, 0.06, 3.4, 0.86, 0, v0, 1, v0 + 0.5, 0xffffff, 0, true)
    }
  }

  const sandMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.94, metalness: 0.01, envMapIntensity: 0.42 })
  const waterMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.14, metalness: 0.22, envMapIntensity: 0.85 })
  const propMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.86, metalness: 0.03, envMapIntensity: 0.44 })
  const foilMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.82, side: T.DoubleSide, envMapIntensity: 0.4 })

  sandB.flush(group, sandMat, false, true)
  waterB.flush(group, waterMat, false, true)
  propB.flush(group, propMat, true, true)
  if (plaqueTex) signB.flush(group, new T.MeshStandardMaterial({ map: plaqueTex, roughness: 0.7 }), false, false)

  addInstanced(group, buildPalm(1), foilMat, palmsA, true, false)
  addInstanced(group, buildPalm(-0.85), foilMat, palmsB, true, false)
  addInstanced(group, buildDuneGrass(), foilMat, grasses, false, false)
}

// ---------------------------------------------------------------------------
// BIOME 2: MARSH — Sunken Wetland Cypress, Bayou Pools & Wooden Stilt Houses
// ---------------------------------------------------------------------------
function buildMarsh(env) {
  const { group, rnd, rand, pick, stageScale, findStartVista, scatterAlong, checkSpot, register, groundY, roadDist, tex } = env
  const woodB = new SpatialBatch(280)
  const waterB = new SpatialBatch(320)
  const glowB = new SpatialBatch(280)
  const signB = new SpatialBatch(320, true)

  const ROOF_COLS = [0x4c686a, 0x7d4c3b, 0x576359, 0x3f5458]

  // Wooden stilt house with cross-braced pilings, plank veranda, corrugated roof, chimney, skiff & warm lanterns
  function addStiltHouse(cx, minY, maxY, cz, yaw, big, seed) {
    const deckY = maxY + rand(1.9, 2.8)
    const pilingBot = minY - 4.0
    const pilingH = deckY - pilingBot
    const w = big ? rand(8.0, 9.6) : rand(5.6, 6.8)
    const d = big ? rand(6.4, 7.6) : rand(5.0, 6.0)
    const wallH = big ? 3.3 : 2.9
    const porchD = 2.1

    // Sunken reflective marsh pool directly under the stilts
    addPrism(waterB, cx, minY - 0.12, cz, w * 1.15, d * 1.15, w * 1.15, d * 1.15, 0.25, 9, 0x1e3a36, yaw, 1, true, false, 0.16, seed)
    addPrism(waterB, cx, minY - 0.18, cz, w * 1.4, d * 1.4, w * 1.4, d * 1.4, 0.18, 9, 0x2c483d, yaw, 0.9, true, false, 0.2, seed + 3)

    // Timber pilings grid extending deep below mud/water
    const cols = big ? [-w * 0.46, -w * 0.15, w * 0.15, w * 0.46] : [-w * 0.44, 0, w * 0.44]
    const rows = [-d * 0.45, 0, d * 0.45, d * 0.45 + porchD]
    for (const lx of cols) {
      for (const lz of rows) {
        addLocalBox(woodB, cx, pilingBot, cz, yaw, lx, pilingH * 0.5, lz, 0.28, pilingH, 0.28, 0x3b2f26)
      }
    }
    // Cross-bracing under veranda
    addLocalBox(woodB, cx, deckY - 1.3, cz, yaw, 0, 0, d * 0.45 + porchD, w * 0.94, 0.16, 0.16, 0x4b3b2f)
    addLocalBox(woodB, cx, deckY - 1.3, cz, yaw, -w * 0.44, 0, porchD * 0.5, 0.16, 0.16, d + porchD, 0x4b3b2f)
    addLocalBox(woodB, cx, deckY - 1.3, cz, yaw, w * 0.44, 0, porchD * 0.5, 0.16, 0.16, d + porchD, 0x4b3b2f)

    // Raised weathered plank platform & veranda
    addLocalBox(woodB, cx, deckY, cz, yaw, 0, 0.14, porchD * 0.5, w + 0.9, 0.28, d + porchD + 0.5, 0x76624f)
    // Porch railings & roof posts
    for (const lx of [-w * 0.46, w * 0.46]) {
      addLocalBox(woodB, cx, deckY, cz, yaw, lx, wallH * 0.5 + 0.2, d * 0.45 + porchD, 0.18, wallH, 0.18, 0x5c4a3b)
    }
    addLocalBox(woodB, cx, deckY, cz, yaw, -w * 0.26, 0.95, d * 0.45 + porchD, w * 0.42, 0.12, 0.12, 0x6c5847)
    addLocalBox(woodB, cx, deckY, cz, yaw, w * 0.26, 0.95, d * 0.45 + porchD, w * 0.42, 0.12, 0.12, 0x6c5847)

    // Cabin clapboard timber body
    const wallHex = pick([0x7a6855, 0x6d5e4d, 0x836f58])
    addLocalBox(woodB, cx, deckY, cz, yaw, 0, wallH * 0.5 + 0.28, -0.1, w * 0.94, wallH, d * 0.92, wallHex)
    // Door frame + plank door
    addLocalBox(woodB, cx, deckY, cz, yaw, 0, 1.38, d * 0.46 - 0.06, 1.15, 2.2, 0.16, 0x47382d)
    // Glowing warm amber windows (front + both sides)
    for (const wx of [-w * 0.28, w * 0.28]) {
      addLocalBox(woodB, cx, deckY, cz, yaw, wx, 1.75, d * 0.46 - 0.05, 1.15, 1.05, 0.14, 0x3b2e24)
      addLocalBox(glowB, cx, deckY, cz, yaw, wx, 1.75, d * 0.46 + 0.03, 0.95, 0.85, 0.06, 0xffc668)
    }
    for (const side of [-1, 1]) {
      addLocalBox(woodB, cx, deckY, cz, yaw, side * (w * 0.47), 1.75, -0.1, 0.14, 1.05, 1.35, 0x3b2e24)
      addLocalBox(glowB, cx, deckY, cz, yaw, side * (w * 0.47 + 0.03), 1.75, -0.1, 0.06, 0.85, 1.15, 0xffbe5a)
    }
    // Hanging warm porch lantern
    addLocalBox(woodB, cx, deckY, cz, yaw, w * 0.2, wallH - 0.15, d * 0.45 + porchD - 0.15, 0.06, 0.55, 0.06, 0x2b2622)
    addLocalBox(glowB, cx, deckY, cz, yaw, w * 0.2, wallH - 0.52, d * 0.45 + porchD - 0.15, 0.34, 0.42, 0.34, 0xffd272)

    // Sloped corrugated roof extending over veranda + stovepipe chimney
    const roofHex = pick(ROOF_COLS)
    addGableRoof(woodB, cx, deckY + wallH + 0.25, cz, w + 1.8, d + porchD + 1.4, big ? 2.4 : 1.9, yaw, roofHex, wallHex)
    addLocalBox(woodB, cx, deckY + wallH + 1.3, cz, yaw, -w * 0.24, 1.1, -d * 0.15, 0.45, 2.6, 0.45, 0x45494d)

    // Short wooden pier / ramp extending from veranda + moored flat-bottom skiff boat
    const pierZ = d * 0.45 + porchD + 2.6
    addLocalBox(woodB, cx, deckY - 0.5, cz, yaw, 0, 0, pierZ, 1.7, 0.18, 4.6, 0x6f5c4a)
    for (const sx of [-0.72, 0.72]) addLocalBox(woodB, cx, pilingBot, cz, yaw, sx, (deckY - pilingBot) * 0.5, pierZ + 2.1, 0.22, deckY - pilingBot + 0.5, 0.22, 0x3b2f26)
    // Weathered flat-bottom wooden skiff tethered beside dock
    const boatY = minY + 0.22
    addLocalBox(woodB, cx, boatY, cz, yaw, 2.2, 0.12, pierZ + 1.2, 1.35, 0.42, 3.6, 0x6a5542)
    addLocalBox(woodB, cx, boatY, cz, yaw, 2.2, 0.24, pierZ + 1.2, 1.05, 0.18, 2.7, 0x4b3c2f)
  }

  // Sunken wetland pond with muddy mossy banks & lily-pad accents
  function addMarshPool(cx, minY, cz, rx, rz, yaw, seed) {
    addPrism(waterB, cx, minY - 0.22, cz, rx * 1.14, rz * 1.14, rx * 1.14, rz * 1.14, 0.22, 10, 0x324635, yaw, 0.9, true, false, 0.22, seed)
    addPrism(waterB, cx, minY - 0.08, cz, rx * 0.92, rz * 0.92, rx * 0.92, rz * 0.92, 0.22, 10, 0x1b3634, yaw, 1.0, true, false, 0.22, seed + 5)
    // Cluster of lily pads on the water
    for (let k = 0; k < 7; k++) {
      const a = rand(0, TAU), d = rand(0.15, 0.72)
      const lx = cx + cos(a) * rx * d, lz = cz + sin(a) * rz * d
      addPrism(woodB, lx, minY + 0.15, lz, rand(0.35, 0.7), rand(0.35, 0.7), rand(0.35, 0.7), rand(0.35, 0.7), 0.05, 6, 0x456f3e, rand(0, TAU))
    }
  }

  // Bald Cypress prototype: iconic fluted flared buttress trunk + tiered sage crowns + draping Spanish moss curtains
  const buildCypress = (mossy) => {
    const pb = new ProtoBuilder()
    // Wide flared buttressed trunk base -> tall slender upper trunk
    addPrism(pb, 0, -1.2, 0, 1.15, 1.15, 0.56, 0.56, 2.8, 7, 0x645144, 0, 1, false, false, 0.22, 3)
    addPrism(pb, 0, 1.5, 0, 0.56, 0.56, 0.24, 0.24, 9.8, 6, 0x6d5a4c, 0.2, 1, false, false, 0.1, 7)
    // Broad flat-topped layered wetland cypress foliage clouds
    const crowns = [
      [0, 11.4, 0, 3.6, 1.55, 3.4, 0x4b6b42],
      [2.1, 9.6, 0.9, 2.5, 1.2, 2.4, 0x3e5c39],
      [-2.0, 9.1, -0.8, 2.4, 1.15, 2.3, 0x567448],
      [0.4, 8.2, -1.8, 2.1, 1.05, 2.0, 0x44633d],
    ]
    for (let i = 0; i < crowns.length; i++) {
      const c = crowns[i]
      addBlob(pb, c[0], c[1], c[2], c[3], c[4], c[5], c[6], i * 1.1, 0.18, 13 + i * 7)
      // Draping curtains of silver-sage Spanish moss hanging beneath boughs
      if (mossy) {
        for (let m = 0; m < 2; m++) {
          const ma = i * 1.7 + m * 2.5
          const mx = c[0] + cos(ma) * c[3] * 0.55, mz = c[2] + sin(ma) * c[5] * 0.55
          addPrism(pb, mx, c[1] - c[4] - 2.4, mz, 0.06, 0.06, 0.38, 0.28, 2.6, 5, 0x8b9b7d, ma, 0.96, false, false)
        }
      }
    }
    return pb.build()
  }

  // Cypress knees & cattail reeds prototype
  const buildReeds = () => {
    const pb = new ProtoBuilder()
    // 2 woody cypress knees
    addPrism(pb, -0.45, -0.4, 0.2, 0.22, 0.22, 0.05, 0.05, 1.25, 5, 0x5c4b3d, 0, 1, false, false)
    addPrism(pb, 0.35, -0.4, -0.35, 0.18, 0.18, 0.04, 0.04, 0.95, 5, 0x665445, 0.6, 1, false, false)
    // Cluster of tall marsh reeds + dark cattail heads
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      const rx = cos(a) * 0.55, rz = sin(a) * 0.55, h = 1.6 + (i % 3) * 0.45
      addTube(pb, [rx, -0.2, rz], [rx * 1.35, h, rz * 1.35], 0.045, 0.025, 4, 0x4b693c)
      if (i % 2 === 0) addTube(pb, [rx * 1.28, h - 0.35, rz * 1.28], [rx * 1.34, h - 0.05, rz * 1.34], 0.09, 0.09, 5, 0x4f3224)
    }
    return pb.build()
  }

  // Gnarled deadwood marsh snag prototype
  const buildSnag = () => {
    const pb = new ProtoBuilder()
    addTube(pb, [0, -0.8, 0], [0.4, 5.2, 0.2], 0.55, 0.22, 6, 0x7b756b)
    addTube(pb, [0.25, 3.2, 0.1], [2.2, 5.6, 0.9], 0.2, 0.07, 5, 0x878177)
    addTube(pb, [0.3, 4.1, 0.15], [-1.6, 6.4, -0.8], 0.18, 0.06, 5, 0x807a70)
    return pb.build()
  }

  // 1. Start Vista: atmospheric stilt house with warm porch lantern framed by cypresses
  const vHouse = findStartVista([62, 110], [22, 42], 10, { minEdge: 17, maxSlope: 4.5 })
  if (vHouse) {
    register(vHouse.x, vHouse.z, 13)
    addStiltHouse(vHouse.x, vHouse.minY, vHouse.maxY, vHouse.z, vHouse.yaw, true, 19)
  }

  // 2. Wooden Stilt Houses & Bayou Hamlets
  const houses = scatterAlong(roundCount(10, stageScale, 6, 15), 22, 62, 9.5, { minEdge: 17, maxSlope: 5.2, pad: 6, triesPerSlot: 20 })
  for (let i = 0; i < houses.length; i++) {
    const h = houses[i]
    addStiltHouse(h.x, h.minY, h.maxY, h.z, h.faceRoadYaw + rand(-0.4, 0.4), i % 3 === 0, 100 + i * 19)
  }

  // 3. Sunken Reflective Wetland Pools in flatter low-lying flanks
  const pools = scatterAlong(roundCount(16, stageScale, 10, 26), 22, 95, 13, { minEdge: 16.5, maxSlope: 3.4, pad: 4 })
  for (let i = 0; i < pools.length; i++) {
    const p = pools[i]
    addMarshPool(p.x, p.minY, p.z, rand(10, 19), rand(7, 15), rand(0, TAU), 300 + i * 17)
  }

  // 4. Bilingual weathered marsh pier signposts
  const plaqueTex = makePlaqueTex(tex, [
    { bg: '#2b3e3a', border: '#a89578', fg: '#f6eedc', sub: '#c9d7c5', zh: '云泽木屋', en: 'SUNKEN CYPRESS MARSH' },
    { bg: '#3c3429', border: '#8da382', fg: '#fff3d8', sub: '#cdd6be', zh: '湿地栈桥', en: 'WETLAND STILT VILLAGE' },
  ])
  if (plaqueTex) {
    const signs = scatterAlong(roundCount(4, stageScale, 3, 6), 17, 23, 2.2, { minEdge: 15.5, maxSlope: 3, pad: 4 })
    for (let i = 0; i < signs.length; i++) {
      const s = signs[i], y = s.minY
      addLocalBox(woodB, s.x, y, s.z, s.faceRoadYaw, -1.6, 1.3, 0, 0.2, 3.2, 0.2, 0x4b3c30)
      addLocalBox(woodB, s.x, y, s.z, s.faceRoadYaw, 1.6, 1.3, 0, 0.2, 3.2, 0.2, 0x4b3c30)
      addLocalBox(woodB, s.x, y, s.z, s.faceRoadYaw, 0, 2.25, -0.05, 3.6, 0.98, 0.14, 0x3b2f26)
      addLocalBox(glowB, s.x, y, s.z, s.faceRoadYaw, 0, 2.95, 0.12, 0.34, 0.34, 0.34, 0xffca6b)
      const v0 = i % 2 === 0 ? 0.5 : 0.0
      addLocalPanel(signB, s.x, y, s.z, s.faceRoadYaw, 0, 2.25, 0.06, 3.4, 0.86, 0, v0, 1, v0 + 0.5, 0xffffff, 0, true)
    }
  }

  // 5. Dense Bald Cypress Groves, Reeds & Deadwood Snags
  const cyA = [], cyB = [], reeds = [], snags = []
  const cyTints = [0xffffff, 0xeef5e6, 0xe0ebd8, 0xf2f0dc]
  const groveCenters = scatterAlong(roundCount(95, stageScale, 55, 145), 17, 92, 3.2, { minEdge: 15.2, biasNear: true, register: false })
  for (let i = 0; i < groveCenters.length; i++) {
    const g = groveCenters[i]
    const n = 2 + floor(rnd() * 4)
    for (let k = 0; k < n; k++) {
      const cx = g.x + rand(-9, 9), cz = g.z + rand(-9, 9)
      const hit = checkSpot(cx, cz, 2.0, { minEdge: 15.0, pad: 0.8 })
      if (!hit) continue
      const sc = rand(0.72, 1.55)
      ;(rnd() < 0.7 ? cyA : cyB).push({ x: hit.x, y: hit.y - 0.15, z: hit.z, ry: rand(0, TAU), sx: sc, sy: sc * rand(0.85, 1.25), sz: sc, tint: pick(cyTints) })
      if (rnd() < 0.85) {
        const rx = hit.x + rand(-4.5, 4.5), rz = hit.z + rand(-4.5, 4.5)
        if (roadDist(rx, rz) >= 15.0) {
          const rs = rand(0.85, 1.7)
          reeds.push({ x: rx, y: groundY(rx, rz) - 0.1, z: rz, ry: rand(0, TAU), sx: rs, sy: rs, sz: rs })
        }
      }
    }
    if (rnd() < 0.25 && roadDist(g.x, g.z) >= 19.0) {
      const ss = rand(0.8, 1.5)
      snags.push({ x: g.x, y: groundY(g.x, g.z) - 0.2, z: g.z, ry: rand(0, TAU), sx: ss, sy: ss, sz: ss })
    }
  }

  const woodMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.88, metalness: 0.04, envMapIntensity: 0.42 })
  const waterMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.12, metalness: 0.28, envMapIntensity: 0.85 })
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true })

  woodB.flush(group, woodMat, true, true)
  waterB.flush(group, waterMat, false, true)
  glowB.flush(group, glowMat, false, false)
  if (plaqueTex) signB.flush(group, new T.MeshStandardMaterial({ map: plaqueTex, roughness: 0.72 }), false, false)

  addInstanced(group, buildCypress(true), woodMat, cyA, true, false)
  addInstanced(group, buildCypress(false), woodMat, cyB, true, false)
  addInstanced(group, buildReeds(), woodMat, reeds, false, false)
  addInstanced(group, buildSnag(), woodMat, snags, true, false)
}

// ---------------------------------------------------------------------------
// BIOME 3: MAPLE — Crimson Maple Valley & Vermilion Temple Bridge Architecture
// ---------------------------------------------------------------------------
function buildMaple(env) {
  const { group, rnd, rand, pick, stageScale, findStartVista, scatterAlong, checkSpot, checkSpan, register, groundY, roadDist, tex } = env
  const archB = new SpatialBatch(300)
  const waterB = new SpatialBatch(300)
  const glowB = new SpatialBatch(280)
  const signB = new SpatialBatch(320, true)

  const VERMILION = 0xc32d23
  const SLATE = 0x2c343e
  const STONE = 0x827f77
  const GOLD = 0xe5b84b

  // Iconic vermilion arched temple bridge spanning a flanking creek/ravine (clear of road!)
  function addTempleBridge(cx, minY, maxY, cz, yaw, span, width, seed) {
    const b = archB._bucket(cx, cz)
    const cY = cos(yaw), sY = sin(yaw)
    const base = minY + 0.6
    const rise = rand(3.2, 4.6)
    const pt = (lx, ly, lz) => [cx + lx * cY + lz * sY, base + ly, cz - lx * sY + lz * cY]

    // Recessed creek stream pool beneath bridge arch
    addPrism(waterB, cx, minY - 0.18, cz, span * 0.34, width * 2.1, span * 0.34, width * 2.1, 0.25, 8, 0x295663, yaw, 1, true, false, 0.15, seed)

    // Stone masonry abutments at both ends, grounded deep into terrain
    for (const end of [-1, 1]) {
      addLocalBox(archB, cx, minY - 5, cz, yaw, end * (span * 0.5 + 1.6), 3.1, 0, 3.4, 6.6, width + 1.4, STONE)
      addLocalBox(archB, cx, base + 0.4, cz, yaw, end * (span * 0.5 + 1.6), 0.1, 0, 3.6, 0.35, width + 1.7, 0x99958b)
    }

    // Cambered arched timber deck + twin crimson structural arch ribs + balustrades
    const segs = 12, hw = width * 0.5
    for (let i = 0; i < segs; i++) {
      const f0 = i / segs, f1 = (i + 1) / segs
      const u0 = (f0 - 0.5) * 2, u1 = (f1 - 0.5) * 2
      const x0 = u0 * span * 0.5, x1 = u1 * span * 0.5
      const y0 = rise * (1 - u0 * u0), y1 = rise * (1 - u1 * u1)
      // Deck plank top & underside
      const dTop = toRGB(0x6e4e39, 0.94 + (i % 2) * 0.08)
      const dRib = toRGB(VERMILION, 0.96)
      archB.quad(b, pt(x0, y0, hw), pt(x1, y1, hw), pt(x1, y1, -hw), pt(x0, y0, -hw), dTop)
      // Crimson side fascia beams & curved arch underside ribs
      for (const side of [-1, 1]) {
        const zOut = side * (hw + 0.18), zIn = side * (hw - 0.16)
        const ribY0 = y0 - 0.65 - 0.55 * u0 * u0, ribY1 = y1 - 0.65 - 0.55 * u1 * u1
        if (side > 0) {
          archB.quad(b, pt(x0, ribY0, zOut), pt(x1, ribY1, zOut), pt(x1, y1 + 0.15, zOut), pt(x0, y0 + 0.15, zOut), dRib)
        } else {
          archB.quad(b, pt(x1, ribY1, zOut), pt(x0, ribY0, zOut), pt(x0, y0 + 0.15, zOut), pt(x1, y1 + 0.15, zOut), dRib)
        }
        // Top vermilion handrail & middle rail
        addTube(archB, pt(x0, y0 + 1.25, zIn), pt(x1, y1 + 1.25, zIn), 0.11, 0.11, 5, VERMILION)
        addTube(archB, pt(x0, y0 + 0.68, zIn), pt(x1, y1 + 0.68, zIn), 0.07, 0.07, 4, VERMILION)
      }
      // Vertical vermilion balustrade posts with golden giboshi finials
      if (i % 2 === 0 || i === segs - 1) {
        const px = i === segs - 1 ? x1 : x0, py = i === segs - 1 ? y1 : y0
        for (const side of [-1, 1]) {
          const pBase = pt(px, py, side * (hw - 0.16))
          addPrism(archB, pBase[0], pBase[1], pBase[2], 0.14, 0.14, 0.13, 0.13, 1.42, 6, VERMILION)
          addBlob(archB, pBase[0], pBase[1] + 1.54, pBase[2], 0.18, 0.22, 0.18, GOLD, 0, 0.06, i + 7)
        }
      }
    }
    // Pair of stone entrance lanterns flanking the bridge ends
    for (const end of [-1, 1]) {
      const lx = end * (span * 0.5 + 3.4)
      for (const side of [-1, 1]) {
        const lp = pt(lx, 0, side * (hw + 1.2))
        const ly = groundY(lp[0], lp[2])
        addStoneLantern(archB, glowB, lp[0], ly, lp[2], yaw)
      }
    }
  }

  // Traditional hillside autumn temple pavilion with swept slate roof, plaster wall & vermilion columns
  function addTempleHall(cx, minY, maxY, cz, yaw) {
    const platY = maxY + 0.4
    const plinthH = platY - (minY - 5.5)
    addLocalBox(archB, cx, minY - 5.5, cz, yaw, 0, plinthH * 0.5, 0, 12.6, plinthH, 9.8, STONE)
    addLocalBox(archB, cx, platY, cz, yaw, 0, 0.15, 0, 12.2, 0.3, 9.4, 0x9b978d)
    // Cream plaster sanctuary core + timber lattice doors
    addLocalBox(archB, cx, platY + 0.3, cz, yaw, 0, 2.1, -0.4, 8.8, 4.2, 6.2, 0xf2e6cf)
    addLocalBox(archB, cx, platY + 0.3, cz, yaw, 0, 1.8, 2.75, 3.0, 3.0, 0.16, 0x4c3124)
    addLocalBox(glowB, cx, platY + 0.3, cz, yaw, 0, 1.9, 2.86, 2.4, 2.3, 0.06, 0xffd27a)
    // Vermilion front colonnade & balcony rail
    for (const lx of [-4.8, -2.4, 2.4, 4.8]) {
      addLocalBox(archB, cx, platY + 0.3, cz, yaw, lx, 2.2, 3.6, 0.34, 4.4, 0.34, VERMILION)
    }
    addLocalBox(archB, cx, platY + 0.3, cz, yaw, 0, 4.25, 3.6, 10.6, 0.32, 0.36, VERMILION)
    // Swept double-tier slate hip roof with upturned eaves & golden ridge finials
    addCurvedRoof(archB, cx, platY + 4.5, cz, 14.4, 11.4, 5.2, 2.8, 3.4, yaw, SLATE, 0x613426, 0.24)
    addLocalBox(archB, cx, platY + 7.9, cz, yaw, 0, 0.22, 0, 5.8, 0.45, 0.48, 0x3b4450)
    for (const ex of [-2.9, 2.9]) addLocalBox(archB, cx, platY + 8.15, cz, yaw, ex, 0.25, 0, 0.45, 0.55, 0.45, GOLD)
    // Entrance Torii gate standing slightly in front
    const tx = cx + sin(yaw) * 8.4, tz = cz + cos(yaw) * 8.4
    if (roadDist(tx, tz) >= 16.0) addTorii(archB, tx, groundY(tx, tz), tz, yaw, 5.2, 5.4, VERMILION, SLATE)
  }

  // Spreading tiered Japanese Crimson Maple prototype (3-4 horizontal layered canopies)
  const buildMapleTree = (palette) => {
    const pb = new ProtoBuilder()
    addTube(pb, [0, -0.7, 0], [0.22, 3.6, 0.1], 0.38, 0.22, 6, 0x4b352c)
    addTube(pb, [0.15, 2.6, 0.08], [1.9, 4.8, 0.9], 0.18, 0.09, 5, 0x4b352c)
    addTube(pb, [0.18, 2.9, 0.05], [-1.7, 5.1, -0.7], 0.17, 0.09, 5, 0x4b352c)
    addTube(pb, [0.2, 3.2, 0.1], [-0.4, 5.5, 1.5], 0.15, 0.08, 5, 0x4b352c)
    addBlob(pb, 0.1, 6.2, 0.1, 3.2, 1.45, 3.0, palette[0], 0.2, 0.2, 5)
    addBlob(pb, 2.2, 5.0, 1.0, 2.4, 1.1, 2.3, palette[1], 1.1, 0.2, 11)
    addBlob(pb, -1.9, 5.2, -0.8, 2.5, 1.15, 2.2, palette[2], 2.1, 0.2, 17)
    addBlob(pb, -0.4, 5.5, 1.6, 1.9, 0.95, 1.9, palette[0], 0.8, 0.2, 23)
    return pb.build()
  }

  // Tall contrasting deep-green cedar conifer prototype
  const buildCedar = () => {
    const pb = new ProtoBuilder()
    addPrism(pb, 0, -0.8, 0, 0.34, 0.34, 0.16, 0.16, 5.5, 6, 0x463228)
    addPrism(pb, 0, 3.2, 0, 2.5, 2.5, 0.7, 0.7, 4.8, 7, 0x244735, 0.1, 1, false, false, 0.14, 3)
    addPrism(pb, 0, 6.4, 0, 2.0, 2.0, 0.45, 0.45, 4.5, 7, 0x2b523d, 0.6, 1, false, false, 0.14, 9)
    addPrism(pb, 0, 9.6, 0, 1.35, 1.35, 0, 0, 3.8, 6, 0x335d44, 1.1, 1, false, false, 0.12, 15)
    return pb.build()
  }

  // 1. Opening Vista: grand vermilion temple bridge & hillside autumn shrine
  const vBridge = findStartVista([58, 108], [22, 46], 11, { minEdge: 17, maxSlope: 5.5 })
  if (vBridge) {
    register(vBridge.x, vBridge.z, 14)
    addTempleBridge(vBridge.x, vBridge.minY, vBridge.maxY, vBridge.z, vBridge.yaw + 0.45, rand(16, 20), 4.0, 17)
  }
  const vHall = findStartVista([105, 165], [34, 72], 12, { minEdge: 20, maxSlope: 7.5 })
  if (vHall) {
    register(vHall.x, vHall.z, 15)
    addTempleHall(vHall.x, vHall.minY, vHall.maxY, vHall.z, vHall.yaw)
  }

  // 2. Vermilion Temple Bridges flanking scenic bends & ravines
  const bridges = scatterAlong(roundCount(6, stageScale, 4, 9), 24, 58, 11, { minEdge: 16.5, maxSlope: 6.2, pad: 8, triesPerSlot: 20 })
  for (let i = 0; i < bridges.length; i++) {
    const br = bridges[i]
    const span = rand(15, 22)
    const bYaw = br.roadYaw + rand(-0.4, 0.4)
    const x0 = br.x - cos(bYaw) * span * 0.55, z0 = br.z + sin(bYaw) * span * 0.55
    const x1 = br.x + cos(bYaw) * span * 0.55, z1 = br.z - sin(bYaw) * span * 0.55
    if (checkSpan(x0, z0, x1, z1, 3.2, 15.5)) {
      addTempleBridge(br.x, br.minY, br.maxY, br.z, bYaw, span, rand(3.6, 4.4), 100 + i * 23)
    }
  }

  // 3. Hillside Temple Halls & Torii Gates
  const halls = scatterAlong(roundCount(6, stageScale, 4, 9), 30, 82, 11, { minEdge: 18, maxSlope: 8.0, pad: 10 })
  for (let i = 0; i < halls.length; i++) {
    const h = halls[i]
    addTempleHall(h.x, h.minY, h.maxY, h.z, h.faceRoadYaw)
  }

  // 4. Mossy Valley Escarpment Boulders & Distant Crimson Forested Hills
  const ridges = scatterAlong(roundCount(16, stageScale, 10, 26), 65, 195, 28, { minEdge: 26, pad: 12 })
  for (let i = 0; i < ridges.length; i++) {
    const r = ridges[i]
    addStratified(archB, r.x, r.minY - 10, r.z, [
      { y: 0, rx: rand(26, 44), rz: rand(20, 36), color: 0x6d685c, shadowColor: 0x4f4c45, noise: 0.18 },
      { y: rand(18, 32), rx: rand(18, 32), rz: rand(15, 26), color: 0xb83525, shadowColor: 0x89261c, noise: 0.2 },
      { y: rand(28, 46), rx: rand(10, 18), rz: rand(9, 15), color: 0xdf6a28, shadowColor: 0xa8471e, noise: 0.22 },
      { y: rand(34, 54), rx: 0.02, rz: 0.02, color: 0xea9a30, shadowColor: 0xb86d24, noise: 0.1 },
    ], 8, rand(0, TAU), 400 + i * 19)
  }

  // 5. Bilingual Temple Bridge Plaques + Stone Lantern Rows
  const plaqueTex = makePlaqueTex(tex, [
    { bg: '#6b1e19', border: '#e5b84b', fg: '#fff6e4', sub: '#f5d798', zh: '枫溪朱桥', en: 'CRIMSON MAPLE BRIDGE' },
    { bg: '#2c343e', border: '#d45a38', fg: '#fff6e4', sub: '#f3c196', zh: '红叶山寺', en: 'AUTUMN VALLEY SHRINE' },
  ])
  if (plaqueTex) {
    const signs = scatterAlong(roundCount(4, stageScale, 3, 6), 17, 23, 2.2, { minEdge: 15.5, maxSlope: 3, pad: 4 })
    for (let i = 0; i < signs.length; i++) {
      const s = signs[i], y = s.minY
      addLocalBox(archB, s.x, y, s.z, s.faceRoadYaw, -1.65, 1.35, 0, 0.2, 3.3, 0.2, VERMILION)
      addLocalBox(archB, s.x, y, s.z, s.faceRoadYaw, 1.65, 1.35, 0, 0.2, 3.3, 0.2, VERMILION)
      addLocalBox(archB, s.x, y, s.z, s.faceRoadYaw, 0, 2.35, -0.05, 3.6, 1.0, 0.14, 0x3b2822)
      addGableRoof(archB, s.x, y + 3.0, s.z, 4.3, 1.15, 0.65, s.faceRoadYaw, SLATE, 0x3b2822)
      const v0 = i % 2 === 0 ? 0.5 : 0.0
      addLocalPanel(signB, s.x, y, s.z, s.faceRoadYaw, 0, 2.35, 0.06, 3.4, 0.88, 0, v0, 1, v0 + 0.5, 0xffffff, 0, true)
    }
  }

  // Standalone roadside stone lanterns along scenic sweeps
  const lanternSpots = scatterAlong(roundCount(42, stageScale, 26, 68), 16.5, 24, 1.2, { minEdge: 15.2, register: false })
  for (let i = 0; i < lanternSpots.length; i++) {
    const l = lanternSpots[i]
    addStoneLantern(archB, glowB, l.x, l.y, l.z, l.faceRoadYaw)
  }

  // 6. Lush Crimson / Scarlet / Amber Maple Groves + Deep Cedar Accents
  const mapA = [], mapB = [], mapC = [], cedars = []
  const mTints = [0xffffff, 0xfdf0e4, 0xf7e3dc, 0xffeed2]
  const groves = scatterAlong(roundCount(110, stageScale, 65, 165), 17, 88, 3.0, { minEdge: 15.2, biasNear: true, register: false })
  for (let i = 0; i < groves.length; i++) {
    const g = groves[i]
    const n = 2 + floor(rnd() * 4)
    for (let k = 0; k < n; k++) {
      const mx = g.x + rand(-8.5, 8.5), mz = g.z + rand(-8.5, 8.5)
      const hit = checkSpot(mx, mz, 2.2, { minEdge: 15.0, pad: 0.7 })
      if (!hit) continue
      const sc = rand(0.75, 1.55)
      const item = { x: hit.x, y: hit.y - 0.15, z: hit.z, ry: rand(0, TAU), sx: sc, sy: sc * rand(0.85, 1.22), sz: sc, tint: pick(mTints) }
      const r = rnd()
      if (r < 0.36) mapA.push(item)
      else if (r < 0.66) mapB.push(item)
      else if (r < 0.84) mapC.push(item)
      else cedars.push({ ...item, sy: sc * rand(1.0, 1.45), tint: 0xffffff })
    }
  }

  const archMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.86, metalness: 0.05, envMapIntensity: 0.45 })
  const waterMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.15, metalness: 0.25, envMapIntensity: 0.85 })
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true })

  archB.flush(group, archMat, true, true)
  waterB.flush(group, waterMat, false, true)
  glowB.flush(group, glowMat, false, false)
  if (plaqueTex) signB.flush(group, new T.MeshStandardMaterial({ map: plaqueTex, roughness: 0.7 }), false, false)

  addInstanced(group, buildMapleTree([0xb82420, 0xd43825, 0x9e1f1c]), archMat, mapA, true, false)
  addInstanced(group, buildMapleTree([0xe05824, 0xee852a, 0xc73c22]), archMat, mapB, true, false)
  addInstanced(group, buildMapleTree([0xf0a630, 0xdf7625, 0xf3bc42]), archMat, mapC, true, false)
  addInstanced(group, buildCedar(), archMat, cedars, true, false)
}

// ---------------------------------------------------------------------------
// BIOME 4: SNOW — Alpine Snow Peaks, Timber Chalets & Mountain Chairlifts
// ---------------------------------------------------------------------------
function buildSnow(env) {
  const { group, rnd, rand, pick, stageScale, findStartVista, scatterAlong, checkSpot, checkSpan, register, groundY, roadDist, downhillSide, tex } = env
  const peakB = new SpatialBatch(360)
  const buildB = new SpatialBatch(280)
  const glowB = new SpatialBatch(280)
  const signB = new SpatialBatch(320, true)

  const SNOW = 0xf4f8ff
  const SNOW_SH = 0xc2d5ec
  const GRANITE = 0x5c6675
  const GRANITE_DK = 0x3e4754
  const STEEL = 0x5d6978
  const LIFT_RED = 0xd83a28

  // Dramatic Matterhorn-style jagged faceted alpine peak (snow sunlit faces + granite cliffs)
  function addAlpinePeak(cx, minY, cz, r, h, yaw, seed) {
    const base = minY - 18
    addStratified(peakB, cx, base, cz, [
      { y: 0, rx: r * 1.35, rz: r * 1.2, color: GRANITE, shadowColor: GRANITE_DK, noise: 0.2 },
      { y: 18 + h * 0.36, rx: r * 0.85, rz: r * 0.78, color: SNOW_SH, shadowColor: GRANITE, noise: 0.24 },
      { y: 18 + h * 0.7, rx: r * 0.44, rz: r * 0.38, color: SNOW, shadowColor: GRANITE_DK, ox: r * 0.08, oz: -r * 0.05, noise: 0.25 },
      { y: 18 + h, rx: 0.02, rz: 0.02, color: SNOW, shadowColor: SNOW_SH, ox: r * 0.14, oz: -r * 0.08, noise: 0.05 },
    ], 7, yaw, seed)
    // Secondary shoulder horn
    if (rnd() < 0.75) {
      const sa = yaw + rand(1.1, 2.3)
      const sx = cx + cos(sa) * r * 0.68, sz = cz - sin(sa) * r * 0.68
      const sr = r * rand(0.55, 0.74), sh = h * rand(0.58, 0.8)
      addStratified(peakB, sx, base, sz, [
        { y: 0, rx: sr * 1.28, rz: sr * 1.18, color: GRANITE, shadowColor: GRANITE_DK, noise: 0.2 },
        { y: 18 + sh * 0.42, rx: sr * 0.74, rz: sr * 0.68, color: SNOW_SH, shadowColor: GRANITE, noise: 0.22 },
        { y: 18 + sh, rx: 0.02, rz: 0.02, color: SNOW, shadowColor: SNOW_SH, noise: 0.05 },
      ], 6, yaw + 0.6, seed + 37)
    }
  }

  // Alpine timber ski chalet on stone masonry base with snow-laden roof, balcony, glowing windows & chimney
  function addChalet(cx, minY, maxY, cz, yaw, big) {
    const floorY = maxY + 0.3
    const baseH = floorY - (minY - 5.5)
    const w = big ? 11.4 : 8.2
    const d = big ? 9.0 : 6.8
    // Heavy stone masonry ground floor extending deep into mountain slope
    addLocalBox(buildB, cx, minY - 5.5, cz, yaw, 0, baseH * 0.5 + 1.1, 0, w, baseH + 2.2, d, 0xc9c6be)
    // Honey-larch timber upper floor
    const uY = floorY + 2.2
    const uH = big ? 3.5 : 3.0
    addLocalBox(buildB, cx, uY, cz, yaw, 0, uH * 0.5, 0, w * 0.96, uH, d * 0.96, 0x8f5b37)
    // Overhanging wooden alpine balcony + railing
    addLocalBox(buildB, cx, uY, cz, yaw, 0, 0.12, d * 0.48 + 0.95, w * 0.94, 0.24, 1.9, 0x674027)
    addLocalBox(buildB, cx, uY, cz, yaw, 0, 0.95, d * 0.48 + 1.82, w * 0.94, 0.24, 0.14, 0x7c4f30)
    for (let k = -3; k <= 3; k++) {
      addLocalBox(buildB, cx, uY, cz, yaw, k * (w * 0.14), 0.56, d * 0.48 + 1.82, 0.12, 0.88, 0.12, 0x5c3923)
    }
    // Steep snow-blanketed gabled roof with generous Alpine overhang
    addGableRoof(buildB, cx, uY + uH, cz, w + 2.8, d + 3.2, big ? 4.2 : 3.2, yaw, 0x3b4450, 0x7a4c2e, SNOW)
    // Stone chimney + stylized warm hearth smoke puffs
    const chX = -w * 0.26, chZ = -d * 0.12
    addLocalBox(buildB, cx, uY + uH + 1.2, cz, yaw, chX, 1.5, chZ, 1.15, 3.6, 1.15, 0x868a91)
    addLocalBox(buildB, cx, uY + uH + 3.1, cz, yaw, chX, 0, chZ, 1.4, 0.35, 1.4, SNOW)
    // Warm amber glowing alpine windows (ground + balcony + gable attic)
    const wxList = big ? [-3.4, -1.1, 1.1, 3.4] : [-2.1, 0, 2.1]
    for (const wx of wxList) {
      addLocalBox(glowB, cx, floorY + 1.15, cz, yaw, wx, 0, d * 0.5 + 0.05, 1.2, 1.15, 0.06, 0xffcc6b)
      addLocalBox(glowB, cx, uY + 1.65, cz, yaw, wx, 0, d * 0.48 + 0.05, 1.25, 1.35, 0.06, 0xffd57c)
    }
    for (const side of [-1, 1]) {
      for (const wz of [-d * 0.22, d * 0.22]) {
        addLocalBox(glowB, cx, uY + 1.6, cz, yaw, side * (w * 0.48 + 0.05), 0, wz, 0.06, 1.25, 1.25, 0xffc864)
      }
    }
    addLocalBox(glowB, cx, uY + uH + 1.3, cz, yaw, 0, 0, d * 0.46 + 1.32, 1.4, 1.2, 0.06, 0xffd986)
  }

  // Multi-tower alpine chairlift climbing an uphill flanking slope (never crossing road!)
  function addChairlift(x0, z0, dirX, dirZ, nTowers, spanStep) {
    const yaw = atan2(-dirX, -dirZ)
    const perpX = -dirZ, perpZ = dirX
    const pts = []
    for (let i = 0; i < nTowers; i++) {
      const tx = x0 + dirX * i * spanStep
      const tz = z0 + dirZ * i * spanStep
      const ty = groundY(tx, tz)
      const th = i === 0 ? 7.5 : i === nTowers - 1 ? 8.2 : rand(10.5, 13.5)
      pts.push({ x: tx, z: tz, y: ty, topY: ty + th })
    }
    // Lower lift drive station house & colorful red bullwheel housing
    const st = pts[0]
    addLocalBox(buildB, st.x, st.y - 2, st.z, yaw, 0, 2.2, 0, 5.2, 5.2, 6.0, 0x455160)
    addLocalBox(buildB, st.x, st.y + 3.4, st.z, yaw, 0, 0, 0, 5.8, 0.65, 6.6, SNOW)
    addLocalBox(buildB, st.x, st.y + 4.8, st.z, yaw, 0, 0, -1.6, 5.4, 1.4, 2.6, LIFT_RED)
    addLocalBox(glowB, st.x, st.y + 1.8, st.z, yaw, 0, 0, 3.05, 2.6, 1.2, 0.08, 0xffd67a)

    // Steel lattice portal towers + cross-arms + overhead haul cables + dangling ski chairs
    const armHalf = 2.6
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]
      // Tapered concrete footing + twin steel pylon mast
      addPrism(buildB, p.x, p.y - 2.5, p.z, 1.1, 1.1, 0.72, 0.72, 3.5, 4, 0x9aa2ac, yaw + PI * 0.25)
      addPrism(buildB, p.x, p.y + 0.8, p.z, 0.45, 0.45, 0.28, 0.28, p.topY - p.y - 0.8, 6, STEEL, yaw)
      // Crossbeam & sheave wheel clusters
      addTube(buildB,
        [p.x - perpX * armHalf, p.topY, p.z - perpZ * armHalf],
        [p.x + perpX * armHalf, p.topY, p.z + perpZ * armHalf],
        0.22, 0.22, 5, STEEL)
      for (const s of [-1, 1]) {
        const ax = p.x + perpX * armHalf * s, az = p.z + perpZ * armHalf * s
        addBox(buildB, ax, p.topY - 0.15, az, 0.32, 0.6, 1.8, LIFT_RED, yaw)
      }
      // Tensioned dual steel cables + suspended ski chairs along each span
      if (i < pts.length - 1) {
        const q = pts[i + 1]
        for (const s of [-1, 1]) {
          const pA = [p.x + perpX * armHalf * s, p.topY - 0.1, p.z + perpZ * armHalf * s]
          const pB = [q.x + perpX * armHalf * s, q.topY - 0.1, q.z + perpZ * armHalf * s]
          // Split cable into 3 catenary-sagging segments
          let prev = pA
          for (let seg = 1; seg <= 3; seg++) {
            const f = seg / 3
            const sag = 1.6 * sin(f * PI)
            const cur = [lerp(pA[0], pB[0], f), lerp(pA[1], pB[1], f) - sag, lerp(pA[2], pB[2], f)]
            addTube(buildB, prev, cur, 0.065, 0.065, 4, 0x262d36)
            prev = cur
          }
          // 2 hanging ski chairs per cable span
          for (const cf of [0.32, 0.7]) {
            const sag = 1.6 * sin(cf * PI)
            const cx = lerp(pA[0], pB[0], cf), cy = lerp(pA[1], pB[1], cf) - sag, cz = lerp(pA[2], pB[2], cf)
            const chairCol = (i + (s > 0 ? 1 : 0)) % 2 === 0 ? LIFT_RED : 0xedb328
            addTube(buildB, [cx, cy, cz], [cx, cy - 2.1, cz], 0.055, 0.055, 4, 0x2f3640)
            addBox(buildB, cx, cy - 2.25, cz, 1.75, 0.2, 0.72, chairCol, yaw)
            addBox(buildB, cx, cy - 1.75, cz - dirZ * 0.28 * s, 1.75, 0.85, 0.16, chairCol, yaw)
          }
        }
      }
    }
  }

  // Snow-laden alpine spruce prototype
  const buildSnowSpruce = () => {
    const pb = new ProtoBuilder()
    addPrism(pb, 0, -0.7, 0, 0.3, 0.3, 0.14, 0.14, 3.6, 6, 0x4b3629)
    const tiers = [
      { y: 2.0, r: 2.35, h: 3.6, c: 0x224441 },
      { y: 4.5, r: 1.9, h: 3.3, c: 0x294f4a },
      { y: 6.9, r: 1.38, h: 3.0, c: 0x2f5a53 },
      { y: 9.0, r: 0.88, h: 2.4, c: 0x35645c },
    ]
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i]
      addPrism(pb, 0, t.y, 0, t.r, t.r, 0.12, 0.12, t.h, 6, t.c, i * 0.52, 1, false, false, 0.12, i + 3)
      // Thick crisp snow cap perched over upper half of each bough cone
      addPrism(pb, 0, t.y + t.h * 0.36, 0, t.r * 0.74, t.r * 0.74, 0.04, 0.04, t.h * 0.7, 6, SNOW, i * 0.52, 1, false, false, 0.12, i + 19)
    }
    return pb.build()
  }

  // Timber alpine snow-drift fence prototype
  const buildSnowFence = () => {
    const pb = new ProtoBuilder()
    for (const x of [-1.8, 0, 1.8]) {
      addBox(pb, x, 0.9, 0, 0.14, 2.1, 0.14, 0x5c422e, 0, 0.18, 0)
      addBox(pb, x, 0.65, -0.55, 0.12, 1.5, 0.12, 0x543c29, 0, -0.5, 0)
    }
    for (const y of [0.55, 1.0, 1.45, 1.85]) addBox(pb, 0, y, 0.08, 4.3, 0.18, 0.08, 0x866142, 0, 0.18, 0)
    return pb.build()
  }

  // 1. Start Vista: dramatic alpine snow peak + warm glowing ski chalet
  const vPeak = findStartVista([140, 235], [40, 110], 45, { minEdge: 35 })
  if (vPeak) {
    register(vPeak.x, vPeak.z, 46)
    addAlpinePeak(vPeak.x, vPeak.minY, vPeak.z, rand(42, 58), rand(85, 125), rand(0, TAU), 13)
  }
  const vChalet = findStartVista([62, 108], [24, 46], 11, { minEdge: 17.5, maxSlope: 6.8 })
  if (vChalet) {
    register(vChalet.x, vChalet.z, 14)
    addChalet(vChalet.x, vChalet.minY, vChalet.maxY, vChalet.z, vChalet.yaw, true)
  }

  // 2. Monumental Jagged Alpine Peaks ringing the horizon
  const peaks = scatterAlong(roundCount(16, stageScale, 10, 24), 90, 270, 42, { minEdge: 32, pad: 18 })
  for (let i = 0; i < peaks.length; i++) {
    const p = peaks[i]
    addAlpinePeak(p.x, p.minY, p.z, rand(36, 62), rand(70, 138), rand(0, TAU), 100 + i * 29)
  }

  // 3. Alpine Ski Chalets & Mountain Lodges
  const chalets = scatterAlong(roundCount(7, stageScale, 5, 11), 24, 62, 10.5, { minEdge: 17.5, maxSlope: 7.5, pad: 8, triesPerSlot: 18 })
  for (let i = 0; i < chalets.length; i++) {
    const c = chalets[i]
    addChalet(c.x, c.minY, c.maxY, c.z, c.faceRoadYaw + rand(-0.35, 0.35), i % 2 === 0)
  }

  // 4. Multi-Tower Chairlift Lines climbing uphill flanks (strictly clear of road!)
  const uphillSide = -downhillSide
  const liftStarts = scatterAlong(roundCount(5, stageScale, 3, 7), 23, 38, 6.5, { side: uphillSide, minEdge: 17.5, pad: 12, triesPerSlot: 18 })
  for (let i = 0; i < liftStarts.length; i++) {
    const ls = liftStarts[i]
    // Aim away from the road & slightly uphill
    const outX = -cos(ls.roadYaw) * ls.side, outZ = sin(ls.roadYaw) * ls.side
    const ang = atan2(outZ, outX) + rand(-0.4, 0.4)
    const dx = cos(ang), dz = sin(ang)
    const nTowers = 4, spanStep = 28
    const endX = ls.x + dx * (nTowers - 1) * spanStep, endZ = ls.z + dz * (nTowers - 1) * spanStep
    if (checkSpan(ls.x, ls.z, endX, endZ, 4.5, 16.5)) {
      addChairlift(ls.x, ls.z, dx, dz, nTowers, spanStep)
      for (let k = 1; k < nTowers; k++) register(ls.x + dx * k * spanStep, ls.z + dz * k * spanStep, 6)
    }
  }

  // 5. Bilingual Alpine Lift & Pass Trailboards
  const plaqueTex = makePlaqueTex(tex, [
    { bg: '#203852', border: '#f4f8ff', fg: '#ffffff', sub: '#b9daf8', zh: '雪岭索道', en: 'ALPINE CHAIRLIFT · 2480M' },
    { bg: '#6e3a24', border: '#f2d396', fg: '#fff8ec', sub: '#f4d9a6', zh: '阿尔卑斯木屋', en: 'HIGHLAND SKI CHALET' },
  ])
  if (plaqueTex) {
    const signs = scatterAlong(roundCount(4, stageScale, 3, 6), 17, 23, 2.2, { minEdge: 15.5, maxSlope: 3.5, pad: 4 })
    for (let i = 0; i < signs.length; i++) {
      const s = signs[i], y = s.minY
      addLocalBox(buildB, s.x, y, s.z, s.faceRoadYaw, -1.65, 1.35, 0, 0.2, 3.3, 0.2, 0x5c3e29)
      addLocalBox(buildB, s.x, y, s.z, s.faceRoadYaw, 1.65, 1.35, 0, 0.2, 3.3, 0.2, 0x5c3e29)
      addLocalBox(buildB, s.x, y, s.z, s.faceRoadYaw, 0, 2.3, -0.05, 3.6, 1.0, 0.14, 0x3b2c22)
      addLocalBox(buildB, s.x, y, s.z, s.faceRoadYaw, 0, 2.9, 0, 3.9, 0.26, 0.42, SNOW)
      const v0 = i % 2 === 0 ? 0.5 : 0.0
      addLocalPanel(signB, s.x, y, s.z, s.faceRoadYaw, 0, 2.3, 0.06, 3.4, 0.88, 0, v0, 1, v0 + 0.5, 0xffffff, 0, true)
    }
  }

  // 6. Snow-Laden Alpine Spruces & Slatted Timber Snow Fences
  const spruces = [], fences = []
  const spruceTints = [0xffffff, 0xf2f7ff, 0xe8f0fb]
  const groves = scatterAlong(roundCount(95, stageScale, 55, 140), 17, 86, 2.8, { minEdge: 15.2, biasNear: true, register: false })
  for (let i = 0; i < groves.length; i++) {
    const g = groves[i]
    const n = 2 + floor(rnd() * 4)
    for (let k = 0; k < n; k++) {
      const tx = g.x + rand(-8, 8), tz = g.z + rand(-8, 8)
      const hit = checkSpot(tx, tz, 1.8, { minEdge: 15.0, pad: 0.7 })
      if (!hit) continue
      const sc = rand(0.75, 1.55)
      spruces.push({ x: hit.x, y: hit.y - 0.15, z: hit.z, ry: rand(0, TAU), sx: sc, sy: sc * rand(0.9, 1.3), sz: sc, tint: pick(spruceTints) })
    }
  }
  const fenceRuns = scatterAlong(roundCount(16, stageScale, 10, 24), 17, 25, 2.5, { minEdge: 15.4, maxSlope: 4.5, register: false })
  for (let i = 0; i < fenceRuns.length; i++) {
    const f = fenceRuns[i]
    const fx = -sin(f.roadYaw), fz = -cos(f.roadYaw)
    for (let k = -1; k <= 1; k++) {
      const px = f.x + fx * k * 4.5, pz = f.z + fz * k * 4.5
      if (roadDist(px, pz) >= 15.2) {
        fences.push({ x: px, y: groundY(px, pz) - 0.1, z: pz, ry: f.faceRoadYaw, sx: 1, sy: 1, sz: 1 })
      }
    }
  }

  const peakMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0.03, envMapIntensity: 0.5 })
  const buildMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0.08, envMapIntensity: 0.48 })
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true })

  peakB.flush(group, peakMat, false, true)
  buildB.flush(group, buildMat, true, true)
  glowB.flush(group, glowMat, false, false)
  if (plaqueTex) signB.flush(group, new T.MeshStandardMaterial({ map: plaqueTex, roughness: 0.65 }), false, false)

  addInstanced(group, buildSnowSpruce(), buildMat, spruces, true, false)
  addInstanced(group, buildSnowFence(), buildMat, fences, true, false)
}

// ---------------------------------------------------------------------------
// BIOME 5: RAIN — Rainy Midnight City Skyscrapers, Elevated Viaducts & Neon Signs
// ---------------------------------------------------------------------------
function buildRainCity(env) {
  const { group, rnd, rand, pick, stageScale, findStartVista, scatterAlong, checkSpot, checkSpan, register, groundY, roadDist, tex } = env
  const structB = new SpatialBatch(320)
  const glowB = new SpatialBatch(320)
  const winB = new SpatialBatch(320, true)
  const neonB = new SpatialBatch(300, true)

  const NEON_COLORS = [0x2ce8ff, 0xff3b7f, 0xff9a2e, 0x3bf0a8, 0x8d6eff, 0xffe45c]
  const NEON_SIGNS = [
    { bg: '#0c1828', glow: '#2ce8ff', accent: '#ff3b7f', sub: '#9bf3ff', zh: '夜雨高速', en: 'MIDNIGHT EXPRESS' },
    { bg: '#1d0d1c', glow: '#ff3b7f', accent: '#2ce8ff', sub: '#ffb0cc', zh: '霓虹车库', en: 'NEON GARAGE 24H' },
    { bg: '#0d1c22', glow: '#3bf0a8', accent: '#ffaa33', sub: '#a9fce0', zh: '湾岸赛段', en: 'BAYSIDE RALLY' },
    { bg: '#22140c', glow: '#ff9a2e', accent: '#ff425b', sub: '#ffd59e', zh: '深夜拉面', en: 'MIDNIGHT RAMEN' },
    { bg: '#121329', glow: '#8d6eff', accent: '#2ce8ff', sub: '#ccc2ff', zh: '港城大厦', en: 'HARBOR TOWER' },
    { bg: '#1b170b', glow: '#ffe04d', accent: '#2ce8ff', sub: '#fff1a6', zh: '极速咖啡', en: 'TURBO COFFEE' },
    { bg: '#1c0c14', glow: '#ff4d6d', accent: '#ffe04d', sub: '#ffb5c4', zh: '都市快线', en: 'METRO SKYWAY' },
    { bg: '#0b1a24', glow: '#38d8ff', accent: '#3bf0a8', sub: '#b2eeff', zh: '星光广场', en: 'STARLIGHT PLAZA' },
  ]
  const neonTex = makeNeonAtlas(tex, NEON_SIGNS)
  const winTex = makeSkyscraperWindowTex(tex, rnd)

  function neonUV(idx) {
    const cols = 2, rows = ceil(NEON_SIGNS.length / 2)
    const c = idx % cols, r = floor(idx / cols)
    const u0 = c / cols + 0.008, u1 = (c + 1) / cols - 0.008
    const v1 = 1 - r / rows - 0.008, v0 = 1 - (r + 1) / rows + 0.008
    return [u0, v0, u1, v1]
  }

  // Sculpted skyscraper with podium, setbacks, textured lit-window facades, crown neon & aviation beacon
  function addSkyscraper(cx, minY, cz, w, d, h, yaw, style, withNeon, seed) {
    const baseY = minY - 10
    const totH = h + 10
    const bodyHex = pick([0x1d2534, 0x242c3b, 0x192130, 0x28303e])
    const trimHex = pick([0x2d384c, 0x354156, 0x263142])
    const neonCol = NEON_COLORS[seed % NEON_COLORS.length]

    // Grounded concrete podium base
    const podH = min(14, h * 0.22)
    addLocalBox(structB, cx, baseY, cz, yaw, 0, (podH + 10) * 0.5, 0, w * 1.12, podH + 10, d * 1.12, 0x1b212c)
    // Illuminated warm street-level storefront band
    addLocalBox(glowB, cx, minY + 2.2, cz, yaw, 0, 0, d * 0.56 + 0.08, w * 0.86, 2.2, 0.1, pick([0xffc66e, 0x8be4ff, 0xffe49e]))

    // Main shaft
    const shaftW = w, shaftD = d
    const midH = style === 0 ? h * 0.68 : style === 1 ? h * 0.82 : h * 0.92
    addLocalBox(structB, cx, minY + podH * 0.5, cz, yaw, 0, midH * 0.5, 0, shaftW, midH, shaftD, bodyHex)

    // Luminous textured window panels wrapped cleanly around all 4 facades
    if (winTex) {
      const uRepW = max(1, Math.round(shaftW / 7)), uRepD = max(1, Math.round(shaftD / 7)), vRep = max(1, Math.round(midH / 12))
      const uOff = (seed % 5) * 0.2
      const wy = minY + podH * 0.5 + midH * 0.5
      addLocalPanel(winB, cx, wy, cz, yaw, 0, 0, shaftD * 0.5 + 0.08, shaftW * 0.92, midH * 0.92, uOff, 0, uOff + uRepW, vRep, 0xffffff, 0)
      addLocalPanel(winB, cx, wy, cz, yaw, 0, 0, -shaftD * 0.5 - 0.08, shaftW * 0.92, midH * 0.92, uOff, 0, uOff + uRepW, vRep, 0xffffff, PI)
      addLocalPanel(winB, cx, wy, cz, yaw, shaftW * 0.5 + 0.08, 0, 0, shaftD * 0.92, midH * 0.92, uOff, 0, uOff + uRepD, vRep, 0xffffff, PI * 0.5)
      addLocalPanel(winB, cx, wy, cz, yaw, -shaftW * 0.5 - 0.08, 0, 0, shaftD * 0.92, midH * 0.92, uOff, 0, uOff + uRepD, vRep, 0xffffff, -PI * 0.5)
    }

    // Architectural crown & setback silhouette variation
    const topY = minY + podH * 0.5 + midH
    if (style === 0) {
      // Art-deco stepped setback tower + luminous spire
      const sH = h * 0.28
      addLocalBox(structB, cx, topY, cz, yaw, 0, sH * 0.5, 0, shaftW * 0.66, sH, shaftD * 0.66, trimHex)
      addLocalBox(glowB, cx, topY + sH, cz, yaw, 0, 0.25, 0, shaftW * 0.7, 0.45, shaftD * 0.7, neonCol)
      addPrism(structB, cx, topY + sH + 0.4, cz, 0.45, 0.45, 0.06, 0.06, h * 0.24, 6, 0x455368)
      addBlob(glowB, cx, topY + sH + h * 0.24 + 0.35, cz, 0.55, 0.55, 0.55, 0xff2838, 0, 0.05, 1)
    } else if (style === 1) {
      // Twin-fin modern skyscraper with glowing vertical neon edge strips & sky crown
      const cH = h * 0.16
      for (const sx of [-shaftW * 0.3, shaftW * 0.3]) {
        addLocalBox(structB, cx, topY, cz, yaw, sx, cH * 0.5, 0, shaftW * 0.32, cH, shaftD * 0.72, trimHex)
      }
      addLocalBox(glowB, cx, topY + cH * 0.85, cz, yaw, 0, 0, 0, shaftW * 0.96, 0.55, shaftD * 0.78, neonCol)
      // Vertical luminous neon accent strips running up corners
      for (const sx of [-1, 1]) {
        addLocalBox(glowB, cx, minY + podH * 0.5 + midH * 0.5, cz, yaw, sx * (shaftW * 0.5 + 0.12), 0, shaftD * 0.5 + 0.12, 0.28, midH * 0.96, 0.28, neonCol)
      }
    } else {
      // Flat penthouse crown with rooftop mechanical box, neon cornice halo & red aviation beacons
      addLocalBox(structB, cx, topY, cz, yaw, 0, 1.8, 0, shaftW * 0.56, 3.6, shaftD * 0.56, trimHex)
      addLocalBox(glowB, cx, topY + 0.2, cz, yaw, 0, 0, 0, shaftW * 1.03, 0.5, shaftD * 1.03, neonCol)
      addBlob(glowB, cx, topY + 4.1, cz, 0.5, 0.5, 0.5, 0xff2838, 0, 0.05, 3)
    }

    // Glowing bilingual rooftop / facade neon billboards facing the road
    if (withNeon && neonTex) {
      const signIdx = seed % NEON_SIGNS.length
      const [u0, v0, u1, v1] = neonUV(signIdx)
      const bw = clamp(shaftW * 0.78, 5.5, 11.5), bh = bw * 0.5
      // Horizontal facade neon board above podium
      const signY = minY + podH + bh * 0.65 + rand(1, 5)
      addLocalBox(structB, cx, signY, cz, yaw, 0, 0, shaftD * 0.5 + 0.45, bw + 0.4, bh + 0.4, 0.35, 0x161c26)
      addLocalPanel(neonB, cx, signY, cz, yaw, 0, 0, shaftD * 0.5 + 0.68, bw, bh, u0, v0, u1, v1, 0xffffff, 0)
      // Side projecting vertical neon blade sign
      if (rnd() < 0.72) {
        const s2 = (seed + 3) % NEON_SIGNS.length
        const [au0, av0, au1, av1] = neonUV(s2)
        const side = rnd() < 0.5 ? 1 : -1
        const px = side * (shaftW * 0.5 + 1.9), py = minY + podH + rand(7, min(20, midH * 0.6))
        addLocalBox(structB, cx, py, cz, yaw, px, 0, 0, 3.2, 1.8, 0.25, 0x161c26)
        addLocalPanel(neonB, cx, py, cz, yaw, px, 0, 0.18, 3.0, 1.6, au0, av0, au1, av1, 0xffffff, 0)
        addLocalPanel(neonB, cx, py, cz, yaw, px, 0, -0.18, 3.0, 1.6, au0, av0, au1, av1, 0xffffff, PI)
      }
    }
  }

  // Elevated urban expressway / monorail viaduct running parallel to road flanks (100% clear of lanes!)
  function addElevatedViaduct(pts, deckH) {
    const halfW = 4.6
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]
      const yDeck = p.y + deckH
      // Fluted concrete T-pier column grounded deep into terrain
      const pierH = deckH + 7
      addLocalBox(structB, p.x, p.y - 7, p.z, p.yaw, 0, pierH * 0.5, 0, 2.2, pierH, 2.6, 0x2c3442)
      addLocalBox(structB, p.x, yDeck - 1.35, p.z, p.yaw, 0, 0, 0, halfW * 2.0, 1.3, 2.8, 0x353f50)
      if (i < pts.length - 1) {
        const q = pts[i + 1]
        const qDeck = q.y + deckH
        const dx = q.x - p.x, dz = q.z - p.z
        const span = hypot(dx, dz)
        const midX = (p.x + q.x) * 0.5, midY = (yDeck + qDeck) * 0.5, midZ = (p.z + q.z) * 0.5
        const segYaw = atan2(-dx, -dz)
        const pitch = atan2(qDeck - yDeck, span)
        // Box girder concrete viaduct deck + side concrete barrier parapets
        addBox(structB, midX, midY - 0.5, midZ, halfW * 2.1, 1.25, span + 0.5, 0x27303e, segYaw, pitch, 0)
        addLocalBox(structB, midX, midY + 0.65, midZ, segYaw, -halfW, 0, 0, 0.45, 1.15, span + 0.4, 0x384252, pitch)
        addLocalBox(structB, midX, midY + 0.65, midZ, segYaw, halfW, 0, 0, 0.45, 1.15, span + 0.4, 0x384252, pitch)
        // Continuous glowing neon under-deck safety rail strip (iconic midnight Wangan / Chongqing look!)
        const railCol = i % 2 === 0 ? 0x2ee8ff : 0xff9b35
        addLocalBox(glowB, midX, midY + 1.28, midZ, segYaw, -halfW, 0, 0, 0.16, 0.18, span, railCol, pitch)
        addLocalBox(glowB, midX, midY + 1.28, midZ, segYaw, halfW, 0, 0, 0.16, 0.18, span, railCol, pitch)
        // Elevated expressway overhead twin streetlamps on deck centerline
        addLocalBox(structB, midX, midY + 3.6, midZ, segYaw, 0, 0, 0, 0.22, 6.2, 0.22, 0x455064)
        addLocalBox(structB, midX, midY + 6.65, midZ, segYaw, 0, 0, 0, 4.4, 0.18, 0.2, 0x455064)
        addLocalBox(glowB, midX, midY + 6.45, midZ, segYaw, -1.9, 0, 0, 1.0, 0.16, 0.36, 0xffd785)
        addLocalBox(glowB, midX, midY + 6.45, midZ, segYaw, 1.9, 0, 0, 1.0, 0.16, 0.36, 0xffd785)
      }
    }
  }

  // Sleek Midnight Cobra-Head Streetlamp prototype (pole + arched arm + bright LED glow fixture!)
  const buildLamp = () => {
    const pb = new ProtoBuilder()
    addPrism(pb, 0, -0.5, 0, 0.16, 0.16, 0.1, 0.1, 8.2, 6, 0x364152)
    addTube(pb, [0, 7.6, 0], [0, 8.3, 2.3], 0.09, 0.07, 5, 0x404d60)
    addBox(pb, 0, 8.28, 2.55, 0.45, 0.18, 0.85, 0x2a3342)
    return pb.build()
  }
  const buildLampBulb = () => {
    const pb = new ProtoBuilder()
    addBox(pb, 0, 8.15, 2.55, 0.38, 0.12, 0.72, 0xffe4a0)
    return pb.build()
  }

  // 1. Opening Vista: dazzling neon-framed midnight skyline towers ahead of start!
  for (const side of [-1, 1]) {
    const vTower = findStartVista([75, 130], [28, 56], 13, { side, minEdge: 20 })
    if (vTower) {
      register(vTower.x, vTower.z, 15)
      addSkyscraper(vTower.x, vTower.minY, vTower.z, rand(13, 18), rand(12, 16), rand(46, 74), vTower.yaw, side > 0 ? 1 : 0, true, side > 0 ? 1 : 2)
    }
  }
  const vHero = findStartVista([135, 220], [24, 75], 18, { minEdge: 26 })
  if (vHero) {
    register(vHero.x, vHero.z, 20)
    addSkyscraper(vHero.x, vHero.minY, vHero.z, rand(18, 24), rand(18, 24), rand(95, 135), vHero.yaw, 0, true, 3)
  }

  // 2. Elevated Urban Expressways / Viaducts running along flanking corridors
  const viaductSeeds = scatterAlong(roundCount(6, stageScale, 4, 9), 28, 56, 7.5, { minEdge: 18, pad: 10, register: false, triesPerSlot: 16 })
  for (let i = 0; i < viaductSeeds.length; i++) {
    const vs = viaductSeeds[i]
    const nPiers = 4 + (i % 2)
    const stepS = 26
    const pts = []
    let valid = true
    for (let k = 0; k < nPiers; k++) {
      const ps = clamp(vs.s + (k - 1.5) * stepS, 55, env.length - 55)
      const pp = env.pose(ps, vs.side * clamp(vs.dist, 28, 56))
      if (roadDist(pp[0], pp[1]) < 21.5) { valid = false; break }
      pts.push({ x: pp[0], z: pp[1], y: groundY(pp[0], pp[1]), yaw: pp[2] })
    }
    if (valid) {
      for (let k = 0; k < pts.length - 1; k++) {
        if (!checkSpan(pts[k].x, pts[k].z, pts[k + 1].x, pts[k + 1].z, 5.2, 16.5)) { valid = false; break }
      }
    }
    if (valid) {
      addElevatedViaduct(pts, rand(11, 16))
      for (const p of pts) register(p.x, p.z, 8.5)
    }
  }

  // 3. Flanking Midground Neon Skyscrapers & Urban Blocks
  const midTowers = scatterAlong(roundCount(32, stageScale, 20, 48), 24, 76, 12.5, { minEdge: 17.5, pad: 5, triesPerSlot: 16 })
  for (let i = 0; i < midTowers.length; i++) {
    const t = midTowers[i]
    addSkyscraper(t.x, t.minY, t.z, rand(11, 19), rand(10, 17), rand(28, 82), t.faceRoadYaw, i % 3, true, 10 + i * 7)
  }

  // 4. Colossal Distant Downtown Skyline Towers (illuminated silhouettes piercing the rainy night fog!)
  const skyline = scatterAlong(roundCount(28, stageScale, 18, 44), 85, 230, 18, { minEdge: 26, pad: 8 })
  for (let i = 0; i < skyline.length; i++) {
    const t = skyline[i]
    addSkyscraper(t.x, t.minY, t.z, rand(16, 28), rand(16, 26), rand(72, 165), rand(0, TAU), i % 3, i % 2 === 0, 200 + i * 11)
  }

  // 5. Roadside Illuminated Neon Sign Gantries & Midnight Streetlamp Rows
  if (neonTex) {
    const gantries = scatterAlong(roundCount(16, stageScale, 10, 24), 17, 25, 3.0, { minEdge: 15.6, maxSlope: 4, pad: 5 })
    for (let i = 0; i < gantries.length; i++) {
      const g = gantries[i], y = g.minY
      const [u0, v0, u1, v1] = neonUV(i % NEON_SIGNS.length)
      const col = NEON_COLORS[i % NEON_COLORS.length]
      addLocalBox(structB, g.x, y - 1, g.z, g.faceRoadYaw, -2.5, 3.4, 0, 0.28, 7.2, 0.28, 0x293240)
      addLocalBox(structB, g.x, y - 1, g.z, g.faceRoadYaw, 2.5, 3.4, 0, 0.28, 7.2, 0.28, 0x293240)
      addLocalBox(structB, g.x, y + 4.9, g.z, g.faceRoadYaw, 0, 0, -0.08, 5.6, 2.8, 0.24, 0x161d28)
      addLocalBox(glowB, g.x, y + 6.45, g.z, g.faceRoadYaw, 0, 0, 0, 5.7, 0.2, 0.22, col)
      addLocalPanel(neonB, g.x, y + 4.9, g.z, g.faceRoadYaw, 0, 0, 0.1, 5.3, 2.55, u0, v0, u1, v1, 0xffffff, 0, true)
    }
  }

  const lamps = [], bulbs = []
  const lampSpots = scatterAlong(roundCount(90, stageScale, 55, 140), 16.5, 22, 1.2, { minEdge: 15.2, register: false })
  for (let i = 0; i < lampSpots.length; i++) {
    const l = lampSpots[i]
    const item = { x: l.x, y: l.y - 0.15, z: l.z, ry: l.faceRoadYaw, sx: 1, sy: 1, sz: 1 }
    lamps.push(item)
    bulbs.push({ ...item, tint: i % 3 === 0 ? 0x9beaff : 0xffe096 })
  }

  const structMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.42, metalness: 0.32, envMapIntensity: 0.65 })
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true })

  structB.flush(group, structMat, false, true)
  glowB.flush(group, glowMat, false, false)
  if (winTex) winB.flush(group, new T.MeshBasicMaterial({ map: winTex }), false, false)
  if (neonTex) neonB.flush(group, new T.MeshBasicMaterial({ map: neonTex }), false, false)

  addInstanced(group, buildLamp(), structMat, lamps, false, false)
  addInstanced(group, buildLampBulb(), new T.MeshBasicMaterial({ color: 0xffffff }), bulbs, false, false)
}

// ---------------------------------------------------------------------------
// BIOME 6: COAST — Sailboat Coast, Striped Lighthouse & Sailing Fleet over Sea
// ---------------------------------------------------------------------------
function buildCoast(env) {
  const { group, rnd, rand, pick, stageScale, findStartVista, scatterAlong, checkSpot, checkSpan, register, groundY, roadDist, minX, maxX, minZ, maxZ, minRoadY, p15Y, downhillSide, tex } = env
  const rockB = new SpatialBatch(320)
  const archB = new SpatialBatch(300)
  const seaB = new SpatialBatch(360)
  const glowB = new SpatialBatch(300)
  const signB = new SpatialBatch(320, true)

  const WHITE = 0xf5f5f0
  const MARITIME_RED = 0xc92c27
  const SLATE = 0x26323d

  // Safe seaside sea level: strictly below the entire road & verges so water never floods track!
  const seaY = min(minRoadY - 2.6, p15Y + 0.6)

  // 1. Build a grid-culled depth-colored faceted ocean mesh hugging natural bays & coastal horizon
  const margin = 360
  const gx0 = minX - margin, gx1 = maxX + margin
  const gz0 = minZ - margin, gz1 = maxZ + margin
  const cell = 28
  const cols = clamp(ceil((gx1 - gx0) / cell), 18, 64)
  const rows = clamp(ceil((gz1 - gz0) / cell), 18, 64)
  const dx = (gx1 - gx0) / cols, dz = (gz1 - gz0) / rows

  const gY = new Float32Array((cols + 1) * (rows + 1))
  const gD = new Float32Array((cols + 1) * (rows + 1))
  for (let r = 0; r <= rows; r++) {
    const wz = gz0 + r * dz
    for (let c = 0; c <= cols; c++) {
      const wx = gx0 + c * dx
      const idx = r * (cols + 1) + c
      gY[idx] = groundY(wx, wz)
      gD[idx] = roadDist(wx, wz)
    }
  }

  const waterSpots = []
  let seaQuads = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * (cols + 1) + c, i10 = i00 + 1, i01 = i00 + cols + 1, i11 = i01 + 1
      const minDist = min(gD[i00], gD[i10], gD[i01], gD[i11])
      if (minDist < 16.0) continue
      const minG = min(gY[i00], gY[i10], gY[i01], gY[i11])
      const avgG = (gY[i00] + gY[i10] + gY[i01] + gY[i11]) * 0.25
      if (minG > seaY + 0.8) continue
      const x0 = gx0 + c * dx, x1 = x0 + dx, z0 = gz0 + r * dz, z1 = z0 + dz
      const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5
      const depth = clamp(seaY - avgG, 0, 22)
      const tDepth = smoothstep(0, 14, depth)
      const rgb = depth < 0.8 ? lerpRGB(0x52b6c4, 0x2d8fb0, depth / 0.8) : lerpRGB(0x2d8fb0, 0x165d8a, tDepth)
      const ripple = 0.96 + hash2(c * 7, r * 13) * 0.08
      const b = seaB._bucket(cx, cz)
      seaB.quad(b, [x0, seaY, z1], [x1, seaY, z1], [x1, seaY, z0], [x0, seaY, z0], [rgb[0] * ripple, rgb[1] * ripple, rgb[2] * ripple])
      seaQuads++
      if (minDist >= 32 && avgG < seaY - 0.5 && minDist <= 280) waterSpots.push({ x: cx, z: cz, dist: minDist })
    }
  }

  // Fallback coastal water coves if the biome terrain stays high everywhere above seaY
  if (seaQuads < 25) {
    const coves = scatterAlong(roundCount(10, stageScale, 6, 16), 58, 130, 32, { side: downhillSide, minEdge: 26, register: false })
    for (let i = 0; i < coves.length; i++) {
      const cv = coves[i]
      const wy = cv.minY + 0.35
      addPrism(seaB, cv.x, wy - 0.15, cv.z, 36, 28, 36, 28, 0.25, 11, 0x227ba3, cv.roadYaw, 1, true, false, 0.15, i + 7)
      addPrism(seaB, cv.x, wy - 0.08, cv.z, 24, 18, 24, 18, 0.22, 9, 0x18618d, cv.roadYaw, 1, true, false, 0.12, i + 17)
      waterSpots.push({ x: cv.x, z: cv.z, y: wy + 0.1, dist: cv.dist })
      waterSpots.push({ x: cv.x + rand(-14, 14), z: cv.z + rand(-12, 12), y: wy + 0.1, dist: cv.dist })
    }
  }

  // Iconic Striped Coastal Lighthouse on rocky granite headland with keeper's cottage & glowing Fresnel lens
  function addLighthouse(cx, minY, maxY, cz, yaw, tall = true) {
    const topPlinth = max(maxY + 1.2, seaY + 3.5)
    // Sculpted rocky granite headland plinth extending deep below terrain/sea
    addStratified(rockB, cx, min(minY, seaY) - 10, cz, [
      { y: 0, rx: 14.5, rz: 13.0, color: 0x6f6c66, shadowColor: 0x52504c, noise: 0.2 },
      { y: (topPlinth - min(minY, seaY) + 10) * 0.6, rx: 10.5, rz: 9.6, color: 0x8e8679, shadowColor: 0x6a645b, noise: 0.16 },
      { y: topPlinth - min(minY, seaY) + 10, rx: 8.6, rz: 7.8, color: 0xa49987, shadowColor: 0x7c7468, noise: 0.12 },
    ], 9, yaw, 31, 0x999284)

    // Tapered striped cylindrical/octagonal lighthouse tower (alternating crisp white & maritime crimson bands)
    const towerH = tall ? 28 : 21
    const bands = 6
    const bandH = towerH / bands
    let curY = topPlinth
    for (let i = 0; i < bands; i++) {
      const f0 = i / bands, f1 = (i + 1) / bands
      const r0 = lerp(3.4, 1.85, f0), r1 = lerp(3.4, 1.85, f1)
      addPrism(archB, cx, curY, cz, r0, r0, r1, r1, bandH + 0.04, 10, i % 2 === 0 ? WHITE : MARITIME_RED, yaw, 1, i === bands - 1, false)
      curY += bandH
    }
    // Cantilevered dark-iron gallery deck & railing
    addPrism(archB, cx, curY, cz, 2.7, 2.7, 2.8, 2.8, 0.5, 10, SLATE, yaw, 1, true, true)
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU
      addPrism(archB, cx + cos(a) * 2.55, curY + 0.5, cz - sin(a) * 2.55, 0.08, 0.08, 0.08, 0.08, 1.15, 4, SLATE)
    }
    // Glazed Lantern Room with brilliant glowing golden Fresnel lens!
    addPrism(glowB, cx, curY + 0.5, cz, 1.65, 1.65, 1.65, 1.65, 2.8, 10, 0xffe994, yaw, 1, true, false)
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU
      addPrism(archB, cx + cos(a) * 1.72, curY + 0.5, cz - sin(a) * 1.72, 0.1, 0.1, 0.1, 0.1, 2.85, 4, SLATE)
    }
    // Crimson domed cupola & weathervane spire
    addPrism(archB, cx, curY + 3.3, cz, 1.95, 1.95, 0.95, 0.95, 1.5, 10, MARITIME_RED, yaw, 1, true, false)
    addPrism(archB, cx, curY + 4.8, cz, 0.95, 0.95, 0.05, 0.05, 1.4, 8, MARITIME_RED, yaw)
    addPrism(archB, cx, curY + 6.1, cz, 0.1, 0.1, 0.04, 0.04, 2.2, 5, 0xd8b24c)

    // Whitewashed keeper's cottage nestled beside the lighthouse tower
    addLocalBox(archB, cx, topPlinth, cz, yaw, 5.2, 1.7, 0.4, 5.4, 3.6, 4.6, WHITE)
    addGableRoof(archB, cx, topPlinth + 3.5, cz, 6.2, 5.2, 1.85, yaw, 0xbd5338, WHITE)
    addLocalBox(glowB, cx, topPlinth + 1.8, cz, yaw, 5.2, 0, 2.74, 1.3, 1.1, 0.06, 0xffd782)
  }

  // Sculpted Faceted Sailboat prototype (sleek colored hull, white cabin, tall mast, billowing mainsail + jib, foam wake!)
  const buildSailboat = (hullHex, stripeHex) => {
    const pb = new ProtoBuilder()
    const b = pb._bucket()
    // Tapered sleek yacht hull (bow at -Z, stern at +Z)
    const bow = [0, 0.72, -4.4], keelF = [0, -0.35, -3.5], keelB = [0, -0.35, 3.6]
    const lMid = [-1.35, 0.62, 0.2], rMid = [1.35, 0.62, 0.2]
    const lSt = [-1.05, 0.58, 3.8], rSt = [1.05, 0.58, 3.8]
    const lBot = [-0.72, -0.25, 0.3], rBot = [0.72, -0.25, 0.3]
    const hA = toRGB(hullHex, 1.04), hB = toRGB(hullHex, 0.85), deck = toRGB(0xe9dfc8, 1.0)
    // Hull sides & transom
    pb.tri(b, bow[0], bow[1], bow[2], keelF[0], keelF[1], keelF[2], lBot[0], lBot[1], lBot[2], hA[0], hA[1], hA[2])
    pb.tri(b, bow[0], bow[1], bow[2], lBot[0], lBot[1], lBot[2], lMid[0], lMid[1], lMid[2], hA[0], hA[1], hA[2])
    pb.quad(b, lMid, lBot, keelB, lSt, hA)
    pb.tri(b, bow[0], bow[1], bow[2], rBot[0], rBot[1], rBot[2], keelF[0], keelF[1], keelF[2], hB[0], hB[1], hB[2])
    pb.tri(b, bow[0], bow[1], bow[2], rMid[0], rMid[1], rMid[2], rBot[0], rBot[1], rBot[2], hB[0], hB[1], hB[2])
    pb.quad(b, rMid, rSt, keelB, rBot, hB)
    pb.tri(b, lSt[0], lSt[1], lSt[2], keelB[0], keelB[1], keelB[2], rSt[0], rSt[1], rSt[2], hB[0], hB[1], hB[2])
    // Deck surface & white cabin roof
    pb.tri(b, bow[0], bow[1], bow[2], lMid[0], lMid[1], lMid[2], rMid[0], rMid[1], rMid[2], deck[0], deck[1], deck[2])
    pb.quad(b, lMid, lSt, rSt, rMid, deck)
    addBox(pb, 0, 0.92, 0.8, 1.35, 0.55, 2.4, WHITE)
    // Crisp white foam wake V-ribbon behind stern
    const wake = toRGB(0xe6f4fa, 1.0)
    pb.tri(b, -0.7, 0.06, 3.9, 0.7, 0.06, 3.9, 0, 0.06, 7.6, wake[0], wake[1], wake[2])
    // Mast + boom + billowing faceted mainsail + triangular jib
    addPrism(pb, 0, 0.85, -0.45, 0.09, 0.09, 0.05, 0.05, 9.8, 5, 0xd9d5cc)
    addTube(pb, [0, 2.25, -0.45], [0.25, 2.25, 3.4], 0.06, 0.05, 4, 0xc7c2b8)
    const sW = toRGB(0xfcfdf9, 1.02), sAcc = toRGB(stripeHex, 0.98)
    // Mainsail (2 triangles with subtle wind belly at mid-leech + colored racing stripe near foot)
    const mTop = [0, 10.4, -0.42], mBotF = [0, 2.35, -0.35], mMid = [0.65, 6.2, 1.55], mClew = [0.35, 2.35, 3.35]
    pb.tri(b, mTop[0], mTop[1], mTop[2], mBotF[0], mBotF[1], mBotF[2], mMid[0], mMid[1], mMid[2], sW[0], sW[1], sW[2])
    pb.tri(b, mBotF[0], mBotF[1], mBotF[2], mClew[0], mClew[1], mClew[2], mMid[0], mMid[1], mMid[2], sAcc[0], sAcc[1], sAcc[2])
    // Jib foresail
    const jTop = [0, 8.9, -0.52], jTack = [0, 1.05, -4.1], jClew = [0.42, 2.2, -0.9]
    pb.tri(b, jTop[0], jTop[1], jTop[2], jTack[0], jTack[1], jTack[2], jClew[0], jClew[1], jClew[2], sW[0] * 0.96, sW[1] * 0.96, sW[2] * 0.96)
    return pb.build()
  }

  // Windswept Mediterranean umbrella coastal pine prototype
  const buildCoastPine = () => {
    const pb = new ProtoBuilder()
    addTube(pb, [0, -0.7, 0], [0.75, 5.2, 0.15], 0.36, 0.2, 6, 0x6c4c39)
    addTube(pb, [0.55, 4.1, 0.1], [2.1, 5.6, 0.6], 0.16, 0.08, 5, 0x6c4c39)
    addTube(pb, [0.65, 4.4, 0.1], [-1.2, 5.9, -0.5], 0.15, 0.08, 5, 0x6c4c39)
    addBlob(pb, 0.85, 6.4, 0.15, 3.3, 1.15, 2.8, 0x3b6c48, 0.3, 0.18, 7)
    addBlob(pb, 2.3, 5.7, 0.65, 2.2, 0.85, 1.9, 0x4d7e4e, 1.2, 0.18, 13)
    addBlob(pb, -1.1, 6.0, -0.45, 2.0, 0.82, 1.8, 0x335d40, 2.1, 0.18, 19)
    return pb.build()
  }

  // 1. Opening Vista: Iconic red-and-white lighthouse crowning a coastal headland ahead!
  const vLight = findStartVista([75, 145], [26, 68], 13, { side: downhillSide, minEdge: 20 }) || findStartVista([75, 145], [26, 68], 13, { minEdge: 20 })
  if (vLight) {
    register(vLight.x, vLight.z, 16)
    addLighthouse(vLight.x, vLight.minY, vLight.maxY, vLight.z, vLight.yaw, true)
  }

  // 2. Additional Coastal Lighthouses on commanding headlands
  const lightSpots = scatterAlong(roundCount(2, stageScale, 2, 4), 32, 95, 13, { side: downhillSide, minEdge: 20, pad: 35, triesPerSlot: 20 })
  for (let i = 0; i < lightSpots.length; i++) {
    const l = lightSpots[i]
    addLighthouse(l.x, l.minY, l.maxY, l.z, l.faceRoadYaw, i === 0)
  }

  // 3. Dramatic Offshore Sea Stacks & Limestone Headland Crags
  const stacks = scatterAlong(roundCount(16, stageScale, 10, 26), 28, 125, 10, { minEdge: 18, pad: 8 })
  for (let i = 0; i < stacks.length; i++) {
    const st = stacks[i]
    const h = rand(12, 32), r = rand(5, 11)
    addStratified(rockB, st.x, min(st.minY, seaY) - 8, st.z, [
      { y: 0, rx: r * 1.25, rz: r * 1.1, color: 0x6f6c66, shadowColor: 0x52514d, noise: 0.22 },
      { y: 8 + h * 0.45, rx: r * 0.85, rz: r * 0.72, color: 0x9c9282, shadowColor: 0x766f65, noise: 0.2 },
      { y: 8 + h * 0.85, rx: r * 0.65, rz: r * 0.56, color: 0xb6ab96, shadowColor: 0x8b8375, noise: 0.16 },
      { y: 8 + h, rx: r * 0.35, rz: r * 0.3, color: 0x678852, shadowColor: 0x4e6c42, noise: 0.14 },
    ], 7, rand(0, TAU), 200 + i * 19, 0x709257)
  }

  // 4. Timber Coastal Piers & Bilingual Harbor Signboards
  const piers = scatterAlong(roundCount(4, stageScale, 2, 6), 22, 46, 7, { side: downhillSide, minEdge: 16.5, maxSlope: 6.5, pad: 12 })
  for (let i = 0; i < piers.length; i++) {
    const p = piers[i]
    const outYaw = p.faceRoadYaw + PI // jut away from road toward sea
    const deckY = max(p.y + 0.5, seaY + 1.4)
    const pLen = 14
    const x1 = p.x + sin(outYaw) * pLen, z1 = p.z + cos(outYaw) * pLen
    if (!checkSpan(p.x, p.z, x1, z1, 2.5, 16.0)) continue
    addLocalBox(archB, p.x, deckY, p.z, outYaw, 0, 0, pLen * 0.5, 3.2, 0.26, pLen, 0x9b8870)
    for (let k = 0; k <= 4; k++) {
      const pz = k * (pLen / 4)
      for (const sx of [-1.45, 1.45]) {
        addLocalBox(archB, p.x, seaY - 4, p.z, outYaw, sx, (deckY - seaY + 4) * 0.5 + 0.4, pz, 0.28, deckY - seaY + 5.2, 0.28, 0x5c4c3d)
      }
    }
    // Red harbor pier beacon post at end of jetty
    addLocalBox(archB, p.x, deckY + 1.2, p.z, outYaw, 0, 0, pLen - 0.5, 0.36, 2.2, 0.36, WHITE)
    addLocalBox(glowB, p.x, deckY + 2.45, p.z, outYaw, 0, 0, pLen - 0.5, 0.42, 0.42, 0.42, 0xffe27a)
  }

  const plaqueTex = makePlaqueTex(tex, [
    { bg: '#184b6e', border: '#f4f5f0', fg: '#ffffff', sub: '#b8e3f5', zh: '灯塔海岸', en: 'LIGHTHOUSE BAY COAST' },
    { bg: '#a82c26', border: '#f4f5f0', fg: '#ffffff', sub: '#fbd3cc', zh: '白帆海湾', en: 'SAILBOAT COVE' },
  ])
  if (plaqueTex) {
    const signs = scatterAlong(roundCount(4, stageScale, 3, 6), 17, 23, 2.2, { minEdge: 15.5, maxSlope: 3.5, pad: 4 })
    for (let i = 0; i < signs.length; i++) {
      const s = signs[i], y = s.minY
      addLocalBox(archB, s.x, y, s.z, s.faceRoadYaw, -1.65, 1.3, 0, 0.22, 3.2, 0.22, WHITE)
      addLocalBox(archB, s.x, y, s.z, s.faceRoadYaw, 1.65, 1.3, 0, 0.22, 3.2, 0.22, WHITE)
      addLocalBox(archB, s.x, y, s.z, s.faceRoadYaw, 0, 2.25, -0.05, 3.6, 1.0, 0.14, SLATE)
      const v0 = i % 2 === 0 ? 0.5 : 0.0
      addLocalPanel(signB, s.x, y, s.z, s.faceRoadYaw, 0, 2.25, 0.06, 3.4, 0.88, 0, v0, 1, v0 + 0.5, 0xffffff, 0, true)
    }
  }

  // 5. Crisp Fleet of Sailing Boats across coastal waters (strictly over water, varied sizes & wind heel!)
  const boatsA = [], boatsB = [], boatsC = []
  const nBoats = min(waterSpots.length, roundCount(42, stageScale, 26, 65))
  const breezeYaw = rand(0, TAU)
  // Shuffle water spots deterministically via Fisher-Yates subset
  for (let i = 0; i < nBoats; i++) {
    const j = i + floor(rnd() * (waterSpots.length - i))
    const tmp = waterSpots[i]; waterSpots[i] = waterSpots[j]; waterSpots[j] = tmp
    const ws = waterSpots[i]
    const bx = ws.x + rand(-8, 8), bz = ws.z + rand(-8, 8)
    if (roadDist(bx, bz) < 26) continue
    const sc = rand(0.95, 1.95)
    const item = {
      x: bx, y: (ws.y ?? seaY) + 0.05, z: bz,
      ry: breezeYaw + rand(-0.65, 0.65),
      rz: rand(0.08, 0.18) * (rnd() < 0.5 ? 1 : -1), // natural sailing heel
      sx: sc, sy: sc, sz: sc,
    }
    const r = i % 3
    if (r === 0) boatsA.push(item)
    else if (r === 1) boatsB.push(item)
    else boatsC.push(item)
  }

  // 6. Windswept Coastal Pines along cliffside verges (only on dry land above seaY!)
  const pines = []
  const pTints = [0xffffff, 0xf2f7eb, 0xe8f2e4]
  const groves = scatterAlong(roundCount(75, stageScale, 45, 115), 17, 72, 2.8, { minEdge: 15.2, biasNear: true, register: false })
  for (let i = 0; i < groves.length; i++) {
    const g = groves[i]
    const n = 2 + floor(rnd() * 3)
    for (let k = 0; k < n; k++) {
      const px = g.x + rand(-8, 8), pz = g.z + rand(-8, 8)
      const hit = checkSpot(px, pz, 1.8, { minEdge: 15.0, minY: seaY + 1.4, pad: 0.8 })
      if (!hit) continue
      const sc = rand(0.75, 1.45)
      pines.push({ x: hit.x, y: hit.y - 0.15, z: hit.z, ry: rand(0, TAU), sx: sc, sy: sc * rand(0.85, 1.2), sz: sc, tint: pick(pTints) })
    }
  }

  const rockMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.45 })
  const archMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.78, metalness: 0.08, envMapIntensity: 0.55 })
  const seaMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.14, metalness: 0.24, envMapIntensity: 0.9 })
  const boatMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.55, metalness: 0.06, side: T.DoubleSide, envMapIntensity: 0.6 })
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true })

  rockB.flush(group, rockMat, false, true)
  archB.flush(group, archMat, true, true)
  seaB.flush(group, seaMat, false, true)
  glowB.flush(group, glowMat, false, false)
  if (plaqueTex) signB.flush(group, new T.MeshStandardMaterial({ map: plaqueTex, roughness: 0.68 }), false, false)

  addInstanced(group, buildSailboat(0x1f456e, 0xd44032), boatMat, boatsA, false, false)
  addInstanced(group, buildSailboat(0xc83d32, 0x265c8a), boatMat, boatsB, false, false)
  addInstanced(group, buildSailboat(0xe5a42e, 0x1e6f74), boatMat, boatsC, false, false)
  addInstanced(group, buildCoastPine(), archMat, pines, true, false)
}

// ---------------------------------------------------------------------------
// BIOME 7: SAKURA — Pink Cherry Ridge, Multi-Tier Pagodas & Blossom Groves
// ---------------------------------------------------------------------------
function buildSakura(env) {
  const { group, rnd, rand, pick, stageScale, findStartVista, scatterAlong, checkSpot, register, groundY, roadDist, tex } = env
  const ridgeB = new SpatialBatch(340)
  const archB = new SpatialBatch(300)
  const glowB = new SpatialBatch(280)
  const signB = new SpatialBatch(320, true)

  const VERMILION = 0xc8322a
  const IVORY = 0xf7efe4
  const SLATE = 0x2d3648
  const GOLD = 0xe8bc4e
  const STONE = 0xb9b4aa

  // Grand 5-Tier Traditional Pagoda with upturned sweeping roofs, vermilion colonnade & golden sōrin spire
  function addPagoda(cx, minY, maxY, cz, yaw, tiers = 5, scale = 1.0) {
    const platY = maxY + 0.8
    const plinthH = platY - (minY - 7.5)
    const baseW = 10.6 * scale
    // Tiered carved granite stone foundation plinth & stairs
    addLocalBox(archB, cx, minY - 7.5, cz, yaw, 0, plinthH * 0.5, 0, baseW + 2.4, plinthH, baseW + 2.4, STONE)
    addLocalBox(archB, cx, platY, cz, yaw, 0, 0.35, 0, baseW + 1.0, 0.7, baseW + 1.0, 0xd0cbc0)
    // Stepped stone staircase on front face
    for (let s = 0; s < 4; s++) {
      addLocalBox(archB, cx, platY - 1.0 + s * 0.38, cz, yaw, 0, 0, (baseW * 0.5 + 1.8) - s * 0.45, 3.2 * scale, 0.42, 1.2, 0xc7c2b7)
    }

    let curY = platY + 0.7
    for (let t = 0; t < tiers; t++) {
      const f = t / max(1, tiers - 1)
      const coreW = lerp(7.2, 3.4, f) * scale
      const storyH = lerp(3.4, 2.2, f) * scale
      const eaveW = coreW * 1.72
      const roofH = lerp(2.1, 1.6, f) * scale

      // Ivory plaster sanctuary core + glowing warm paper lattice windows
      addLocalBox(archB, cx, curY, cz, yaw, 0, storyH * 0.5, 0, coreW * 0.82, storyH, coreW * 0.82, IVORY)
      for (let side = 0; side < 4; side++) {
        const sy = yaw + side * PI * 0.5
        addLocalBox(glowB, cx, curY + storyH * 0.48, cz, sy, 0, 0, coreW * 0.415, coreW * 0.32, storyH * 0.48, 0.08, 0xffd788)
      }
      // Corner & mid vermilion pillars + red veranda rail
      const pOff = coreW * 0.46
      for (const sx of [-pOff, pOff]) for (const sz of [-pOff, pOff]) {
        addLocalBox(archB, cx, curY, cz, yaw, sx, storyH * 0.5, sz, 0.28 * scale, storyH, 0.28 * scale, VERMILION)
      }
      addLocalBox(archB, cx, curY + 0.65 * scale, cz, yaw, 0, 0, pOff + 0.14, coreW * 1.06, 0.18 * scale, 0.16 * scale, VERMILION)
      addLocalBox(archB, cx, curY + 0.65 * scale, cz, yaw, 0, 0, -pOff - 0.14, coreW * 1.06, 0.18 * scale, 0.16 * scale, VERMILION)
      addLocalBox(archB, cx, curY + 0.65 * scale, cz, yaw, pOff + 0.14, 0, 0, 0.16 * scale, 0.18 * scale, coreW * 1.06, VERMILION)
      addLocalBox(archB, cx, curY + 0.65 * scale, cz, yaw, -pOff - 0.14, 0, 0, 0.16 * scale, 0.18 * scale, coreW * 1.06, VERMILION)

      // Swept upturned traditional roof tier
      const topW = t === tiers - 1 ? 0.5 * scale : coreW * 0.62
      addCurvedRoof(archB, cx, curY + storyH - 0.15, cz, eaveW, eaveW, topW, topW, roofH, yaw, SLATE, VERMILION, 0.26)
      curY += storyH + roofH * 0.62
    }

    // Golden-bronze sōrin finial spire with decorative rings
    const spireBase = curY + 0.45 * scale
    const spireH = 6.2 * scale
    addPrism(archB, cx, spireBase, cz, 0.62 * scale, 0.62 * scale, 0.48 * scale, 0.48 * scale, 0.7 * scale, 8, GOLD)
    addPrism(archB, cx, spireBase + 0.65 * scale, cz, 0.18 * scale, 0.18 * scale, 0.06 * scale, 0.06 * scale, spireH, 6, GOLD)
    for (let r = 0; r < 5; r++) {
      const ry = spireBase + (1.3 + r * 0.68) * scale
      const rr = lerp(0.55, 0.28, r / 4) * scale
      addPrism(archB, cx, ry, cz, rr, rr, rr * 0.85, rr * 0.85, 0.16 * scale, 8, GOLD)
    }
    addBlob(glowB, cx, spireBase + spireH + 0.7 * scale, cz, 0.34 * scale, 0.45 * scale, 0.34 * scale, 0xffe494, 0, 0.05, 5)
  }

  // Open cherry-viewing tea gazebo pavilion
  function addViewingPavilion(cx, minY, maxY, cz, yaw) {
    const platY = maxY + 0.35
    const h = platY - (minY - 4)
    addLocalBox(archB, cx, minY - 4, cz, yaw, 0, h * 0.5, 0, 6.4, h, 6.4, STONE)
    for (const sx of [-2.4, 2.4]) for (const sz of [-2.4, 2.4]) {
      addLocalBox(archB, cx, platY, cz, yaw, sx, 1.8, sz, 0.24, 3.6, 0.24, VERMILION)
    }
    addCurvedRoof(archB, cx, platY + 3.5, cz, 8.2, 8.2, 0.4, 0.4, 2.4, yaw, SLATE, VERMILION, 0.25)
    addBlob(glowB, cx, platY + 2.9, cz, 0.38, 0.48, 0.38, 0xffd2b8, 0, 0.06, 9)
  }

  // Sculpted Pink Cherry Ridge (emerald spring hillside blanketed in lush pink sakura blossom tiers!)
  function addCherryRidge(cx, minY, cz, w, d, h, yaw, seed) {
    addStratified(ridgeB, cx, minY - 12, cz, [
      { y: 0, rx: w * 1.25, rz: d * 1.15, color: 0x5c8b48, shadowColor: 0x456e3b, noise: 0.18 },
      { y: 12 + h * 0.35, rx: w * 0.9, rz: d * 0.82, color: 0x79a65a, shadowColor: 0x568046, noise: 0.2 },
      { y: 12 + h * 0.65, rx: w * 0.68, rz: d * 0.6, color: 0xee9eb9, shadowColor: 0xd07b9a, noise: 0.24 },
      { y: 12 + h * 0.9, rx: w * 0.42, rz: d * 0.38, color: 0xf7c3d4, shadowColor: 0xe395b2, noise: 0.22 },
      { y: 12 + h, rx: w * 0.2, rz: d * 0.18, color: 0xfde2eb, shadowColor: 0xefb4c8, noise: 0.14, capLift: 1.4 },
    ], 9, yaw, seed, 0xfce1ea)
  }

  // Sculpted Lush Sakura Cherry Tree prototype (sculptural branching bark + billowing pink blossom clouds)
  const buildSakuraTree = (pal) => {
    const pb = new ProtoBuilder()
    addTube(pb, [0, -0.7, 0], [0.25, 3.2, 0.1], 0.42, 0.24, 6, 0x4c3532)
    addTube(pb, [0.18, 2.5, 0.08], [2.1, 4.7, 0.85], 0.2, 0.1, 5, 0x4c3532)
    addTube(pb, [0.2, 2.8, 0.06], [-1.95, 4.9, -0.75], 0.19, 0.09, 5, 0x4c3532)
    addTube(pb, [0.22, 3.0, 0.1], [-0.3, 5.2, 1.75], 0.17, 0.09, 5, 0x4c3532)
    addBlob(pb, 0.2, 6.2, 0.1, 3.4, 1.85, 3.2, pal[0], 0.2, 0.2, 5)
    addBlob(pb, 2.3, 4.9, 0.95, 2.5, 1.45, 2.4, pal[1], 1.1, 0.2, 11)
    addBlob(pb, -2.1, 5.1, -0.8, 2.6, 1.5, 2.3, pal[2], 2.0, 0.2, 17)
    addBlob(pb, -0.3, 5.3, 1.9, 2.1, 1.25, 2.0, pal[1], 0.7, 0.2, 23)
    return pb.build()
  }

  // Flowering pink azalea & fallen cherry-petal drift cluster prototype
  const buildPetalBush = () => {
    const pb = new ProtoBuilder()
    addBlob(pb, 0, 0.45, 0, 1.25, 0.55, 1.1, 0xf4b0c7, 0, 0.22, 7)
    addBlob(pb, 0.85, 0.34, 0.45, 0.82, 0.4, 0.78, 0xfbe0ea, 1.1, 0.22, 13)
    addBlob(pb, -0.7, 0.32, -0.35, 0.78, 0.38, 0.72, 0x6c9c52, 2.0, 0.22, 19)
    return pb.build()
  }

  // 1. Opening Vista: Iconic 5-tier Pagoda framed against a glowing pink cherry ridge!
  const vPagoda = findStartVista([75, 135], [24, 58], 12, { minEdge: 20, maxSlope: 8.5 })
  if (vPagoda) {
    register(vPagoda.x, vPagoda.z, 15)
    addPagoda(vPagoda.x, vPagoda.minY, vPagoda.maxY, vPagoda.z, vPagoda.yaw, 5, 1.18)
  }
  const vRidge = findStartVista([135, 225], [35, 95], 34, { minEdge: 30 })
  if (vRidge) {
    register(vRidge.x, vRidge.z, 36)
    addCherryRidge(vRidge.x, vRidge.minY, vRidge.z, rand(34, 48), rand(28, 38), rand(38, 56), rand(0, TAU), 29)
  }

  // 2. Additional Multi-Tier Sakura Pagodas crowning hilltops & roadside overlooks
  const pagodas = scatterAlong(roundCount(4, stageScale, 3, 7), 28, 95, 11, { minEdge: 19, maxSlope: 9.0, pad: 22, triesPerSlot: 20 })
  for (let i = 0; i < pagodas.length; i++) {
    const p = pagodas[i]
    addPagoda(p.x, p.minY, p.maxY, p.z, p.faceRoadYaw, i % 2 === 0 ? 5 : 3, i % 2 === 0 ? rand(0.95, 1.15) : rand(0.85, 1.05))
  }

  // 3. Pink Cherry Blossom Ridges sweeping around the horizon
  const ridges = scatterAlong(roundCount(16, stageScale, 10, 26), 65, 210, 30, { minEdge: 28, pad: 12 })
  for (let i = 0; i < ridges.length; i++) {
    const r = ridges[i]
    addCherryRidge(r.x, r.minY, r.z, rand(28, 48), rand(22, 38), rand(28, 52), rand(0, TAU), 100 + i * 23)
  }

  // 4. Vermilion Torii Gates & Cherry-Viewing Tea Pavilions flanking the road
  const pavilions = scatterAlong(roundCount(5, stageScale, 3, 8), 22, 54, 7.5, { minEdge: 17, maxSlope: 5.5, pad: 8 })
  for (let i = 0; i < pavilions.length; i++) {
    const pv = pavilions[i]
    addViewingPavilion(pv.x, pv.minY, pv.maxY, pv.z, pv.faceRoadYaw)
  }
  const toriis = scatterAlong(roundCount(7, stageScale, 4, 11), 19, 34, 4.5, { minEdge: 16.5, maxSlope: 4.5, pad: 6 })
  for (let i = 0; i < toriis.length; i++) {
    const t = toriis[i]
    addTorii(archB, t.x, t.minY, t.z, t.faceRoadYaw, rand(5.2, 6.8), rand(5.4, 6.8), VERMILION, SLATE)
  }

  // 5. Bilingual Cherry-Ridge Plaques + Stone & Festival Lantern Rows
  const plaqueTex = makePlaqueTex(tex, [
    { bg: '#8a2538', border: '#fbd4e0', fg: '#fff9fb', sub: '#ffdce8', zh: '樱岭古塔', en: 'SAKURA RIDGE PAGODA' },
    { bg: '#2d3648', border: '#f4b3c8', fg: '#fff9fb', sub: '#f9d2e0', zh: '花见樱林', en: 'CHERRY BLOSSOM GROVE' },
  ])
  if (plaqueTex) {
    const signs = scatterAlong(roundCount(4, stageScale, 3, 6), 17, 23, 2.2, { minEdge: 15.5, maxSlope: 3.5, pad: 4 })
    for (let i = 0; i < signs.length; i++) {
      const s = signs[i], y = s.minY
      addLocalBox(archB, s.x, y, s.z, s.faceRoadYaw, -1.65, 1.35, 0, 0.2, 3.3, 0.2, VERMILION)
      addLocalBox(archB, s.x, y, s.z, s.faceRoadYaw, 1.65, 1.35, 0, 0.2, 3.3, 0.2, VERMILION)
      addLocalBox(archB, s.x, y, s.z, s.faceRoadYaw, 0, 2.35, -0.05, 3.6, 1.0, 0.14, 0x3b2c32)
      addGableRoof(archB, s.x, y + 3.0, s.z, 4.3, 1.15, 0.65, s.faceRoadYaw, SLATE, 0x3b2c32)
      const v0 = i % 2 === 0 ? 0.5 : 0.0
      addLocalPanel(signB, s.x, y, s.z, s.faceRoadYaw, 0, 2.35, 0.06, 3.4, 0.88, 0, v0, 1, v0 + 0.5, 0xffffff, 0, true)
    }
  }

  const lanternSpots = scatterAlong(roundCount(44, stageScale, 28, 70), 16.5, 25, 1.2, { minEdge: 15.2, register: false })
  for (let i = 0; i < lanternSpots.length; i++) {
    const l = lanternSpots[i]
    addStoneLantern(archB, glowB, l.x, l.y, l.z, l.faceRoadYaw, 0xffd0df)
  }

  // 6. Billowing Sakura Blossom Groves & Pink Azalea Petal Drifts
  const sakA = [], sakB = [], sakC = [], bushes = []
  const sTints = [0xffffff, 0xfff5f8, 0xfdebf2, 0xfff8f2]
  const groves = scatterAlong(roundCount(120, stageScale, 70, 180), 17, 94, 3.0, { minEdge: 15.2, biasNear: true, register: false })
  for (let i = 0; i < groves.length; i++) {
    const g = groves[i]
    const n = 2 + floor(rnd() * 4)
    for (let k = 0; k < n; k++) {
      const sx = g.x + rand(-8.5, 8.5), sz = g.z + rand(-8.5, 8.5)
      const hit = checkSpot(sx, sz, 2.2, { minEdge: 15.0, pad: 0.7 })
      if (!hit) continue
      const sc = rand(0.78, 1.58)
      const item = { x: hit.x, y: hit.y - 0.15, z: hit.z, ry: rand(0, TAU), sx: sc, sy: sc * rand(0.86, 1.2), sz: sc, tint: pick(sTints) }
      const r = rnd()
      if (r < 0.42) sakA.push(item)
      else if (r < 0.78) sakB.push(item)
      else sakC.push(item)
      if (rnd() < 0.65) {
        const bx = hit.x + rand(-4, 4), bz = hit.z + rand(-4, 4)
        if (roadDist(bx, bz) >= 15.0) {
          const bs = rand(0.8, 1.5)
          bushes.push({ x: bx, y: groundY(bx, bz) - 0.1, z: bz, ry: rand(0, TAU), sx: bs, sy: bs, sz: bs })
        }
      }
    }
  }

  const ridgeMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.44 })
  const archMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.84, metalness: 0.06, envMapIntensity: 0.48 })
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true })

  ridgeB.flush(group, ridgeMat, false, true)
  archB.flush(group, archMat, true, true)
  glowB.flush(group, glowMat, false, false)
  if (plaqueTex) signB.flush(group, new T.MeshStandardMaterial({ map: plaqueTex, roughness: 0.68 }), false, false)

  addInstanced(group, buildSakuraTree([0xf6bad0, 0xee99b8, 0xfce0ea]), archMat, sakA, true, false)
  addInstanced(group, buildSakuraTree([0xfce0ea, 0xf7bfd2, 0xef9fbc]), archMat, sakB, true, false)
  addInstanced(group, buildSakuraTree([0xe67da4, 0xf2a4c0, 0xd86b92]), archMat, sakC, true, false)
  addInstanced(group, buildPetalBush(), archMat, bushes, false, true)
}

// ---------------------------------------------------------------------------
// Shared Traditional Architecture Helpers (Torii Gate, Stone Tōrō Lantern)
// ---------------------------------------------------------------------------
function addTorii(batch, cx, y0, cz, yaw, width, height, redHex, capHex) {
  const half = width * 0.44
  // Stone column pedestals + twin vermilion hashira pillars
  for (const s of [-1, 1]) {
    addLocalBox(batch, cx, y0 - 1.2, cz, yaw, s * half, 0.9, 0, 0.68, 2.4, 0.68, 0x3b3d42)
    addLocalBox(batch, cx, y0, cz, yaw, s * half, height * 0.5, 0, 0.44, height, 0.44, redHex)
  }
  // Lower tie beam (nuki) + center vertical plaque strut (gakuzuka)
  addLocalBox(batch, cx, y0 + height * 0.78, cz, yaw, 0, 0, 0, width * 1.12, 0.34, 0.3, redHex)
  addLocalBox(batch, cx, y0 + height * 0.88, cz, yaw, 0, 0, 0, 0.56, height * 0.2, 0.34, 0x262c34)
  // Upper sweeping lintel (kasagi) with upturned wing tips
  addLocalBox(batch, cx, y0 + height, cz, yaw, 0, 0, 0, width * 1.18, 0.42, 0.52, redHex)
  addLocalBox(batch, cx, y0 + height + 0.28, cz, yaw, 0, 0, 0, width * 1.26, 0.24, 0.62, capHex)
  for (const s of [-1, 1]) {
    addLocalBox(batch, cx, y0 + height + 0.42, cz, yaw, s * width * 0.65, 0, 0, 0.85, 0.24, 0.62, capHex, 0, s * 0.28)
  }
}

function addStoneLantern(solidB, glowB, cx, y0, cz, yaw, glowHex = 0xffd27a) {
  const stone = 0x9b978d, darkStone = 0x76736c
  addLocalBox(solidB, cx, y0 - 0.4, cz, yaw, 0, 0.4, 0, 0.88, 0.9, 0.88, darkStone)
  addLocalBox(solidB, cx, y0 + 0.05, cz, yaw, 0, 0.8, 0, 0.34, 1.5, 0.34, stone)
  addLocalBox(solidB, cx, y0 + 1.55, cz, yaw, 0, 0.1, 0, 0.78, 0.22, 0.78, stone)
  addLocalBox(glowB, cx, y0 + 1.66, cz, yaw, 0, 0.3, 0, 0.52, 0.56, 0.52, glowHex)
  addPrism(solidB, cx, y0 + 2.2, cz, 0.78, 0.78, 0.14, 0.14, 0.52, 4, darkStone, yaw + PI * 0.25)
  addBlob(solidB, cx, y0 + 2.78, cz, 0.16, 0.18, 0.16, stone, 0, 0.06, 3)
}

function batchQuadSafe(batch, b, p0, p1, p2, p3, rgb) {
  batch.quad(b, p0, p1, p2, p3, rgb)
}

function roundCount(base, scale, lo, hi) {
  return clamp(Math.round(base * scale), lo, hi)
}

// ---------------------------------------------------------------------------
// Public Entry Point
// ---------------------------------------------------------------------------
const BIOME_IDS = ['canyon', 'dunes', 'marsh', 'maple', 'snow', 'rain', 'coast', 'sakura']
const BUILDERS = [
  buildCanyon,   // 0: canyon (gravel) — red sandstone mesas, arches & cacti
  buildDunes,    // 1: dunes (gravel) — windswept dunes & oasis palms
  buildMarsh,    // 2: marsh (wet) — sunken wetland cypress & wooden stilt houses
  buildMaple,    // 3: maple (asphalt) — crimson maple valley & temple bridge architecture
  buildSnow,     // 4: snow (snow) — alpine snow peaks, chalet & chairlifts
  buildRainCity, // 5: rain (wet, night skyline) — skyscrapers, viaducts, luminous windows & signs
  buildCoast,    // 6: coast (asphalt) — sailboat coast, lighthouse & sailing boats over seaside water
  buildSakura,   // 7: sakura (asphalt) — pink cherry ridge, pagoda & blossom groves
]

export function addLandmarks({ group, biome, random, tex, length, pose, height, locate }) {
  if (!group || !pose || !height || !locate || !(length > 0)) return
  let idx = typeof biome === 'number' ? biome : BIOME_IDS.indexOf(String(biome))
  if (!(idx >= 0 && idx < BUILDERS.length)) idx = 0
  const env = createStageEnv({ group, random, tex, length, pose, height, locate })
  BUILDERS[idx](env)
}
