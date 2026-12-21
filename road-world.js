import * as T from 'three'

const { PI, sin, cos, abs, min, max, sqrt, hypot, atan2, floor, ceil } = Math
const TAU = PI * 2

// Road dimensions & key Kemu 3 coordinates (metres, y=0 flat, north=-Z, east=+X)
const HW = 7.0
const CURB_W = 0.26
const CURB_H = 0.15
const WALK_W = 4.2
const WALK_Y = 0.145
const FILLET_R = 7.5
const MARK_Y = 0.012

// Broad C1-smooth U-turn bulb centered at (620, -2050)
const BULB_CX = 620
const BULB_CZ = -2050
const BULB_R = 16.5
const BULB_FILLET = 8.0
const BULB_FX = HW + BULB_FILLET // 15.0
const BULB_FZ = sqrt((BULB_R + BULB_FILLET) ** 2 - BULB_FX ** 2) // ~19.3714
const BULB_ALPHA = atan2(BULB_FZ, BULB_FX)
const BULB_START_Z = BULB_CZ + BULB_FZ // ~-2030.6286

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}

function hash2(ix, iz) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) | 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

function vnoise(x, z) {
  const ix = floor(x), iz = floor(z), fx = x - ix, fz = z - iz
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz), b = hash2(ix + 1, iz)
  const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1)
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

function fbm(x, z) {
  let v = 0, amp = 0.54, freq = 1
  for (let i = 0; i < 4; i++) {
    v += amp * vnoise(x * freq, z * freq)
    freq *= 2.04
    amp *= 0.48
  }
  return v
}

function mkGeo(pos, idx, nor, uv, col) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  if (nor) g.setAttribute('normal', new T.BufferAttribute(nor, 3))
  if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  if (col) g.setAttribute('color', new T.BufferAttribute(col, 3))
  if (idx) g.setIndex(idx instanceof T.BufferAttribute ? idx : new T.BufferAttribute(idx, 1))
  if (!nor) g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

function mergeGeos(list, wantUV = true, wantCol = false) {
  if (!list.length) return null
  let totV = 0, totI = 0
  for (const g of list) {
    const vc = g.attributes.position.count
    totV += vc
    totI += g.index ? g.index.count : vc
  }
  const pos = new Float32Array(totV * 3)
  const nor = new Float32Array(totV * 3)
  const uv = wantUV ? new Float32Array(totV * 2) : null
  const col = wantCol ? new Float32Array(totV * 3) : null
  const idx = totV > 65535 ? new Uint32Array(totI) : new Uint16Array(totI)

  let vOff = 0, iOff = 0
  for (let gi = 0; gi < list.length; gi++) {
    const g = list[gi]
    if (!g.attributes.normal) g.computeVertexNormals()
    const p = g.attributes.position, n = g.attributes.normal, vc = p.count
    pos.set(p.array, vOff * 3)
    nor.set(n.array, vOff * 3)
    if (wantUV && g.attributes.uv) uv.set(g.attributes.uv.array, vOff * 2)
    if (wantCol) {
      if (g.attributes.color) col.set(g.attributes.color.array, vOff * 3)
      else for (let k = 0; k < vc * 3; k++) col[vOff * 3 + k] = 1
    }
    if (g.index) {
      const ia = g.index.array
      for (let k = 0; k < ia.length; k++) idx[iOff++] = ia[k] + vOff
    } else {
      for (let k = 0; k < vc; k++) idx[iOff++] = k + vOff
    }
    vOff += vc
    g.dispose()
  }
  return mkGeo(pos, idx, nor, uv, col)
}

function colorizeGeo(g, hex) {
  const c = new T.Color(hex)
  const vc = g.attributes.position.count
  const arr = new Float32Array(vc * 3)
  for (let i = 0; i < vc; i++) {
    arr[i * 3] = c.r
    arr[i * 3 + 1] = c.g
    arr[i * 3 + 2] = c.b
  }
  g.setAttribute('color', new T.BufferAttribute(arr, 3))
  return g
}

// Flat horizontal quad with upward +Y normal and world-space UV
function makeXZRect(x0, z0, x1, z1, y, uvScale = 14) {
  const xa = min(x0, x1), xb = max(x0, x1)
  const za = min(z0, z1), zb = max(z0, z1)
  const pos = new Float32Array([
    xa, y, za,
    xa, y, zb,
    xb, y, zb,
    xb, y, za,
  ])
  const nor = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0])
  const uv = new Float32Array([
    xa / uvScale, za / uvScale,
    xa / uvScale, zb / uvScale,
    xb / uvScale, zb / uvScale,
    xb / uvScale, za / uvScale,
  ])
  return mkGeo(pos, new Uint16Array([0, 1, 2, 0, 2, 3]), nor, uv)
}

// Push an upward-facing XZ quad onto raw arrays (for road markings)
function pushMarkQuad(pos, idx, x0, z0, x1, z1, y = MARK_Y) {
  const b = pos.length / 3
  const xa = min(x0, x1), xb = max(x0, x1)
  const za = min(z0, z1), zb = max(z0, z1)
  pos.push(xa, y, za, xa, y, zb, xb, y, zb, xb, y, za)
  idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
}

// Push arbitrary rotated XZ polygon (convex, auto-wound upward +Y)
function pushMarkPoly(pos, idx, pts, y = MARK_Y) {
  if (pts.length < 3) return
  const b = pos.length / 3
  for (const [x, z] of pts) pos.push(x, y, z)
  const [x0, z0] = pts[0]
  for (let i = 1; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[i + 1]
    const crossY = (z1 - z0) * (x2 - x0) - (x1 - x0) * (z2 - z0)
    if (crossY >= 0) idx.push(b, b + i, b + i + 1)
    else idx.push(b, b + i + 1, b + i)
  }
}

// Build a ribbon strip along 2D polyline + outward normals: top flat surface (and optional vertical faces)
function makeRibbon(pts, norms, off0, off1, yTop, yBot = null, uvScale = 4, colorFn = null) {
  const n = pts.length
  const pos = [], nor = [], uv = [], col = colorFn ? [] : null, idx = []
  let dist = 0
  const dists = [0]
  for (let i = 1; i < n; i++) {
    dist += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    dists.push(dist)
  }
  const addQuadOriented = (a, b, c, d, nx, ny, nz, uA, uB, uC, uD, hex) => {
    const base = pos.length / 3
    pos.push(...a, ...b, ...c, ...d)
    nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz)
    uv.push(...uA, ...uB, ...uC, ...uD)
    if (col) {
      const tc = new T.Color(hex)
      for (let k = 0; k < 4; k++) col.push(tc.r, tc.g, tc.b)
    }
    // Verify winding matches (nx, ny, nz)
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2]
    const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2]
    const cx = e1y * e2z - e1z * e2y
    const cy = e1z * e2x - e1x * e2z
    const cz = e1x * e2y - e1y * e2x
    if (cx * nx + cy * ny + cz * nz >= 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    else idx.push(base, base + 2, base + 1, base, base + 3, base + 2)
  }

  for (let i = 0; i < n - 1; i++) {
    const [x0, z0] = pts[i], [nx0, nz0] = norms[i]
    const [x1, z1] = pts[i + 1], [nx1, nz1] = norms[i + 1]
    const ax0 = x0 + nx0 * off0, az0 = z0 + nz0 * off0
    const bx0 = x0 + nx0 * off1, bz0 = z0 + nz0 * off1
    const ax1 = x1 + nx1 * off0, az1 = z1 + nz1 * off0
    const bx1 = x1 + nx1 * off1, bz1 = z1 + nz1 * off1
    const s0 = dists[i] / uvScale, s1 = dists[i + 1] / uvScale
    const w0 = off0 / uvScale, w1 = off1 / uvScale
    const hex = colorFn ? colorFn(dists[i], i) : 0xffffff

    // Top face
    addQuadOriented(
      [ax0, yTop, az0], [ax1, yTop, az1], [bx1, yTop, bz1], [bx0, yTop, bz0],
      0, 1, 0,
      [w0, s0], [w0, s1], [w1, s1], [w1, s0],
      hex
    )
    if (yBot !== null) {
      // Inner vertical face (facing -normal)
      const inx = -(nx0 + nx1) * 0.5, inz = -(nz0 + nz1) * 0.5
      const il = hypot(inx, inz) || 1
      addQuadOriented(
        [ax0, yBot, az0], [ax1, yBot, az1], [ax1, yTop, az1], [ax0, yTop, az0],
        inx / il, 0, inz / il,
        [0, s0], [0, s1], [0.25, s1], [0.25, s0],
        hex
      )
      // Outer vertical face (facing +normal)
      addQuadOriented(
        [bx0, yBot, bz0], [bx0, yTop, bz0], [bx1, yTop, bz1], [bx1, yBot, bz1],
        -inx / il, 0, -inz / il,
        [0, s0], [0.25, s0], [0.25, s1], [0, s1],
        hex
      )
    }
  }
  const idxArr = pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)
  return mkGeo(new Float32Array(pos), idxArr, new Float32Array(nor), new Float32Array(uv), col ? new Float32Array(col) : null)
}

// Compute the exact C1-smooth U-turn bulb boundary polyline and outward unit normals
function computeBulbBoundary() {
  const pts = [], norms = []
  const segF = 10, segB = 34
  // 1. East flare arc: center (BULB_CX + 15, BULB_START_Z), radius 8, phi from PI to PI + BULB_ALPHA
  const efx = BULB_CX + BULB_FX, efz = BULB_START_Z
  for (let i = 0; i <= segF; i++) {
    const phi = PI + (i / segF) * BULB_ALPHA
    pts.push([efx + BULB_FILLET * cos(phi), efz + BULB_FILLET * sin(phi)])
    norms.push([-cos(phi), -sin(phi)])
  }
  // 2. North bulb circle: center (BULB_CX, BULB_CZ), radius BULB_R, theta from +BULB_ALPHA down to -PI - BULB_ALPHA
  const th0 = BULB_ALPHA, th1 = -PI - BULB_ALPHA
  for (let i = 1; i <= segB; i++) {
    const th = th0 + (i / segB) * (th1 - th0)
    pts.push([BULB_CX + BULB_R * cos(th), BULB_CZ + BULB_R * sin(th)])
    norms.push([cos(th), sin(th)])
  }
  // 3. West flare arc: center (BULB_CX - 15, BULB_START_Z), radius 8, phi from -BULB_ALPHA to 0
  const wfx = BULB_CX - BULB_FX, wfz = BULB_START_Z
  for (let i = 1; i <= segF; i++) {
    const phi = -BULB_ALPHA + (i / segF) * BULB_ALPHA
    pts.push([wfx + BULB_FILLET * cos(phi), wfz + BULB_FILLET * sin(phi)])
    norms.push([-cos(phi), -sin(phi)])
  }
  return { pts, norms }
}

// Exact fillet arc for an intersection corner (ex, ez) with sidewalk quadrant (sx, sz)
function computeFilletArc(ex, ez, sx, sz, r = FILLET_R, segs = 10) {
  const fx = ex + sx * r, fz = ez + sz * r
  const pts = [], norms = []
  for (let i = 0; i <= segs; i++) {
    const phi = (i / segs) * (PI * 0.5)
    pts.push([fx - sx * r * cos(phi), fz - sz * r * sin(phi)])
    norms.push([sx * cos(phi), sz * sin(phi)])
  }
  return { pts, norms, fx, fz }
}

// Master geometric road-clearance check: returns true if (x, z) is safely >= margin outside ALL roads, fillets, and U-turn bulb
function isClearOfRoad(x, z, margin = 0) {
  const hw = HW + margin
  // Stretch 1 (north-south x=0, z in [-1200, +180])
  if (abs(x) < hw && z > -1205 - margin && z < 185 + margin) return false
  // Cross street at z=-720 (x in [-180, +180])
  if (abs(z + 720) < hw && abs(x) < 185 + margin) return false
  // Stretch 2 & west continuation (z=-1050, x in [-180, +627])
  if (abs(z + 1050) < hw && x > -185 - margin && x < 627 + margin) return false
  // Stretch 3/4 & south continuation (x=620, z in [-2050, -840])
  if (abs(x - 620) < hw && z > -2050 - margin && z < -835 + margin) return false
  // Broad U-turn bulb & flare envelope at (620, -2050)
  if (hypot(x - BULB_CX, z - BULB_CZ) < BULB_R + margin) return false
  if (z <= BULB_START_Z + margin && z >= BULB_CZ && abs(x - BULB_CX) < BULB_R + margin) return false
  // Intersection corner fillets (conservatively clear out corner boxes)
  for (const [ix, iz, skipEast] of [[0, -720, false], [0, -1050, false], [620, -1050, true]]) {
    const dx = x - ix, dz = z - iz
    if (skipEast && dx > 0) continue
    if (abs(dx) < HW + FILLET_R && abs(dz) < HW + FILLET_R) {
      const fx = ix + (dx >= 0 ? 1 : -1) * (HW + FILLET_R)
      const fz = iz + (dz >= 0 ? 1 : -1) * (HW + FILLET_R)
      if (hypot(x - fx, z - fz) > FILLET_R - margin) return false
    }
  }
  return true
}

// Check if (x, z) is in the ocean or beach (east of coastal boardwalk or north of U-turn plaza)
function isInWaterOrBeach(x, z, margin = 0) {
  if (x > 633 - margin) return true
  if (z < -2074 + margin) return true
  return false
}

export function roadWorld({ scene, tex }) {
  const group = new T.Group()
  group.name = 'kemu3-road-world'
  scene.add(group)

  const mkTex = tex || ((w, h, draw) => {
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    draw(c.getContext('2d'))
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    return t
  })

  // Deterministic PRNG for reproducible city layout
  let seed = 20260319
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pick = a => a[floor(rand() * a.length)]

  const dummy = new T.Object3D()
  dummy.rotation.order = 'YXZ'
  const tmpCol = new T.Color()
  const addMesh = (geo, mat, recv = true, cast = false) => {
    const m = new T.Mesh(geo, mat)
    m.receiveShadow = recv
    m.castShadow = cast
    group.add(m)
    return m
  }

  const buildIM = (geo, mat, list, cast = false, recv = true) => {
    if (!list.length) return null
    const im = new T.InstancedMesh(geo, mat, list.length)
    let colored = false
    for (let i = 0; i < list.length; i++) {
      const e = list[i]
      dummy.position.set(e[0], e[1], e[2])
      dummy.rotation.set(e[7] || 0, e[6] || 0, e[8] || 0)
      dummy.scale.set(e[3], e[4], e[5])
      dummy.updateMatrix()
      im.setMatrixAt(i, dummy.matrix)
      if (e[9] !== undefined) {
        im.setColorAt(i, tmpCol.setHex(e[9]))
        colored = true
      }
    }
    im.instanceMatrix.needsUpdate = true
    if (colored && im.instanceColor) im.instanceColor.needsUpdate = true
    im.computeBoundingSphere()
    im.castShadow = cast
    im.receiveShadow = recv
    group.add(im)
    return im
  }

  // =========================================================================
  // 1. PROCEDURAL TEXTURES & BILINGUAL ATLASES
  // =========================================================================

  // Sunlit coastal asphalt texture (seamless, rich fine mineral aggregate)
  const asphaltTex = mkTex(512, 512, c => {
    c.fillStyle = '#474d55'
    c.fillRect(0, 0, 512, 512)
    const img = c.getImageData(0, 0, 512, 512), d = img.data
    let s = 918273
    const nr = () => (s = (s * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 512 * 512; i++) {
      const g = nr()
      const base = 66 + (g * 22) | 0
      const warm = nr() > 0.85 ? 8 : 0
      const o = i * 4
      d[o] = base + warm
      d[o + 1] = base + 3 + (warm >> 1)
      d[o + 2] = base + 9
      d[o + 3] = 255
    }
    c.putImageData(img, 0, 0)
    // Subtle sunlit aggregate patches & weathered tar seams
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = i % 3 === 0 ? 'rgba(245,238,224,0.06)' : 'rgba(20,24,32,0.08)'
      c.fillRect(nr() * 512, nr() * 512, 1 + nr() * 6, 1 + nr() * 3)
    }
    c.strokeStyle = 'rgba(24,28,34,0.16)'
    c.lineWidth = 1.5
    for (let i = 0; i < 6; i++) {
      let x = nr() * 512, y = nr() * 512
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 5; k++) { x += (nr() - 0.5) * 48; y += (nr() - 0.5) * 48; c.lineTo(x, y) }
      c.stroke()
    }
  })
  asphaltTex.wrapS = asphaltTex.wrapT = T.RepeatWrapping
  asphaltTex.anisotropy = 8

  // Sunlit coastal granite sidewalk tile texture
  const sidewalkTex = mkTex(512, 512, c => {
    c.fillStyle = '#d4cfc3'
    c.fillRect(0, 0, 512, 512)
    const step = 64
    let s = 44123
    const nr = () => (s = (s * 16807) % 2147483647) / 2147483647
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        const v = 204 + ((nr() - 0.5) * 18) | 0
        c.fillStyle = `rgb(${v + 6},${v + 2},${v - 7})`
        c.fillRect(col * step + 2, r * step + 2, step - 4, step - 4)
      }
    }
    c.strokeStyle = 'rgba(110,104,95,0.45)'
    c.lineWidth = 2
    for (let i = 0; i <= 8; i++) {
      c.beginPath(); c.moveTo(i * step, 0); c.lineTo(i * step, 512); c.stroke()
      c.beginPath(); c.moveTo(0, i * step); c.lineTo(512, i * step); c.stroke()
    }
  })
  sidewalkTex.wrapS = sidewalkTex.wrapT = T.RepeatWrapping
  sidewalkTex.anisotropy = 4

  // Coastal storefront & residential facade texture
  const facadeTex = mkTex(512, 512, c => {
    c.fillStyle = '#ede6d8'
    c.fillRect(0, 0, 512, 512)
    // Subtle plaster variation & floor ledges
    for (let row = 0; row < 4; row++) {
      const y = row * 128
      c.fillStyle = 'rgba(160,150,136,0.28)'
      c.fillRect(0, y, 512, 7)
      c.fillStyle = 'rgba(255,252,245,0.5)'
      c.fillRect(0, y + 7, 512, 3)
      for (let col = 0; col < 4; col++) {
        const x = col * 128 + 18, wy = y + 24, ww = 92, wh = 82
        // Recessed shadow frame
        c.fillStyle = '#9aa0a6'
        c.fillRect(x - 4, wy - 4, ww + 8, wh + 8)
        // Coastal sky-reflecting window glass
        const g = c.createLinearGradient(x, wy, x, wy + wh)
        g.addColorStop(0, '#5a8ab0')
        g.addColorStop(0.55, '#3b6484')
        g.addColorStop(1, '#264359')
        c.fillStyle = g
        c.fillRect(x, wy, ww, wh)
        // Sunlit diagonal reflection highlight
        c.fillStyle = 'rgba(235,248,255,0.22)'
        c.beginPath()
        c.moveTo(x, wy + 22); c.lineTo(x + 42, wy); c.lineTo(x + 68, wy); c.lineTo(x, wy + 50)
        c.closePath(); c.fill()
        // Mullions & balcony rail hint
        c.fillStyle = '#d9dee2'
        c.fillRect(x + ww * 0.5 - 2, wy, 4, wh)
        c.fillRect(x, wy + wh * 0.62, ww, 4)
        c.fillStyle = '#b4aba0'
        c.fillRect(x - 6, wy + wh + 2, ww + 12, 7)
      }
    }
  })
  facadeTex.wrapS = facadeTex.wrapT = T.RepeatWrapping
  facadeTex.anisotropy = 4

  // Sleek coastal highrise glass curtain-wall texture
  const towerTex = mkTex(512, 512, c => {
    const bg = c.createLinearGradient(0, 0, 0, 512)
    bg.addColorStop(0, '#7ab0d4')
    bg.addColorStop(0.5, '#5b90b8')
    bg.addColorStop(1, '#3f6e94')
    c.fillStyle = bg
    c.fillRect(0, 0, 512, 512)
    for (let r = 0; r < 8; r++) {
      const y = r * 64
      // Floor slab spandrel
      c.fillStyle = '#2d4760'
      c.fillRect(0, y, 512, 16)
      c.fillStyle = '#c8d8e4'
      c.fillRect(0, y + 16, 512, 3)
      for (let col = 0; col < 8; col++) {
        const x = col * 64
        const shade = ((r * 7 + col * 13) % 5) * 0.045
        c.fillStyle = `rgba(240,250,255,${0.08 + shade})`
        c.fillRect(x + 4, y + 20, 56, 40)
        c.fillStyle = 'rgba(215,228,238,0.45)'
        c.fillRect(x, y, 3, 64)
      }
    }
  })
  towerTex.wrapS = towerTex.wrapT = T.RepeatWrapping
  towerTex.repeat.set(2, 3)
  towerTex.anisotropy = 4

  // Sparkling coastal ocean water ripple texture
  const waterTex = mkTex(512, 512, c => {
    c.fillStyle = '#1f88a8'
    c.fillRect(0, 0, 512, 512)
    let s = 77113
    const nr = () => (s = (s * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 480; i++) {
      const x = nr() * 512, y = nr() * 512, w = 22 + nr() * 68, h = 2 + nr() * 4
      c.fillStyle = i % 3 === 0 ? 'rgba(180,242,255,0.22)' : 'rgba(12,78,108,0.20)'
      c.fillRect(x, y, w, h)
      if (x + w > 512) c.fillRect(x - 512, y, w, h)
    }
    for (let i = 0; i < 240; i++) {
      const x = nr() * 512, y = nr() * 512
      c.fillStyle = 'rgba(255,253,240,0.35)'
      c.fillRect(x, y, 5 + nr() * 14, 1.5)
    }
  })
  waterTex.wrapS = waterTex.wrapT = T.RepeatWrapping
  waterTex.anisotropy = 4

  // Soft radial glow halo for traffic signals, amber beacons & headlights
  const haloTex = mkTex(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.24, 'rgba(255,255,255,0.75)')
    g.addColorStop(0.55, 'rgba(255,255,255,0.18)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })

  // Bilingual Road Sign & Gantry Atlas (1024 x 1024)
  const SIGN_RECTS = {}
  const signAtlas = mkTex(1024, 1024, c => {
    const FONT = '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
    c.fillStyle = '#0d5ea6'
    c.fillRect(0, 0, 1024, 1024)

    const banner = (key, col, row, bg, border, zh, en, arrow = '') => {
      const x = col * 512, y = row * 128
      SIGN_RECTS[key] = [x, y, 512, 128]
      c.fillStyle = bg
      c.fillRect(x, y, 512, 128)
      c.strokeStyle = border
      c.lineWidth = 6
      c.strokeRect(x + 6, y + 6, 500, 116)
      c.fillStyle = '#ffffff'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = `900 44px ${FONT}`
      c.fillText((arrow ? arrow + '  ' : '') + zh, x + 256, y + 48, 476)
      c.fillStyle = 'rgba(255,255,255,0.92)'
      c.font = `700 22px Arial, ${FONT}`
      c.fillText(en, x + 256, y + 96, 476)
    }

    // Top 6 gantry banners (y: 0..384)
    banner('startGantry', 0, 0, '#0c5ca6', '#ffd25a', '科目三 · 滨海路考起点', 'KEMU 3 COASTAL EXAM START')
    banner('rightGantry', 1, 0, '#0c5ca6', '#ffffff', '海风路 · 右转外道', 'TURN RIGHT · HAIFENG RD', '↱')
    banner('laneGantry', 0, 1, '#0c5ca6', '#ffffff', '变更车道区 · 注意观察', 'LANE CHANGE ZONE · CHECK MIRRORS', '↰')
    banner('leftGantry', 1, 1, '#0c5ca6', '#ffffff', '滨海大道 · 左转内道', 'TURN LEFT · BINHAI BLVD', '↰')
    banner('straightGantry', 0, 2, '#0c5ca6', '#ffffff', '直线行驶 · 滨海大道', 'STRAIGHT DRIVING · BINHAI BLVD', '↑')
    banner('finishGantry', 1, 2, '#0a7a64', '#ffdc70', '科目三终点 · 靠边停车', 'EXAM FINISH · PULL OVER', '★')

    // Middle 8 square road signs (y: 384..896, 256x256 each)
    const sqSign = (key, col, row, drawFn) => {
      const x = col * 256, y = 384 + row * 256
      SIGN_RECTS[key] = [x, y, 256, 256]
      c.save()
      c.translate(x, y)
      drawFn(c)
      c.restore()
    }

    const drawBlueBase = (ctx, zh, en) => {
      ctx.fillStyle = '#0d5ea6'; ctx.fillRect(0, 0, 256, 256)
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, 236, 236)
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = `900 32px ${FONT}`; ctx.fillText(zh, 128, 194, 224)
      ctx.font = `700 18px Arial,sans-serif`; ctx.fillText(en, 128, 226, 224)
    }

    const drawWarnBase = (ctx, zh, en) => {
      ctx.fillStyle = '#f5be19'; ctx.fillRect(0, 0, 256, 256)
      ctx.strokeStyle = '#181a1f'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 236, 236)
      // Warning triangle
      ctx.beginPath(); ctx.moveTo(128, 26); ctx.lineTo(222, 166); ctx.lineTo(34, 166); ctx.closePath()
      ctx.fillStyle = '#ffd036'; ctx.fill()
      ctx.lineWidth = 11; ctx.lineJoin = 'round'; ctx.strokeStyle = '#181a1f'; ctx.stroke()
      ctx.fillStyle = '#14171c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = `900 30px ${FONT}`; ctx.fillText(zh, 128, 198, 224)
      ctx.font = `700 17px Arial,sans-serif`; ctx.fillText(en, 128, 228, 224)
    }

    // 1. Crosswalk
    sqSign('crosswalk', 0, 0, ctx => {
      drawBlueBase(ctx, '人行横道', 'CROSSWALK')
      ctx.beginPath(); ctx.moveTo(128, 26); ctx.lineTo(214, 162); ctx.lineTo(42, 162); ctx.closePath()
      ctx.fillStyle = '#ffffff'; ctx.fill()
      ctx.fillStyle = '#152030'
      for (let i = 0; i < 5; i++) ctx.fillRect(66 + i * 26, 136, 16, 20)
      ctx.beginPath(); ctx.arc(128, 72, 11, 0, TAU); ctx.fill()
      ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.strokeStyle = '#152030'
      ctx.beginPath()
      ctx.moveTo(128, 86); ctx.lineTo(128, 118); ctx.lineTo(110, 144)
      ctx.moveTo(128, 114); ctx.lineTo(146, 142)
      ctx.moveTo(106, 106); ctx.lineTo(128, 94); ctx.lineTo(150, 108)
      ctx.stroke()
    })

    // 2. School Zone Warning
    sqSign('school', 1, 0, ctx => {
      drawWarnBase(ctx, '学校区域 30', 'SCHOOL ZONE')
      ctx.fillStyle = '#181a1f'
      // Two stylized children silhouettes
      ctx.beginPath(); ctx.arc(110, 92, 10, 0, TAU); ctx.arc(146, 102, 8.5, 0, TAU); ctx.fill()
      ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.strokeStyle = '#181a1f'
      ctx.beginPath()
      ctx.moveTo(110, 104); ctx.lineTo(110, 134); ctx.lineTo(96, 154)
      ctx.moveTo(110, 132); ctx.lineTo(124, 154)
      ctx.moveTo(94, 118); ctx.lineTo(126, 116)
      ctx.moveTo(146, 112); ctx.lineTo(146, 138); ctx.lineTo(136, 154)
      ctx.moveTo(146, 136); ctx.lineTo(158, 154)
      ctx.stroke()
    })

    // 3. Traffic Signal Ahead
    sqSign('signalAhead', 2, 0, ctx => {
      drawWarnBase(ctx, '前方信号灯', 'TRAFFIC LIGHT')
      ctx.fillStyle = '#1e2228'
      ctx.fillRect(108, 66, 40, 88)
      const cols = ['#ef2b24', '#f8b922', '#19cf64']
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = cols[i]
        ctx.beginPath(); ctx.arc(128, 84 + i * 26, 10, 0, TAU); ctx.fill()
      }
    })

    // 4. Bus Stop
    sqSign('busStop', 3, 0, ctx => {
      drawBlueBase(ctx, '公交车站', 'BUS STOP')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(62, 42, 132, 94)
      ctx.fillStyle = '#0d5ea6'
      ctx.fillRect(72, 54, 112, 44)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(76, 136, 22, 16); ctx.fillRect(158, 136, 22, 16)
      ctx.fillStyle = '#0d5ea6'
      ctx.beginPath(); ctx.arc(86, 118, 8, 0, TAU); ctx.arc(170, 118, 8, 0, TAU); ctx.fill()
    })

    // 5. Oncoming Traffic
    sqSign('oncoming', 0, 1, ctx => {
      drawWarnBase(ctx, '注意会车', 'ONCOMING')
      ctx.fillStyle = '#181a1f'
      // Up & down bold arrows
      ctx.fillRect(98, 92, 14, 58)
      ctx.beginPath(); ctx.moveTo(105, 70); ctx.lineTo(84, 98); ctx.lineTo(126, 98); ctx.closePath(); ctx.fill()
      ctx.fillRect(144, 72, 14, 58)
      ctx.beginPath(); ctx.moveTo(151, 152); ctx.lineTo(130, 124); ctx.lineTo(172, 124); ctx.closePath(); ctx.fill()
    })

    // 6. Gear Shifting Zone
    sqSign('gearZone', 1, 1, ctx => {
      drawBlueBase(ctx, '加减挡路段', 'GEAR SHIFT')
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10; ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(76, 52); ctx.lineTo(76, 140)
      ctx.moveTo(128, 52); ctx.lineTo(128, 140)
      ctx.moveTo(180, 52); ctx.lineTo(180, 140)
      ctx.moveTo(76, 96); ctx.lineTo(180, 96)
      ctx.stroke()
      ctx.fillStyle = '#ffd25a'; ctx.font = '900 26px Arial'
      ctx.fillText('1', 76, 36); ctx.fillText('3', 128, 36); ctx.fillText('5', 180, 36)
      ctx.fillText('2', 76, 158); ctx.fillText('4', 128, 158)
    })

    // 7. U-Turn Sign
    sqSign('uturn', 2, 1, ctx => {
      drawBlueBase(ctx, '允许掉头', 'U-TURN')
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 18; ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(164, 152); ctx.lineTo(164, 86)
      ctx.arc(128, 86, 36, 0, PI, true)
      ctx.lineTo(92, 128)
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath(); ctx.moveTo(92, 154); ctx.lineTo(66, 118); ctx.lineTo(118, 118); ctx.closePath(); ctx.fill()
    })

    // 8. Speed / Straight Caution
    sqSign('overtake', 3, 1, ctx => {
      drawBlueBase(ctx, '超车路段', 'OVERTAKING')
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 12; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(154, 152); ctx.lineTo(154, 62); ctx.stroke()
      ctx.strokeStyle = '#ffd25a'
      ctx.beginPath()
      ctx.moveTo(154, 148)
      ctx.bezierCurveTo(154, 118, 96, 126, 96, 96)
      ctx.bezierCurveTo(96, 68, 146, 68, 146, 48)
      ctx.stroke()
      ctx.fillStyle = '#ffd25a'
      ctx.beginPath(); ctx.moveTo(146, 32); ctx.lineTo(126, 60); ctx.lineTo(166, 60); ctx.closePath(); ctx.fill()
    })

    // Bottom 4 wide plaques (y: 896..1024, 256x128 each)
    const wideSign = (key, col, drawFn) => {
      const x = col * 256, y = 896
      SIGN_RECTS[key] = [x, y, 256, 128]
      c.save(); c.translate(x, y); drawFn(c); c.restore()
    }

    wideSign('pullOver', 0, ctx => {
      ctx.fillStyle = '#0d5ea6'; ctx.fillRect(0, 0, 256, 128)
      ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 244, 116)
      ctx.fillStyle = '#ffd25a'; ctx.font = '900 54px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText('P', 46, 66)
      ctx.fillStyle = '#ffffff'; ctx.font = `900 32px ${FONT}`; ctx.fillText('靠边停车', 158, 46, 165)
      ctx.font = '700 18px Arial'; ctx.fillText('PULL OVER ZONE', 158, 88, 165)
    })

    wideSign('busBoard', 1, ctx => {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 256, 128)
      ctx.fillStyle = '#0f8c7a'; ctx.fillRect(0, 0, 256, 42)
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = `900 22px ${FONT}`; ctx.fillText('海滨大道站 · Binhai Ave', 128, 22, 240)
      ctx.fillStyle = '#18344a'; ctx.font = `900 20px ${FONT}`
      ctx.fillText('18路  ·  32路  ·  66路', 128, 66, 236)
      ctx.strokeStyle = '#0f8c7a'; ctx.lineWidth = 4
      ctx.beginPath(); ctx.moveTo(26, 98); ctx.lineTo(230, 98); ctx.stroke()
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i === 2 ? '#e8412c' : '#0f8c7a'
        ctx.beginPath(); ctx.arc(34 + i * 38, 98, i === 2 ? 7 : 5, 0, TAU); ctx.fill()
      }
    })

    wideSign('schoolGate', 2, ctx => {
      ctx.fillStyle = '#a82a22'; ctx.fillRect(0, 0, 256, 128)
      ctx.strokeStyle = '#ffd978'; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 244, 116)
      ctx.fillStyle = '#fff8e2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = `900 34px ${FONT}`; ctx.fillText('海滨实验小学', 128, 48, 232)
      ctx.fillStyle = '#ffd978'; ctx.font = '700 17px Arial'
      ctx.fillText('HAIBIN PRIMARY SCHOOL', 128, 92, 232)
    })

    wideSign('chevron', 3, ctx => {
      ctx.fillStyle = '#f5be19'; ctx.fillRect(0, 0, 256, 128)
      ctx.strokeStyle = '#15181e'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 248, 120)
      ctx.fillStyle = '#15181e'
      for (const cx of [70, 142, 214]) {
        ctx.beginPath()
        ctx.moveTo(cx - 42, 64); ctx.lineTo(cx - 10, 20); ctx.lineTo(cx + 16, 20)
        ctx.lineTo(cx - 16, 64); ctx.lineTo(cx + 16, 108); ctx.lineTo(cx - 10, 108)
        ctx.closePath(); ctx.fill()
      }
    })
  })
  signAtlas.anisotropy = 8

  // Shopfront & Street Name Bilingual Atlas (1024 x 512, 4x4 grid of 256x128)
  const SHOP_ITEMS = [
    ['#137c6d', '#fff9eb', '海风茶饮', 'COASTAL TEA'],
    ['#c96a24', '#fff8e8', '阳光烘焙', 'SUNNY BAKERY'],
    ['#1660a8', '#ffffff', '滨海24h便利', 'BINHAI MART'],
    ['#b83428', '#fff5de', '渔港海鲜面', 'HARBOR NOODLES'],
    ['#213b54', '#f6d186', '海角咖啡', 'CAPE CAFÉ'],
    ['#296958', '#f8f5ea', '岛屿书屋', 'ISLAND BOOKS'],
    ['#d9583e', '#ffffff', '鲜果时光', 'FRESH FRUIT'],
    ['#e09a1e', '#1c2430', '单车驿站', 'BIKE STATION'],
    ['#288bb8', '#fff4f8', '海盐冰激凌', 'SEA SALT GELATO'],
    ['#1b8754', '#ffffff', '仁心大药房', 'PHARMACY'],
    ['#143b4b', '#ffb248', 'iKun驾校 · 考场', 'IKUN EXAM CENTER'],
    ['#1f344d', '#f2cf84', '滨海度假酒店', 'SEAVIEW HOTEL'],
    ['#157548', '#ffffff', '朝阳大道', 'Chaoyang Ave'],
    ['#157548', '#ffffff', '海风路', 'Haifeng Rd'],
    ['#157548', '#ffffff', '滨海大道', 'Binhai Blvd'],
    ['#0d5ea6', '#ffd25a', '靠边停车区', 'PULL OVER ZONE'],
  ]
  const shopAtlas = mkTex(1024, 512, c => {
    const FONT = '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
    SHOP_ITEMS.forEach(([bg, fg, zh, en], i) => {
      const col = i % 4, row = floor(i / 4), x = col * 256, y = row * 128
      c.fillStyle = bg; c.fillRect(x, y, 256, 128)
      c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 4; c.strokeRect(x + 5, y + 5, 246, 118)
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = `900 34px ${FONT}`; c.fillText(zh, x + 128, y + 48, 232)
      c.font = '700 18px Arial,sans-serif'; c.fillText(en, x + 128, y + 92, 232)
    })
  })
  shopAtlas.anisotropy = 4

  function makeAtlasPlane(w, h, rect, texW, texH) {
    const g = new T.PlaneGeometry(w, h)
    const [px, py, pw, ph] = rect
    const u0 = (px + 2) / texW, u1 = (px + pw - 2) / texW
    const v1 = 1 - (py + 2) / texH, v0 = 1 - (py + ph - 2) / texH
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
    }
    return g
  }

  // =========================================================================
  // 2. LAND APRON, SPARKLING OCEAN, GOLDEN BEACH & GREEN COASTAL HILLS
  // =========================================================================

  // Sunny coastal land ground apron (y = -0.10, stops cleanly behind eastern seawall & northern bay)
  const landMat = new T.MeshStandardMaterial({ color: 0x6f9e59, roughness: 0.94, envMapIntensity: 0.3 })
  addMesh(makeXZRect(-660, -2076, 634, 620, -0.10, 40), landMat, true, false)

  // Sparkling turquoise coastal ocean (east bay + north bay, non-overlapping)
  const waterMat = new T.MeshStandardMaterial({
    map: waterTex,
    color: 0x3eb0cc,
    roughness: 0.18,
    metalness: 0.22,
    envMapIntensity: 0.95,
  })
  const waterEast = makeXZRect(640, -2076, 1380, 420, -1.75, 28)
  const waterNorth = makeXZRect(-660, -2760, 1380, -2076, -1.75, 28)
  addMesh(mergeGeos([waterEast, waterNorth], true, false), waterMat, false, false)

  // Golden sandy beach sloping gently from coastal seawall into the turquoise sea
  {
    const segZ = 80, z0 = -2050, z1 = -780
    const bPos = [], bIdx = [], bCol = []
    const sandHi = new T.Color(0xeed7a3), sandMid = new T.Color(0xe3c386), sandWet = new T.Color(0xb89c6a)
    for (let i = 0; i <= segZ; i++) {
      const f = i / segZ, z = z0 + (z1 - z0) * f
      const wave = sin(z * 0.015) * 6 + cos(z * 0.037) * 3
      const xIn = 633.8
      const xMid = 653 + wave
      const xOut = 672 + wave
      bPos.push(xIn, -0.42, z, xMid, -1.42, z, xOut, -2.05, z)
      bCol.push(sandHi.r, sandHi.g, sandHi.b, sandMid.r, sandMid.g, sandMid.b, sandWet.r, sandWet.g, sandWet.b)
      if (i < segZ) {
        const a = i * 3, b = a + 3
        bIdx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2)
      }
    }
    addMesh(
      mkGeo(new Float32Array(bPos), new Uint16Array(bIdx), null, null, new Float32Array(bCol)),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.25 }),
      true,
      false
    )
    // Crisp white surf foam ribbon right along the shoreline
    const fPos = [], fIdx = []
    for (let i = 0; i <= segZ; i++) {
      const f = i / segZ, z = z0 + (z1 - z0) * f
      const xShore = 662 + sin(z * 0.015) * 6 + cos(z * 0.037) * 3
      fPos.push(xShore - 2.2, -1.72, z, xShore + 2.2, -1.72, z)
      if (i < segZ) {
        const a = i * 2, b = a + 2
        fIdx.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
    addMesh(
      mkGeo(new Float32Array(fPos), new Uint16Array(fIdx)),
      new T.MeshBasicMaterial({ color: 0xeaf9ff, transparent: true, opacity: 0.65, depthWrite: false }),
      false,
      false
    )
  }

  // Rolling green coastal hills & offshore headland (all positioned within cam.far = 480 of road corridors!)
  function buildHillCluster(xMin, xMax, zMin, zMax, step, peakList, baseY = -0.4) {
    const cols = ceil((xMax - xMin) / step), rows = ceil((zMax - zMin) / step)
    const nx = cols + 1, nz = rows + 1
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3)
    const cLow = new T.Color(0x5d8d47), cMid = new T.Color(0x46793c), cSun = new T.Color(0x7ca952), cRock = new T.Color(0x888476)
    const tmp = new T.Color()

    for (let r = 0; r < nz; r++) {
      const wz = zMin + r * step
      for (let c = 0; c < nx; c++) {
        const wx = xMin + c * step
        let h = 0
        for (const [px, pz, rx, rz, ph] of peakList) {
          const dx = (wx - px) / rx, dz = (wz - pz) / rz
          const d2 = dx * dx + dz * dz
          if (d2 < 6) h += ph * Math.exp(-d2)
        }
        const n = fbm(wx * 0.0085, wz * 0.0085)
        h *= 0.68 + 0.64 * n
        // Soft taper near cluster boundary so edges merge cleanly into ground/sea
        const ex = min(c / 2.2, (cols - c) / 2.2, r / 2.2, (rows - r) / 2.2, 1)
        const y = baseY + h * smoothstep(0, 1, ex)
        const id = (r * nx + c) * 3
        pos[id] = wx; pos[id + 1] = y; pos[id + 2] = wz

        const hiF = clamp(h / 55, 0, 1)
        tmp.copy(cLow).lerp(cMid, hiF * 0.6)
        if (n > 0.56) tmp.lerp(cSun, (n - 0.56) * 1.4)
        if (h > 42 && n < 0.42) tmp.lerp(cRock, 0.38)
        const br = 0.92 + 0.16 * hash2(c * 5 + 3, r * 5 + 7)
        col[id] = tmp.r * br; col[id + 1] = tmp.g * br; col[id + 2] = tmp.b * br
      }
    }
    const idx = new Uint16Array(cols * rows * 6)
    let p = 0
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * nx + c, b = a + 1, d = a + nx
        idx[p++] = a; idx[p++] = d; idx[p++] = b
        idx[p++] = b; idx[p++] = d; idx[p++] = d + 1
      }
    }
    return mkGeo(pos, idx, null, null, col)
  }

  const hillMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, envMapIntensity: 0.35 })
  // West coastal ridge framing Stretch 1 (180..420m west)
  addMesh(buildHillCluster(-450, -175, -1340, 240, 22, [
    [-310, 40, 110, 160, 58],
    [-335, -240, 120, 175, 76],
    [-290, -520, 115, 165, 64],
    [-345, -840, 125, 190, 82],
    [-310, -1140, 115, 170, 68],
  ]), hillMat, true, false)

  // Mid-North green coastal hills west of Stretch 3/4 (150..420m west of x=620)
  addMesh(buildHillCluster(120, 470, -2140, -1180, 22, [
    [290, -1340, 130, 150, 68],
    [320, -1620, 135, 165, 84],
    [260, -1900, 145, 175, 78],
    [375, -1990, 95, 125, 52],
  ]), hillMat, true, false)

  // Picturesque green offshore coastal headland / islands in the eastern bay (210..420m east of x=620)
  addMesh(buildHillCluster(800, 1080, -2120, -1240, 18, [
    [905, -1820, 75, 130, 46],
    [945, -1640, 72, 115, 38],
    [965, -1390, 68, 95, 29],
  ], -2.6), hillMat, true, false)

  // North distant emerald island beyond the U-turn bay (~240m north of bulb)
  addMesh(buildHillCluster(420, 820, -2420, -2210, 20, [
    [620, -2310, 130, 68, 44],
    [510, -2330, 90, 58, 34],
    [740, -2320, 85, 55, 31],
  ], -2.6), hillMat, true, false)

  // =========================================================================
  // 3. ASPHALT ROAD NETWORK (NON-OVERLAPPING, SEAMLESS WORLD UVs, C1 U-TURN BULB)
  // =========================================================================
  const asphaltMat = new T.MeshStandardMaterial({ map: asphaltTex, roughness: 0.90, metalness: 0.02, envMapIntensity: 0.35 })
  const bulb = computeBulbBoundary()

  function makeSpandrelGeo(ex, ez, sx, sz, r = FILLET_R, segs = 10) {
    const { pts } = computeFilletArc(ex, ez, sx, sz, r, segs)
    const pos = [ex, 0, ez], nor = [0, 1, 0], uv = [ex / 14, ez / 14], idx = []
    for (const [x, z] of pts) {
      pos.push(x, 0, z); nor.push(0, 1, 0); uv.push(x / 14, z / 14)
    }
    for (let i = 1; i < pts.length; i++) {
      const [x1, z1] = pts[i - 1], [x2, z2] = pts[i]
      const crossY = (z1 - ez) * (x2 - ex) - (x1 - ex) * (z2 - ez)
      if (crossY >= 0) idx.push(0, i, i + 1)
      else idx.push(0, i + 1, i)
    }
    return mkGeo(new Float32Array(pos), new Uint16Array(idx), new Float32Array(nor), new Float32Array(uv))
  }

  // Chunk 1: Stretch 1 + cross-street -720 + intersection (0, -1050) + fillets
  const road1Geos = [
    makeXZRect(-HW, -720 + HW, HW, 180, 0),            // South of -720 to +180
    makeXZRect(-HW, -720 - HW, HW, -720 + HW, 0),      // Intersection box (0, -720)
    makeXZRect(-180, -720 - HW, -HW, -720 + HW, 0),    // Cross-street West
    makeXZRect(HW, -720 - HW, 180, -720 + HW, 0),      // Cross-street East
    makeXZRect(-HW, -1050 + HW, HW, -720 - HW, 0),     // Between -720 and -1050
    makeXZRect(-HW, -1050 - HW, HW, -1050 + HW, 0),    // Intersection box (0, -1050)
    makeXZRect(-HW, -1200, HW, -1050 - HW, 0),         // Scenic continuation North
    makeXZRect(-180, -1050 - HW, -HW, -1050 + HW, 0),  // Scenic continuation West
  ]
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    road1Geos.push(makeSpandrelGeo(sx * HW, -720 + sz * HW, sx, sz))
    road1Geos.push(makeSpandrelGeo(sx * HW, -1050 + sz * HW, sx, sz))
  }
  addMesh(mergeGeos(road1Geos, true, false), asphaltMat, true, false)

  // Chunk 2: Stretch 2 (x = 7..613, z = -1050) + intersection (620, -1050) + NW/SW fillets
  const road2Geos = [
    makeXZRect(HW, -1050 - HW, 620 - HW, -1050 + HW, 0),
    makeXZRect(620 - HW, -1050 - HW, 620 + HW, -1050 + HW, 0),
    makeSpandrelGeo(620 - HW, -1050 - HW, -1, -1),
    makeSpandrelGeo(620 - HW, -1050 + HW, -1, 1),
  ]
  addMesh(mergeGeos(road2Geos, true, false), asphaltMat, true, false)

  // Chunk 3: Stretch 3 & 4 (x = 620, south continuation -840 to BULB_START_Z)
  const road3Geos = [
    makeXZRect(620 - HW, -1050 + HW, 620 + HW, -840, 0),
    makeXZRect(620 - HW, BULB_START_Z, 620 + HW, -1050 - HW, 0),
  ]
  addMesh(mergeGeos(road3Geos, true, false), asphaltMat, true, false)

  // Chunk 4: Broad C1-smooth paved U-turn bulb at (620, -2050) (strictly star-shaped from (620, -2037))
  {
    const cx = BULB_CX, cz = BULB_CZ + 13
    const pos = [cx, 0, cz], nor = [0, 1, 0], uv = [cx / 14, cz / 14], idx = []
    for (const [x, z] of bulb.pts) {
      pos.push(x, 0, z); nor.push(0, 1, 0); uv.push(x / 14, z / 14)
    }
    const n = bulb.pts.length
    for (let i = 0; i < n; i++) {
      const a = 1 + i, b = 1 + ((i + 1) % n)
      const [x1, z1] = bulb.pts[i], [x2, z2] = bulb.pts[(i + 1) % n]
      const crossY = (z1 - cz) * (x2 - cx) - (x1 - cx) * (z2 - cz)
      if (crossY >= 0) idx.push(0, a, b)
      else idx.push(0, b, a)
    }
    addMesh(mkGeo(new Float32Array(pos), new Uint16Array(idx), new Float32Array(nor), new Float32Array(uv)), asphaltMat, true, false)
  }

  // =========================================================================
  // 4. GRANITE CURBS, SIDEWALKS, TACTILE PAVING & SEASIDE BOARDWALK
  // =========================================================================
  const curbGeos = [], walkGeos = [], tactileGeos = [], seawallGeos = []
  const curbBlockCol = d => (floor(d / 2) % 2 === 0 ? 0xd9d4c9 : 0xbcb7ac)

  function addStraightEdge(x0, z0, x1, z1, nx, nz, walkW = WALK_W, withTactile = true) {
    const len = hypot(x1 - x0, z1 - z0)
    const segs = max(1, ceil(len / 2)) // 2m segments for crisp granite curb block alternation
    const pts = [], norms = []
    for (let i = 0; i <= segs; i++) {
      const f = i / segs
      pts.push([x0 + (x1 - x0) * f, z0 + (z1 - z0) * f])
      norms.push([nx, nz])
    }
    curbGeos.push(makeRibbon(pts, norms, 0, CURB_W, CURB_H, -0.05, 4, curbBlockCol))
    // Sidewalk only needs 2 endpoints for straight runs
    const sPts = [[x0, z0], [x1, z1]], sNorms = [[nx, nz], [nx, nz]]
    walkGeos.push(makeRibbon(sPts, sNorms, CURB_W, CURB_W + walkW, WALK_Y, -0.11, 3.2))
    if (withTactile && walkW >= 3.2) {
      tactileGeos.push(makeRibbon(sPts, sNorms, CURB_W + 1.35, CURB_W + 1.80, WALK_Y + 0.008, null, 2))
    }
  }

  function addFilletCurbAndWalk(ex, ez, sx, sz) {
    const { pts, norms } = computeFilletArc(ex, ez, sx, sz, FILLET_R, 10)
    curbGeos.push(makeRibbon(pts, norms, 0, CURB_W, CURB_H, -0.05, 4, curbBlockCol))
    walkGeos.push(makeRibbon(pts, norms, CURB_W, CURB_W + WALK_W, WALK_Y, -0.11, 3.2))
  }

  const FOFF = HW + FILLET_R // 14.5m from intersection center

  // Stretch 1 straight curbs & sidewalks
  for (const s of [-1, 1]) {
    addStraightEdge(s * HW, 180, s * HW, -720 + FOFF, s, 0)
    addStraightEdge(s * HW, -720 - FOFF, s * HW, -1050 + FOFF, s, 0)
    addStraightEdge(s * HW, -1050 - FOFF, s * HW, -1200, s, 0)
  }
  // Cross-street -720 curbs & sidewalks
  for (const s of [-1, 1]) {
    addStraightEdge(-180, -720 + s * HW, -FOFF, -720 + s * HW, 0, s)
    addStraightEdge(FOFF, -720 + s * HW, 180, -720 + s * HW, 0, s)
  }
  // Stretch 2 & west continuation curbs & sidewalks
  for (const s of [-1, 1]) {
    addStraightEdge(-180, -1050 + s * HW, -FOFF, -1050 + s * HW, 0, s)
    addStraightEdge(FOFF, -1050 + s * HW, 620 - FOFF, -1050 + s * HW, 0, s)
  }
  // Stretch 3/4 West curb & sidewalk (clean unobstructed curb at x=613!)
  addStraightEdge(620 - HW, -840, 620 - HW, -1050 + FOFF, -1, 0)
  addStraightEdge(620 - HW, -1050 - FOFF, 620 - HW, BULB_START_Z, -1, 0)
  // Stretch 3/4 East curb & sunlit coastal boardwalk (width 6.4m matches bulb promenade seamlessly!)
  addStraightEdge(620 + HW, -840, 620 + HW, BULB_START_Z, 1, 0, 6.4, true)
  // Continuous granite seawall embankment along East boardwalk
  seawallGeos.push(makeRibbon(
    [[633.66, -840], [633.66, BULB_START_Z]],
    [[1, 0], [1, 0]],
    0, 0.58, WALK_Y + 0.04, -2.0, 4,
    () => 0xc4beb0
  ))

  // Intersection corner fillets curbs & sidewalks
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addFilletCurbAndWalk(sx * HW, -720 + sz * HW, sx, sz)
    addFilletCurbAndWalk(sx * HW, -1050 + sz * HW, sx, sz)
  }
  addFilletCurbAndWalk(620 - HW, -1050 - HW, -1, -1)
  addFilletCurbAndWalk(620 - HW, -1050 + HW, -1, 1)

  // Broad U-turn bulb granite curb, wide scenic promenade & continuous coastal seawall (index 0..38 = East flare around North to West)
  curbGeos.push(makeRibbon(bulb.pts, bulb.norms, 0, CURB_W, CURB_H, -0.05, 4, curbBlockCol))
  walkGeos.push(makeRibbon(bulb.pts, bulb.norms, CURB_W, CURB_W + 6.4, WALK_Y, -0.11, 3.2))
  const bulbSeaEnd = 39
  seawallGeos.push(makeRibbon(
    bulb.pts.slice(0, bulbSeaEnd),
    bulb.norms.slice(0, bulbSeaEnd),
    CURB_W + 6.4, CURB_W + 7.0, WALK_Y + 0.04, -2.0, 4,
    () => 0xc4beb0
  ))
  seawallGeos.push(makeRibbon(
    [[-640, -2076], [608, -2076]],
    [[0, -1], [0, -1]],
    0, 0.7, WALK_Y + 0.02, -2.0, 4,
    () => 0xc4beb0
  ))

  // Recessed paved forecourt aprons behind sidewalks (for shops & parked scenic cars!)
  walkGeos.push(
    makeXZRect(11.46, -26, 36, 26, WALK_Y - 0.005, 3.5),          // Start Exam Center forecourt
    makeXZRect(11.46, -522, 54, -464, WALK_Y - 0.005, 3.5),       // Haibin Primary School courtyard
  )

  addMesh(mergeGeos(curbGeos, false, true), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 }), true, false)
  addMesh(mergeGeos(walkGeos, true, false), new T.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.88 }), true, false)
  addMesh(
    mergeGeos(tactileGeos, false, false),
    new T.MeshStandardMaterial({ color: 0xe6b422, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    true,
    false
  )
  addMesh(mergeGeos(seawallGeos, false, true), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }), true, false)

  // =========================================================================
  // 5. CRISP CHINESE GB 5768 ROAD MARKINGS (YELLOW + WHITE)
  // =========================================================================
  const yPos = [], yIdx = []
  const wPos = [], wIdx = []

  // Double yellow centerline helper
  const addDoubleYellowNS = (x, z0, z1) => {
    pushMarkQuad(yPos, yIdx, x - 0.22, z0, x - 0.08, z1)
    pushMarkQuad(yPos, yIdx, x + 0.08, z0, x + 0.22, z1)
  }
  const addDoubleYellowEW = (z, x0, x1) => {
    pushMarkQuad(yPos, yIdx, x0, z - 0.22, x1, z - 0.08)
    pushMarkQuad(yPos, yIdx, x0, z + 0.08, x1, z + 0.22)
  }

  // White dashed & solid lane line helpers
  const addDashedNS = (x, zStart, zEnd, dash = 4, gap = 6) => {
    const lo = min(zStart, zEnd), hi = max(zStart, zEnd)
    for (let z = lo; z + 1 < hi; z += dash + gap) {
      pushMarkQuad(wPos, wIdx, x - 0.075, z, x + 0.075, min(z + dash, hi))
    }
  }
  const addDashedEW = (z, xStart, xEnd, dash = 4, gap = 6) => {
    const lo = min(xStart, xEnd), hi = max(xStart, xEnd)
    for (let x = lo; x + 1 < hi; x += dash + gap) {
      pushMarkQuad(wPos, wIdx, x, z - 0.075, min(x + dash, hi), z + 0.075)
    }
  }
  const addSolidNS = (x, z0, z1, w = 0.15) => pushMarkQuad(wPos, wIdx, x - w * 0.5, z0, x + w * 0.5, z1)
  const addSolidEW = (z, x0, x1, w = 0.15) => pushMarkQuad(wPos, wIdx, x0, z - w * 0.5, x1, z + w * 0.5)

  // Zebra crosswalk helper
  const addZebraNS = (cx, cz) => {
    for (let x = cx - 6.3; x <= cx + 6.0; x += 0.9) pushMarkQuad(wPos, wIdx, x, cz - 2.0, x + 0.45, cz + 2.0)
  }
  const addZebraEW = (cx, cz) => {
    for (let z = cz - 6.3; z <= cz + 6.0; z += 0.9) pushMarkQuad(wPos, wIdx, cx - 2.0, z, cx + 2.0, z + 0.45)
  }

  // Advance pedestrian diamond (◇)
  const addDiamond = (cx, cz) => {
    const hw = 0.65, hl = 1.65, t = 0.22
    const outer = [[cx, cz - hl], [cx + hw, cz], [cx, cz + hl], [cx - hw, cz]]
    const inner = [[cx, cz - hl + t * 2], [cx + hw - t, cz], [cx, cz + hl - t * 2], [cx - hw + t, cz]]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      pushMarkPoly(wPos, wIdx, [outer[i], outer[j], inner[j], inner[i]])
    }
  }

  // Painted directional pavement arrows (yaw: 0=North -Z, PI=South +Z, -PI/2=East +X, PI/2=West -X)
  const addArrow = (cx, cz, yaw, type = 'straight') => {
    const c = cos(yaw), s = sin(yaw)
    const tr = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c]
    const quad = (x0, z0, x1, z1) => pushMarkPoly(wPos, wIdx, [tr(x0, z0), tr(x0, z1), tr(x1, z1), tr(x1, z0)])
    const tri = (a, b, d) => pushMarkPoly(wPos, wIdx, [tr(...a), tr(...b), tr(...d)])

    if (type === 'straight' || type === 'straight-left' || type === 'straight-right') {
      quad(-0.14, -1.7, 0.14, 2.2)
      tri([0, -3.0], [-0.52, -1.45], [0.52, -1.45])
    }
    if (type === 'left' || type === 'straight-left') {
      if (type === 'left') quad(-0.14, -1.1, 0.14, 2.2)
      quad(-0.95, -0.95, -0.05, -0.58)
      tri([-1.55, -0.76], [-0.82, -1.32], [-0.82, -0.20])
    }
    if (type === 'right' || type === 'straight-right') {
      if (type === 'right') quad(-0.14, -1.1, 0.14, 2.2)
      quad(0.05, -0.95, 0.95, -0.58)
      tri([1.55, -0.76], [0.82, -0.20], [0.82, -1.32])
    }
    if (type === 'uturn') {
      quad(0.32, -1.3, 0.60, 2.2)
      quad(-0.60, -1.65, 0.60, -1.30)
      quad(-0.60, -1.3, -0.32, 0.45)
      tri([-0.46, 1.35], [-0.96, 0.30], [0.04, 0.30])
    }
  }

  // --- Stretch 1 markings (x=0) ---
  addDoubleYellowNS(0, 175, -707)
  addDoubleYellowNS(0, -733, -1037)
  addDoubleYellowNS(0, -1063, -1195)
  for (const lx of [-3.5, 3.5]) {
    addDashedNS(lx, 175, -262)
    addDashedNS(lx, -268, -487)
    addDashedNS(lx, -493, -682)
    addSolidNS(lx, -682, -707.5)   // Solid approach to -720 intersection
    addSolidNS(lx, -732.5, -755)
    addDashedNS(lx, -755, -1012)
    addSolidNS(lx, -1012, -1037.5) // Solid approach to Corner 1
    addDashedNS(lx, -1063, -1195)
  }
  for (const ex of [-6.78, 6.78]) {
    addSolidNS(ex, 175, -706)
    addSolidNS(ex, -734, -1036)
    addSolidNS(ex, -1064, -1195)
  }

  // Crosswalk z=-265 + advance diamonds
  addZebraNS(0, -265)
  addDiamond(1.75, -230); addDiamond(5.25, -230)
  addDiamond(1.75, -210); addDiamond(5.25, -210)
  addDiamond(-1.75, -300); addDiamond(-5.25, -300)

  // School zone z=-490: crosswalk + yellow warning rumble bars
  addZebraNS(0, -490)
  for (let z = -476; z <= -452; z += 6) {
    pushMarkQuad(yPos, yIdx, 0.4, z, 6.6, z + 0.35)
    pushMarkQuad(yPos, yIdx, -6.6, z - 44, -0.4, z - 43.65)
  }

  // Intersection -720: 4 crosswalks, stop lines, cross-street lines, lane arrows
  addZebraNS(0, -710.5); addZebraNS(0, -729.5)
  addZebraEW(-10.5, -720); addZebraEW(10.5, -720)
  addSolidEW(-707.5, 0.25, 6.8, 0.40) // Northbound stop line
  addSolidEW(-732.5, -6.8, -0.25, 0.40)
  addSolidNS(-13.5, -719.75, -713.2, 0.40)
  addSolidNS(13.5, -726.8, -720.25, 0.40)

  addDoubleYellowEW(-720, -175, -14)
  addDoubleYellowEW(-720, 14, 175)
  for (const lz of [-723.5, -716.5]) {
    addDashedEW(lz, -175, -14)
    addDashedEW(lz, 14, 175)
  }
  for (const ez of [-726.78, -713.22]) {
    addSolidEW(ez, -175, -15)
    addSolidEW(ez, 15, 175)
  }

  // Bus stop yellow bay markings at z=-920 (outer northbound lane x in [3.65, 6.85])
  {
    const zA = -934, zB = -906
    for (let z = zA; z < zB; z += 2.2) pushMarkQuad(yPos, yIdx, 3.65, z, 3.85, min(z + 1.3, zB))
    pushMarkQuad(yPos, yIdx, 3.65, zA, 6.82, zA + 0.22)
    pushMarkQuad(yPos, yIdx, 3.65, zB - 0.22, 6.82, zB)
    // Diagonal bus bay ticks
    for (let z = zA + 3; z <= zB - 3; z += 5) {
      pushMarkPoly(yPos, yIdx, [[3.95, z], [4.15, z], [6.65, z - 2.2], [6.45, z - 2.2]])
    }
  }

  // Stretch 1 arrows
  for (const z of [-60, -160, -370, -610, -830]) {
    addArrow(1.75, z, 0, 'straight')
    addArrow(5.25, z, 0, 'straight')
    addArrow(-1.75, z, PI, 'straight')
    addArrow(-5.25, z, PI, 'straight')
  }
  addArrow(1.75, -692, 0, 'straight-left')
  addArrow(5.25, -692, 0, 'straight-right')
  addArrow(1.75, -1018, 0, 'straight-left')
  addArrow(5.25, -1018, 0, 'right')
  addArrow(5.25, -1031, 0, 'right')

  // Corner 1 intersection (0, -1050) crosswalks & stop lines
  addZebraNS(0, -1040.5); addZebraNS(0, -1059.5)
  addZebraEW(-10.5, -1050); addZebraEW(10.5, -1050)
  addSolidEW(-1037.5, 0.25, 6.8, 0.36)
  addDoubleYellowEW(-1050, -175, -14)
  for (const lz of [-1053.5, -1046.5]) addDashedEW(lz, -175, -14)
  for (const ez of [-1056.78, -1043.22]) addSolidEW(ez, -175, -15)

  // --- Stretch 2 markings (z=-1050, x=14..606) ---
  addDoubleYellowEW(-1050, 14, 606)
  for (const lz of [-1053.5, -1046.5]) {
    addDashedEW(lz, 14, 578)
    addSolidEW(lz, 578, 606) // Solid approaching Corner 2
  }
  for (const ez of [-1056.78, -1043.22]) addSolidEW(ez, 15, 605)

  for (const x of [70, 180, 310, 440, 520]) {
    addArrow(x, -1048.25, -PI / 2, 'straight')
    addArrow(x, -1044.75, -PI / 2, 'straight')
    addArrow(x, -1051.75, PI / 2, 'straight')
    addArrow(x, -1055.25, PI / 2, 'straight')
  }
  addArrow(586, -1048.25, -PI / 2, 'left')
  addArrow(599, -1048.25, -PI / 2, 'left')
  addArrow(586, -1044.75, -PI / 2, 'right')

  // Corner 2 T-junction (620, -1050) crosswalks & stop line
  addZebraEW(609.5, -1050)
  addZebraNS(620, -1040.5); addZebraNS(620, -1059.5)
  addSolidNS(606.5, -1049.75, -1043.2, 0.36)

  // --- Stretch 3 & 4 markings (x=620, south -845..-1037, north -1063..-2036) ---
  addDoubleYellowNS(620, -845, -1037)
  addDoubleYellowNS(620, -1063, -2036) // Terminates cleanly BEFORE the broad U-turn bulb!
  for (const lx of [616.5, 623.5]) {
    addDashedNS(lx, -845, -1037)
    addDashedNS(lx, -1063, -2032) // Clean dashed lane line for straight, gear, overtake & pull-over!
  }
  for (const ex of [613.22, 626.78]) {
    addSolidNS(ex, -845, -1036)
    addSolidNS(ex, -1064, BULB_START_Z)
  }

  // Stretch 3/4 arrows (Northbound East half + Southbound West half)
  for (const z of [-1120, -1220, -1350, -1480, -1620, -1760, -1900]) {
    addArrow(621.75, z, 0, 'straight')
    addArrow(625.25, z, 0, 'straight')
    addArrow(618.25, z, PI, 'straight')
    addArrow(614.75, z, PI, 'straight')
  }
  // U-turn approach arrows (Northbound lanes approaching z=-2050)
  addArrow(625.25, -2002, 0, 'uturn')
  addArrow(625.25, -2026, 0, 'uturn')
  addArrow(621.75, -2016, 0, 'uturn')

  // Subtle curved white guide dashes inside the U-turn bulb (r=5.25m from x=625.25 around north to x=614.75)
  {
    const rGuide = 5.25, segs = 14
    for (let i = 0; i < segs; i += 2) {
      const a0 = -(i / segs) * PI, a1 = -((i + 1) / segs) * PI
      const r0 = rGuide - 0.08, r1 = rGuide + 0.08
      pushMarkPoly(wPos, wIdx, [
        [BULB_CX + r0 * cos(a0), BULB_CZ + r0 * sin(a0)],
        [BULB_CX + r1 * cos(a0), BULB_CZ + r1 * sin(a0)],
        [BULB_CX + r1 * cos(a1), BULB_CZ + r1 * sin(a1)],
        [BULB_CX + r0 * cos(a1), BULB_CZ + r0 * sin(a1)],
      ])
    }
    // White solid edge line sweeping cleanly around the entire U-turn bulb perimeter (inset 0.25m from curb)
    for (let i = 0; i < bulb.pts.length - 1; i++) {
      const [x0, z0] = bulb.pts[i], [nx0, nz0] = bulb.norms[i]
      const [x1, z1] = bulb.pts[i + 1], [nx1, nz1] = bulb.norms[i + 1]
      pushMarkPoly(wPos, wIdx, [
        [x0 - nx0 * 0.20, z0 - nz0 * 0.20],
        [x0 - nx0 * 0.35, z0 - nz0 * 0.35],
        [x1 - nx1 * 0.35, z1 - nz1 * 0.35],
        [x1 - nx1 * 0.20, z1 - nz1 * 0.20],
      ])
    }
  }

  // Pull-over zone (z = -1400..-1250) tactile curb-distance marks & Southbound Finish Line at z = -1250
  pushMarkQuad(wPos, wIdx, 613.22, -1400.2, 614.2, -1399.8) // 150m start tick
  pushMarkQuad(wPos, wIdx, 613.22, -1350.2, 614.0, -1349.8) // 100m tick
  pushMarkQuad(wPos, wIdx, 613.22, -1300.2, 614.0, -1299.8) // 50m tick
  // Crisp checkered finish band across southbound lanes at z = -1250
  for (let i = 0; i < 10; i++) {
    const x0 = 613.22 + i * 0.65, x1 = x0 + 0.65
    pushMarkQuad(wPos, wIdx, x0, i % 2 === 0 ? -1250.65 : -1250.0, x1, i % 2 === 0 ? -1250.0 : -1249.35)
  }

  const markMat = hex => new T.MeshStandardMaterial({
    color: hex,
    roughness: 0.78,
    envMapIntensity: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  })
  addMesh(mkGeo(new Float32Array(yPos), yPos.length / 3 > 65535 ? new Uint32Array(yIdx) : new Uint16Array(yIdx)), markMat(0xf2b418), true, false)
  addMesh(mkGeo(new Float32Array(wPos), wPos.length / 3 > 65535 ? new Uint32Array(wIdx) : new Uint16Array(wIdx)), markMat(0xf4f6f2), true, false)

  // Tactile cast-iron gutter storm drains & utility manholes (InstancedMesh)
  const drainList = [], manholeList = []
  const addDrainsNS = (xCenter, zStart, zEnd) => {
    for (let z = zStart; z >= zEnd; z -= 34) {
      if (abs(z + 720) < 18 || abs(z + 1050) < 18 || abs(z + 265) < 6 || abs(z + 490) < 6) continue
      drainList.push([xCenter - HW + 0.32, 0.006, z, 0.45, 1, 0.85, 0])
      drainList.push([xCenter + HW - 0.32, 0.006, z, 0.45, 1, 0.85, 0])
      if (floor(abs(z) / 34) % 3 === 0) manholeList.push([xCenter + 3.5, 0.005, z + 6, 0.72, 1, 0.72, 0])
    }
  }
  addDrainsNS(0, 120, -1020)
  addDrainsNS(620, -880, -2010)
  for (let x = 28; x <= 592; x += 34) {
    drainList.push([x, 0.006, -1050 - HW + 0.32, 0.85, 1, 0.45, 0])
    drainList.push([x, 0.006, -1050 + HW - 0.32, 0.85, 1, 0.45, 0])
    if (floor(x / 34) % 3 === 0) manholeList.push([x + 5, 0.005, -1050 + 3.5, 0.72, 1, 0.72, 0])
  }
  const drainTex = mkTex(64, 128, c => {
    c.fillStyle = '#2d3238'; c.fillRect(0, 0, 64, 128)
    c.fillStyle = '#15181d'
    for (let y = 10; y < 118; y += 14) c.fillRect(8, y, 48, 7)
  })
  const drainGeo = new T.PlaneGeometry(1, 1); drainGeo.rotateX(-PI / 2)
  buildIM(drainGeo, new T.MeshStandardMaterial({ map: drainTex, roughness: 0.7, metalness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), drainList, false, true)
  const manholeGeo = new T.CircleGeometry(0.5, 16); manholeGeo.rotateX(-PI / 2)
  buildIM(manholeGeo, new T.MeshStandardMaterial({ color: 0x353b42, roughness: 0.65, metalness: 0.45, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), manholeList, false, true)

  // =========================================================================
  // 6. BILINGUAL ROAD SIGNS, OVERHEAD GANTRIES & TRAFFIC LIGHT INTERSECTION (-720)
  // =========================================================================
  const signPoleGeos = [], signFaceGeos = [], signBackGeos = []
  const shopSignGeos = []

  function addTransformed(list, geo, x, y, z, ry = 0, rx = 0) {
    dummy.position.set(x, y, z)
    dummy.rotation.set(rx, ry, 0)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    geo.applyMatrix4(dummy.matrix)
    list.push(geo)
  }

  // Roadside sign on galvanized steel pole (ry: 0=faces South for NB, PI=faces North for SB, -PI/2=faces West for EB)
  function addRoadSign(x, z, ry, key, w = 1.45, h = 1.45, poleH = 3.2) {
    addTransformed(signPoleGeos, new T.CylinderGeometry(0.055, 0.065, poleH, 8), x, poleH * 0.5, z)
    const cy = poleH + h * 0.35
    const face = makeAtlasPlane(w, h, SIGN_RECTS[key], 1024, 1024)
    face.translate(0, 0, 0.04)
    addTransformed(signFaceGeos, face, x, cy, z, ry)
    const back = new T.BoxGeometry(w + 0.06, h + 0.06, 0.05)
    addTransformed(signBackGeos, back, x, cy, z, ry)
  }

  // Overhead arterial gantry spanning 14m roadway (posts safely at +/-9.8m, beam clearance y = 6.2m!)
  function addGantry(cx, cz, ry, frontKey, backKey = null) {
    const span = 19.6, postH = 6.8, beamY = 6.3, bw = 8.4, bh = 2.0
    const c = cos(ry), s = sin(ry)
    const pos = (lx, ly, lz) => [cx + lx * c + lz * s, ly, cz - lx * s + lz * c]
    for (const side of [-1, 1]) {
      const [px, py, pz] = pos(side * (span * 0.5), postH * 0.5, 0)
      addTransformed(signPoleGeos, new T.CylinderGeometry(0.18, 0.22, postH, 10), px, py, pz)
      const [bx, by, bz] = pos(side * (span * 0.5), 0.35, 0)
      addTransformed(signBackGeos, new T.BoxGeometry(0.7, 0.7, 0.7), bx, by, bz, ry)
    }
    const [tx, ty, tz] = pos(0, beamY, 0)
    const beam = new T.BoxGeometry(span + 0.4, 0.34, 0.34)
    addTransformed(signPoleGeos, beam, tx, ty, tz, ry)
    // Front banner (faces +localZ)
    const f = makeAtlasPlane(bw, bh, SIGN_RECTS[frontKey], 1024, 1024)
    f.translate(0, 0, 0.22)
    addTransformed(signFaceGeos, f, tx, beamY - 0.1, tz, ry)
    addTransformed(signBackGeos, new T.BoxGeometry(bw + 0.18, bh + 0.18, 0.38), tx, beamY - 0.1, tz, ry)
    if (backKey) {
      const b = makeAtlasPlane(bw, bh, SIGN_RECTS[backKey], 1024, 1024)
      b.rotateY(PI)
      b.translate(0, 0, -0.22)
      addTransformed(signFaceGeos, b, tx, beamY - 0.1, tz, ry)
    }
  }

  // Place Gantries at major Kemu 3 transitions
  addGantry(0, -18, 0, 'startGantry')                                 // Start Exam Portal
  addGantry(0, -1012, 0, 'rightGantry')                               // Right Turn East onto Haifeng Rd
  addGantry(126, -1050, -PI / 2, 'laneGantry')                        // Lane Change Zone on Stretch 2
  addGantry(582, -1050, -PI / 2, 'leftGantry')                        // Left Turn North onto Binhai Blvd
  addGantry(620, -1145, 0, 'straightGantry')                          // Straight Driving Zone on Stretch 3
  addGantry(620, -1250, PI, 'finishGantry', 'straightGantry')         // Southbound Finish Arch (north face: Finish; south face: Binhai Blvd)

  // Place Roadside Bilingual Signs along the entire Kemu 3 course (all outside curb +/-7m, on sidewalks)
  // Stretch 1 (Northbound -> ry = 0)
  addRoadSign(8.9, -238, 0, 'crosswalk', 1.4, 1.4, 3.0)
  addRoadSign(-8.9, -265, 0, 'crosswalk', 1.3, 1.3, 2.9)
  addRoadSign(8.9, -265, 0, 'crosswalk', 1.3, 1.3, 2.9)
  addRoadSign(8.9, -455, 0, 'school', 1.5, 1.5, 3.0)
  addRoadSign(8.9, -482, 0, 'school', 1.4, 1.4, 2.9)
  addRoadSign(8.9, -660, 0, 'signalAhead', 1.5, 1.5, 3.0)
  addRoadSign(8.9, -892, 0, 'busStop', 1.4, 1.4, 3.0)
  addRoadSign(8.9, -914, 0, 'busStop', 1.3, 1.3, 2.9)

  // Stretch 2 (Eastbound -> ry = -PI/2, south sidewalk z = -1041.0)
  addRoadSign(382, -1041.0, -PI / 2, 'oncoming', 1.5, 1.5, 3.0)

  // Stretch 3 (Northbound -> ry = 0, east boardwalk x = 629.2)
  addRoadSign(629.2, -1305, 0, 'gearZone', 1.55, 1.55, 3.1)
  addRoadSign(629.2, -1978, 0, 'uturn', 1.65, 1.65, 3.2)
  addRoadSign(629.2, -2026, 0, 'uturn', 1.65, 1.65, 3.2)

  // U-turn bulb outer rim chevron & twin U-turn signs symmetrically framing the Sail Monument!
  for (const [th, key, w, h] of [
    [-PI * 0.16, 'chevron', 1.7, 0.9],
    [-PI * 0.35, 'uturn', 1.7, 1.7],
    [-PI * 0.65, 'uturn', 1.7, 1.7],
    [-PI * 0.84, 'chevron', 1.7, 0.9],
  ]) {
    const sx = BULB_CX + (BULB_R + 1.8) * cos(th)
    const sz = BULB_CZ + (BULB_R + 1.8) * sin(th)
    const ry = atan2(BULB_CX - sx, BULB_CZ - sz) // faces inward toward bulb center
    addRoadSign(sx, sz, ry, key, w, h, 2.2)
  }

  // Stretch 4 Return Southbound (Southbound -> ry = PI, west sidewalk x = 610.6 — safely 2.4m back from x=613 pull-over curb!)
  addRoadSign(610.6, -1708, PI, 'overtake', 1.55, 1.55, 3.1)
  addRoadSign(610.6, -1404, PI, 'pullOver', 2.0, 1.0, 3.0)
  addRoadSign(610.6, -1348, PI, 'pullOver', 1.7, 0.85, 2.8)
  addRoadSign(610.6, -1298, PI, 'pullOver', 1.7, 0.85, 2.8)

  // Green/White Street Name Plates at key intersections
  const addStreetPlate = (x, z, ry, idx) => {
    const col = idx % 4, row = floor(idx / 4)
    addTransformed(signPoleGeos, new T.CylinderGeometry(0.045, 0.05, 2.6, 8), x, 1.3, z)
    const p = makeAtlasPlane(1.7, 0.65, [col * 256, row * 128, 256, 128], 1024, 512)
    p.translate(0, 0, 0.03)
    addTransformed(shopSignGeos, p, x, 2.75, z, ry)
    addTransformed(signBackGeos, new T.BoxGeometry(1.74, 0.68, 0.04), x, 2.75, z, ry)
  }
  addStreetPlate(9.4, -706, 0, 12)             // Chaoyang Ave
  addStreetPlate(9.6, -1036, 0, 13)            // Haifeng Rd
  addStreetPlate(608, -1040, -PI / 2, 14)      // Binhai Blvd

  // --- Full 4-Way Traffic Light Intersection at z = -720 ---
  const signalHeads = { nsRed: [], nsGreen: [], ewRed: [], ewGreen: [] }
  const redLitMat = new T.MeshBasicMaterial({ color: 0xff281c })
  const redDimMat = new T.MeshBasicMaterial({ color: 0x2d0d0d })
  const ambDimMat = new T.MeshBasicMaterial({ color: 0x2c2008 })
  const grnLitMat = new T.MeshBasicMaterial({ color: 0x16ff70 })
  const grnDimMat = new T.MeshBasicMaterial({ color: 0x0b2916 })
  const visorMat = new T.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.55, metalness: 0.4, side: T.DoubleSide })
  const backplateMat = new T.MeshBasicMaterial({ color: 0xe6ebf0 })
  const poleMat = new T.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.42, metalness: 0.62 })

  function buildSignalMast(px, pz, armDx, armDz, faceYaw, isNS) {
    const mastH = 6.5, armY = 5.95
    // Vertical mast + horizontal cantilever arm merged into signPoleGeos
    addTransformed(signPoleGeos, new T.CylinderGeometry(0.14, 0.19, mastH, 10), px, mastH * 0.5, pz)
    const armLen = hypot(armDx, armDz)
    const armGeo = new T.CylinderGeometry(0.095, 0.125, armLen, 8)
    armGeo.rotateZ(-PI / 2)
    const armYaw = atan2(-armDz, armDx)
    addTransformed(signPoleGeos, armGeo, px + armDx * 0.5, armY, pz + armDz * 0.5, armYaw)

    const addHead = (hx, hy, hz, horizontal) => {
      const hg = new T.Group()
      hg.position.set(hx, hy, hz)
      hg.rotation.y = faceYaw
      group.add(hg)

      // Housing box + sun visors
      const bw = horizontal ? 1.48 : 0.54, bh = horizontal ? 0.54 : 1.48
      const body = new T.Mesh(new T.BoxGeometry(bw, bh, 0.34), visorMat)
      hg.add(body)
      // White contrast backing border for instant daylight legibility
      const border = new T.Mesh(new T.BoxGeometry(bw + 0.14, bh + 0.14, 0.04), backplateMat)
      border.position.z = -0.15
      hg.add(border)

      const offsets = horizontal ? [[-0.46, 0], [0, 0], [0.46, 0]] : [[0, 0.46], [0, 0], [0, -0.46]]
      const lensGeo = new T.CircleGeometry(0.185, 18)
      const visorGeo = new T.CylinderGeometry(0.20, 0.20, 0.26, 12, 1, true, -PI * 0.62, PI * 1.24)
      visorGeo.rotateX(-PI / 2) // Places sun-hood arc squarely on TOP (+Y) of each lens!

      const lenses = offsets.map(([ox, oy], idx) => {
        const lm = new T.Mesh(lensGeo, idx === 0 ? redDimMat : idx === 1 ? ambDimMat : grnLitMat)
        lm.position.set(ox, oy, 0.18)
        hg.add(lm)
        const v = new T.Mesh(visorGeo, visorMat)
        v.position.set(ox, oy + 0.01, 0.28)
        hg.add(v)
        return lm
      })

      // Additive glow sprites for Red & Green lenses (crystal clear from 140m+!)
      const rGlow = new T.Sprite(new T.SpriteMaterial({
        map: haloTex, color: 0xff2b1c, transparent: true, opacity: 0.92, depthWrite: false, blending: T.AdditiveBlending,
      }))
      rGlow.position.set(offsets[0][0], offsets[0][1], 0.24)
      rGlow.scale.set(1.55, 1.55, 1)
      hg.add(rGlow)

      const gGlow = new T.Sprite(new T.SpriteMaterial({
        map: haloTex, color: 0x1aff75, transparent: true, opacity: 0.92, depthWrite: false, blending: T.AdditiveBlending,
      }))
      gGlow.position.set(offsets[2][0], offsets[2][1], 0.24)
      gGlow.scale.set(1.55, 1.55, 1)
      hg.add(gGlow)

      if (isNS) {
        signalHeads.nsRed.push({ lens: lenses[0], glow: rGlow })
        signalHeads.nsGreen.push({ lens: lenses[2], glow: gGlow })
      } else {
        signalHeads.ewRed.push({ lens: lenses[0], glow: rGlow })
        signalHeads.ewGreen.push({ lens: lenses[2], glow: gGlow })
      }
    }

    // Two overhead lane heads + one lower roadside repeater for cockpit visibility at the stop line!
    addHead(px + armDx * 0.48, armY - 0.12, pz + armDz * 0.48, true)
    addHead(px + armDx * 0.92, armY - 0.12, pz + armDz * 0.92, true)
    addHead(px + armDx * 0.08, 3.25, pz + armDz * 0.08, false)
  }

  // Main Northbound traffic light (NE corner facing South +Z directly at approaching player!)
  buildSignalMast(9.4, -731.2, -7.8, 0, 0, true)
  // Southbound opposing traffic light (SW corner facing North -Z)
  buildSignalMast(-9.4, -708.8, 7.8, 0, PI, true)
  // Cross-street East-West signals (SE & NW corners, opposite phase)
  buildSignalMast(11.2, -708.8, 0, -6.4, -PI / 2, false)
  buildSignalMast(-11.2, -731.2, 0, 6.4, PI / 2, false)

  // Flashing Amber Caution Beacons at Crosswalk (-265) & School Zone (-490)
  const amberBeaconMat = new T.MeshBasicMaterial({ color: 0xffb81c })
  const amberSprites = []
  for (const bz of [-265, -490]) {
    for (const bx of [-8.4, 8.4]) {
      addTransformed(signPoleGeos, new T.CylinderGeometry(0.06, 0.075, 3.5, 8), bx, 1.75, bz)
      const boxM = new T.Mesh(new T.BoxGeometry(0.36, 0.44, 0.36), visorMat)
      boxM.position.set(bx, 3.65, bz); group.add(boxM)
      const bulb = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), amberBeaconMat)
      bulb.position.set(bx, 3.65, bz); group.add(bulb)
      const sp = new T.Sprite(new T.SpriteMaterial({
        map: haloTex, color: 0xffae18, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending,
      }))
      sp.position.set(bx, 3.65, bz); sp.scale.set(1.25, 1.25, 1); group.add(sp)
      amberSprites.push(sp)
    }
  }

  // =========================================================================
  // 7. SIGNATURE COASTAL LANDMARKS (EXAM CENTER, SCHOOL, BUS SHELTER, U-TURN SAIL, LIGHTHOUSE)
  // =========================================================================
  const lmColorGeos = []
  const addLMBox = (x, y, z, w, h, d, hex, ry = 0, rx = 0, rz = 0) => {
    const g = colorizeGeo(new T.BoxGeometry(w, h, d), hex)
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(1, 1, 1); dummy.updateMatrix()
    g.applyMatrix4(dummy.matrix)
    g.deleteAttribute('uv')
    lmColorGeos.push(g)
  }
  const addLMCyl = (x, y, z, rt, rb, h, segs, hex, ry = 0, rx = 0, rz = 0) => {
    const g = colorizeGeo(new T.CylinderGeometry(rt, rb, h, segs), hex)
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(1, 1, 1); dummy.updateMatrix()
    g.applyMatrix4(dummy.matrix)
    g.deleteAttribute('uv')
    lmColorGeos.push(g)
  }

  // --- 7A. Kemu 3 Exam Start Center (East of Start z=0, x = 18..34) ---
  {
    const ex = 25, ez = -2
    addLMBox(ex, 3.8, ez, 13, 7.6, 26, 0xf2ece0)          // Main sunlit white-cream civic hall
    addLMBox(ex - 6.6, 2.2, ez, 0.4, 3.6, 21, 0x3b6d8c)  // Glazed lobby frontage
    addLMBox(ex - 7.6, 4.35, ez, 2.6, 0.35, 22, 0x164254) // Modern cantilevered teal canopy
    addLMBox(ex, 7.85, ez, 14.2, 0.55, 27.2, 0xd46a3a)    // Warm terracotta coastal roofline
    for (let z = -10; z <= 10; z += 5) {
      addLMBox(ex - 8.5, 2.1, ez + z, 0.28, 4.2, 0.28, 0xe8e4db) // Canopy columns
    }
    // iKun Exam Center rooftop sign facing West toward Start curb!
    const p = makeAtlasPlane(9.2, 2.1, [2 * 256, 2 * 128, 256, 128], 1024, 512)
    addTransformed(shopSignGeos, p, ex - 6.8, 6.2, ez, -PI / 2)
  }

  // --- 7B. Haibin Primary School (East of z=-490, x = 14.5..52, z = -466..-516) ---
  let schoolFlagMesh = null
  {
    const sx = 34, sz = -490
    // Low cream & brick perimeter wall with open entrance gate facing West (-X)
    addLMBox(14.2, 0.9, sz - 16, 0.5, 1.8, 17, 0xebd9be)
    addLMBox(14.2, 0.9, sz + 16, 0.5, 1.8, 17, 0xebd9be)
    addLMBox(14.2, 1.95, sz - 16, 0.65, 0.28, 17.2, 0xb84632)
    addLMBox(14.2, 1.95, sz + 16, 0.65, 0.28, 17.2, 0xb84632)
    // Grand coastal gate piers & overhead arch with bilingual school banner
    for (const dz of [-6.8, 6.8]) {
      addLMBox(14.3, 2.4, sz + dz, 1.35, 4.8, 1.35, 0xf2e4cc)
      addLMBox(14.3, 0.7, sz + dz, 1.5, 1.4, 1.5, 0xb84632)
      addLMBox(14.3, 4.95, sz + dz, 1.65, 0.36, 1.65, 0x9e3424)
    }
    addLMBox(14.3, 4.85, sz, 1.2, 1.2, 14.8, 0xa82a22)
    const sg = makeAtlasPlane(8.6, 1.85, SIGN_RECTS.schoolGate, 1024, 1024)
    sg.translate(0, 0, 0.64)
    addTransformed(signFaceGeos, sg, 14.3, 4.9, sz, -PI / 2)

    // 3-story sunlit teaching building behind courtyard
    addLMBox(38, 5.8, sz, 15, 11.6, 36, 0xf6ebd6)
    addLMBox(30.3, 5.6, sz, 0.5, 9.2, 31, 0x457396) // Classroom ribbon windows
    for (let fl = 0; fl < 3; fl++) {
      addLMBox(30.1, 1.4 + fl * 3.5, sz, 0.9, 0.45, 34, 0xfaf5eb) // Sunlit verandah ledges
    }
    // Warm terracotta coastal pitched roof & clock dormer
    addLMBox(38, 12.1, sz, 16.8, 1.1, 38, 0xc95436)
    addLMBox(38, 13.4, sz, 11.5, 1.6, 34, 0xb84329)
    addLMBox(30.6, 12.8, sz, 1.2, 3.2, 5.2, 0xf2e3c8)
    addLMCyl(29.95, 13.1, sz, 1.05, 1.05, 0.16, 16, 0xffffff, 0, 0, PI / 2)

    // School playground court (terracotta track & blue basketball court)
    addLMBox(23.5, 0.17, sz - 11, 11, 0.04, 14, 0x2f827c)
    addLMBox(23.5, 0.16, sz + 11, 11, 0.04, 14, 0xc76444)

    // Courtyard flagpole with waving red flag!
    addLMCyl(22, 5.4, sz, 0.07, 0.11, 10.8, 8, 0xd8dfe6)
    addLMBox(22, 0.45, sz, 1.8, 0.9, 1.8, 0xd9d2c4)
    const flagGeo = new T.PlaneGeometry(2.1, 1.35, 8, 2)
    flagGeo.translate(1.05, 0, 0)
    schoolFlagMesh = new T.Mesh(flagGeo, new T.MeshStandardMaterial({ color: 0xde241c, side: T.DoubleSide, roughness: 0.7 }))
    schoolFlagMesh.position.set(22, 9.9, sz)
    group.add(schoolFlagMesh)

    // Yellow-black safety bollards along school curb edge (x = 7.65, safely on sidewalk)
    for (let z = sz - 18; z <= sz + 18; z += 2.6) {
      if (abs(z - sz) < 3.2) continue
      addLMCyl(7.7, 0.55, z, 0.09, 0.09, 0.85, 8, 0xf2b81a)
      addLMCyl(7.7, 0.78, z, 0.095, 0.095, 0.14, 8, 0x1c2026)
    }
  }

  // --- 7C. Coastal Bus Shelter at z = -920 (East sidewalk, x = 8.4..11.2) ---
  {
    const bx = 9.7, bz = -920
    // Curved coastal teal & aluminum canopy
    addLMBox(bx, 3.05, bz, 2.4, 0.18, 9.4, 0x148c7e)
    addLMBox(bx + 0.15, 3.16, bz, 2.55, 0.12, 9.6, 0xe8edf0)
    // Support posts & rear glass windbreak
    for (const dz of [-4.2, 0, 4.2]) addLMBox(bx + 0.95, 1.58, bz + dz, 0.14, 2.9, 0.14, 0x3b4856)
    addLMBox(bx + 0.95, 1.55, bz - 2.1, 0.06, 2.1, 4.0, 0x8cc2d4)
    addLMBox(bx + 0.95, 1.55, bz + 2.1, 0.06, 2.1, 4.0, 0x8cc2d4)
    // Illuminated bilingual bus route lightbox (faces West toward road)
    addLMBox(bx + 0.85, 1.55, bz - 4.4, 0.24, 2.3, 1.55, 0x26323e)
    const bb = makeAtlasPlane(1.42, 0.95, SIGN_RECTS.busBoard, 1024, 1024)
    bb.translate(0, 0, 0.14)
    addTransformed(signFaceGeos, bb, bx + 0.85, 1.75, bz - 4.4, -PI / 2)
    // Timber bench
    addLMBox(bx + 0.45, 0.56, bz + 0.5, 0.52, 0.08, 4.4, 0xb8763e)
    for (const dz of [-1.4, 1.4]) addLMBox(bx + 0.45, 0.34, bz + 0.5 + dz, 0.44, 0.38, 0.1, 0x3b4856)
    // Two waiting stylized commuters under shelter (safely at x = 9.3, 2.3m inside sidewalk!)
    for (const [cx, cz, shirt, pants] of [[9.2, bz - 1.2, 0x3e88c7, 0x2d3748], [9.4, bz + 1.9, 0xe89c3a, 0x3b4a5e]]) {
      addLMCyl(cx, 0.52, cz, 0.13, 0.15, 0.78, 8, pants)
      addLMCyl(cx, 1.12, cz, 0.17, 0.14, 0.56, 8, shirt)
      addLMCyl(cx, 1.54, cz, 0.11, 0.11, 0.22, 8, 0xf2c9a0)
    }
  }

  // --- 7D. Corner 2 Seaside Viewing Deck at (637, -1050) ---
  {
    addLMBox(637.0, 0.16, -1050, 7.2, 0.25, 16, 0xc7955e) // Warm timber boardwalk viewing terrace projecting over the sand
    addLMBox(640.5, 0.65, -1050, 0.16, 1.0, 15.8, 0xf4f6f8)
    addLMBox(637.0, 0.65, -1057.9, 7.0, 1.0, 0.16, 0xf4f6f8)
    addLMBox(637.0, 0.65, -1042.1, 7.0, 1.0, 0.16, 0xf4f6f8)
  }

  // --- 7E. Seaview U-Turn Plaza Landmark: Iconic White Coastal Sail Monument (620, -2070.2) ---
  {
    const mx = BULB_CX, mz = -2070.2
    // Circular granite pedestal cleanly inside the northern bulb promenade (between curb -2066.5 and seawall -2073.16!)
    addLMCyl(mx, 0.52, mz, 2.1, 2.4, 0.85, 20, 0xe5e0d5)
    addLMCyl(mx, 0.98, mz, 1.5, 1.8, 0.30, 20, 0x1b8ca8)
    // Sweeping twin curved white sails rising 13.5m against the bay sky
    for (const [s, h, w, lean] of [[1, 13.5, 2.2, 0.14], [-1, 9.8, 1.7, -0.18]]) {
      const sh = new T.Shape()
      sh.moveTo(0, 0)
      sh.quadraticCurveTo(s * w * 1.4, h * 0.45, s * w * 0.15, h)
      sh.quadraticCurveTo(s * w * 0.45, h * 0.5, -s * 0.25, 0)
      sh.closePath()
      const eg = colorizeGeo(new T.ExtrudeGeometry(sh, { depth: 0.36, bevelEnabled: false, curveSegments: 12 }), s > 0 ? 0xf8fafc : 0xe2f2f8)
      eg.deleteAttribute('uv')
      dummy.position.set(mx + s * 0.45, 1.05, mz - 0.18)
      dummy.rotation.set(0, lean, 0)
      dummy.scale.set(1, 1, 1); dummy.updateMatrix()
      eg.applyMatrix4(dummy.matrix)
      lmColorGeos.push(eg)
    }
  }

  // --- 7F. Red-and-White Coastal Lighthouse on Offshore Headland (890, -1820) ---
  {
    const lx = 890, lz = -1820, ly = 26
    for (let i = 0; i < 6; i++) {
      const r0 = 3.2 - i * 0.32, r1 = 3.2 - (i + 1) * 0.32
      addLMCyl(lx, ly + i * 3.8 + 1.9, lz, r1, r0, 3.85, 14, i % 2 === 0 ? 0xf7f8fa : 0xd63428)
    }
    addLMCyl(lx, ly + 23.4, lz, 2.1, 1.9, 0.8, 14, 0x26323e)
    addLMCyl(lx, ly + 25.0, lz, 1.35, 1.35, 2.4, 12, 0xfff0b0)
    const dome = colorizeGeo(new T.ConeGeometry(1.85, 2.2, 12), 0xd63428)
    dome.deleteAttribute('uv')
    dummy.position.set(lx, ly + 27.2, lz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix()
    dome.applyMatrix4(dummy.matrix)
    lmColorGeos.push(dome)
  }

  // Merge all landmark geometry, road sign poles, backs & atlas faces
  addMesh(mergeGeos(lmColorGeos, false, true), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, envMapIntensity: 0.45 }), true, true)
  addMesh(mergeGeos(signPoleGeos, false, false), poleMat, false, true)
  addMesh(mergeGeos(signBackGeos, false, false), new T.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.65, metalness: 0.35 }), false, true)
  addMesh(mergeGeos(signFaceGeos, true, false), new T.MeshStandardMaterial({ map: signAtlas, roughness: 0.45, envMapIntensity: 0.4 }), false, false)

  // =========================================================================
  // 8. STOREFRONTS, SHOP SIGNS, HIGHRISE COASTAL SKYLINE
  // =========================================================================
  const bldgList = [], awningList = [], roofList = []
  const bldgColors = [0xf7eedc, 0xf2e3c9, 0xebe6dd, 0xf4dfd2, 0xe4efe9, 0xe8ecf0, 0xf5e8c8, 0xead8c8]
  const awningColors = [0xd6543a, 0x168a7a, 0x2b6ba8, 0xe2a028, 0xc44343, 0x2c7d5e]

  function tryPlaceStorefront(cx, cz, w, d, h, faceYaw, shopIdx = -1) {
    // Check all 4 corners + center against road clearance & ocean/beach
    const hw = w * 0.5 + 1.2, hd = d * 0.5 + 1.2
    const c = cos(faceYaw), s = sin(faceYaw)
    for (const [lx, lz] of [[0, 0], [-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]]) {
      const wx = cx + lx * c + lz * s, wz = cz - lx * s + lz * c
      if (!isClearOfRoad(wx, wz, 5.8) || isInWaterOrBeach(wx, wz, 2)) return
    }
    const col = pick(bldgColors)
    bldgList.push([cx, h * 0.5, cz, w, h, d, faceYaw, 0, 0, col])
    roofList.push([cx, h + 0.35, cz, w + 0.4, 0.7, d + 0.4, faceYaw, 0, 0, rand() < 0.45 ? 0xc25b3c : 0xd5cfc4])
    // Colorful ground-floor shop awning + bilingual shopfront sign facing road (+localZ)
    const fx = cx + s * (d * 0.5 + 0.65), fz = cz + c * (d * 0.5 + 0.65)
    awningList.push([fx, 3.15, fz, w * 0.86, 0.32, 1.35, faceYaw, 0.24, 0, pick(awningColors)])
    const si = shopIdx >= 0 ? shopIdx : floor(rand() * 12)
    const sc = si % 4, sr = floor(si / 4)
    const sp = makeAtlasPlane(min(w * 0.72, 6.2), 1.35, [sc * 256, sr * 128, 256, 128], 1024, 512)
    sp.translate(0, 0, d * 0.5 + 0.08)
    addTransformed(shopSignGeos, sp, cx, 4.15, cz, faceYaw)
  }

  // Stretch 1 storefronts (East & West sides, skipping Exam Center z=-24..24 and School z=-460..-525)
  for (let z = 110; z >= -1150; z -= 24) {
    if (abs(z + 720) < 28 || abs(z + 1050) < 28) continue
    // West side (faces East -> ry = +PI/2)
    const ww = 16 + rand() * 5, wd = 11 + rand() * 4, wh = 10 + floor(rand() * 4) * 3.8
    tryPlaceStorefront(-18.5 - wd * 0.5, z + (rand() - 0.5) * 3, ww, wd, wh, PI / 2)
    // East side (faces West -> ry = -PI/2)
    if (z > -28 && z < 28) continue // Exam Center
    if (z < -456 && z > -528) continue // School Campus
    if (abs(z + 920) < 12) continue // Clear room behind Bus Shelter
    const ew = 16 + rand() * 5, ed = 11 + rand() * 4, eh = 10 + floor(rand() * 4) * 3.8
    tryPlaceStorefront(18.5 + ed * 0.5, z + (rand() - 0.5) * 3, ew, ed, eh, -PI / 2)
  }

  // Cross-street -720 storefronts (East & West arms)
  for (let x = -150; x <= 150; x += 26) {
    if (abs(x) < 30) continue
    for (const s of [-1, 1]) {
      const w = 17 + rand() * 4, d = 11 + rand() * 3, h = 11 + floor(rand() * 3) * 3.8
      tryPlaceStorefront(x, -720 + s * (18.5 + d * 0.5), w, d, h, s > 0 ? PI : 0)
    }
  }

  // Stretch 2 storefronts (z=-1050, x=28..590, South commercial strip & North bayside villas)
  for (let x = -140; x <= 586; x += 26) {
    if (abs(x) < 30 || abs(x - 620) < 32) continue
    // South side (faces North -> ry = PI)
    const sw = 18 + rand() * 5, sd = 12 + rand() * 4, sh = 12 + floor(rand() * 4) * 4.2
    tryPlaceStorefront(x, -1050 + 18.5 + sd * 0.5, sw, sd, sh, PI)
    // North side (lower sunlit coastal cafés & boutique shops, faces South -> ry = 0)
    if (rand() < 0.72) {
      const nw = 15 + rand() * 5, nd = 10 + rand() * 4, nh = 8 + floor(rand() * 3) * 3.4
      tryPlaceStorefront(x, -1050 - 19 - nd * 0.5, nw, nd, nh, 0)
    }
  }

  // Stretch 3/4 West side coastal storefronts, cafés & resort boutique hotels (East side is open ocean!)
  for (let z = -880; z >= -2015; z -= 27) {
    if (abs(z + 1050) < 32) continue
    // Keep extra serene open park feel around Pull-Over zone (-1400..-1250) with slightly recessed coastal villas
    const setback = (z < -1230 && z > -1420) ? 21.5 : 18.5
    const w = 17 + rand() * 5, d = 11 + rand() * 4, h = 9 + floor(rand() * 4) * 3.5
    tryPlaceStorefront(620 - setback - d * 0.5, z + (rand() - 0.5) * 3, w, d, h, PI / 2)
  }

  // Second-row mid-rise neighborhood blocks (adds rich urban depth!)
  const midBlockSpecs = [
    [-68, -1100, 100, 38],
    [68, -960, -60, 42],
    [548, -1960, -1120, 44],
  ]
  for (const [bx, zMin, zMax, step] of midBlockSpecs) {
    for (let z = zMin; z <= zMax; z += step) {
      if (bx > 0 && bx < 120 && z < -440 && z > -540) continue
      const w = 22 + rand() * 14, d = 18 + rand() * 10, h = 22 + rand() * 24
      const x = bx + (rand() - 0.5) * 14
      if (!isClearOfRoad(x, z, 22) || isInWaterOrBeach(x, z, 22)) continue
      bldgList.push([x, h * 0.5, z, w, h, d, 0, 0, 0, pick(bldgColors)])
      roofList.push([x, h + 0.5, z, w + 0.5, 1.0, d + 0.5, 0, 0, 0, 0xc8c4bc])
    }
  }

  const bldgGeo = new T.BoxGeometry(1, 1, 1)
  buildIM(bldgGeo, new T.MeshStandardMaterial({ map: facadeTex, roughness: 0.72, envMapIntensity: 0.45 }), bldgList, true, true)
  buildIM(bldgGeo, new T.MeshStandardMaterial({ roughness: 0.8 }), awningList, false, true)
  buildIM(bldgGeo, new T.MeshStandardMaterial({ roughness: 0.85 }), roofList, false, true)
  if (shopSignGeos.length) {
    addMesh(mergeGeos(shopSignGeos, true, false), new T.MeshStandardMaterial({ map: shopAtlas, roughness: 0.5 }), false, false)
  }

  // --- Highrise Coastal Skyline (CBD Cluster, Midtown West, North Bayside Towers — all inside cam.far=480!) ---
  const towerGlassList = [], towerCrownList = []
  const towerTints = [0xcbe5f5, 0xb8d9ee, 0xd8ecf7, 0xd2e6e8, 0xe8e2d4, 0xa8cde5]

  function addSkyscraper(x, z, w, d, h) {
    if (!isClearOfRoad(x, z, max(w, d) * 0.65 + 14) || isInWaterOrBeach(x, z, max(w, d) * 0.65 + 12)) return
    const tint = pick(towerTints)
    towerGlassList.push([x, h * 0.5, z, w, h, d, 0, 0, 0, tint])
    // Architectural stepped top crown & vertical white fins
    towerCrownList.push([x, h + 2.2, z, w * 0.78, 4.4, d * 0.78, 0, 0, 0, 0xf2f4f7])
    towerCrownList.push([x, h * 0.5, z, w + 0.5, h * 0.96, d * 0.14, 0, 0, 0, 0xeaf0f5])
    if (h > 85) {
      // Sleek coastal spire on supertall towers
      towerCrownList.push([x, h + 11, z, 0.8, 16, 0.8, 0, 0, 0, 0xffffff])
    }
  }

  // 1. Central Coastal CBD Skyline (x in [135..510], z in [-960..-260])
  const cbdSeeds = [
    [175, -360, 26, 24, 72], [235, -430, 30, 28, 96], [190, -560, 24, 24, 68],
    [275, -600, 32, 28, 118], [345, -540, 28, 26, 86], [220, -760, 28, 28, 88],
    [295, -835, 34, 30, 128], [365, -885, 30, 26, 108], [440, -915, 28, 28, 94],
    [495, -830, 32, 26, 112], [415, -760, 26, 24, 82], [250, -945, 26, 24, 76],
    [165, -920, 24, 24, 64], [520, -955, 26, 24, 78], [330, -700, 30, 28, 102],
    [140, -820, 24, 22, 62], [460, -670, 28, 26, 88], [385, -965, 24, 24, 72],
  ]
  for (const t of cbdSeeds) addSkyscraper(...t)

  // 2. West Midtown Residential Towers (x in [-165..-95], z in [-960..-160])
  for (let z = -940; z <= -140; z += 95) {
    addSkyscraper(-115 - rand() * 45, z + (rand() - 0.5) * 28, 22 + rand() * 8, 20 + rand() * 8, 48 + rand() * 44)
  }

  // 3. North Bayside Resort Highrises (x in [460..545], z in [-1860..-1160])
  for (let z = -1860; z <= -1160; z += 110) {
    addSkyscraper(490 + rand() * 45, z + (rand() - 0.5) * 32, 22 + rand() * 8, 20 + rand() * 8, 52 + rand() * 48)
  }

  buildIM(
    bldgGeo,
    new T.MeshStandardMaterial({ map: towerTex, roughness: 0.22, metalness: 0.42, envMapIntensity: 0.95 }),
    towerGlassList,
    false,
    true
  )
  buildIM(
    bldgGeo,
    new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15 }),
    towerCrownList,
    false,
    true
  )

  // =========================================================================
  // 9. LUSH COASTAL TREES (BROADLEAF CAMPHOR, FLAME BLOSSOMS, PALMS & HEDGES)
  // =========================================================================
  const trunkList = [], crownList = [], palmTrunkList = [], palmCrownList = [], hedgeList = [], flowerList = []
  const greenLeafCols = [0x3d8a42, 0x4ca04c, 0x2f7539, 0x5cab4f, 0x3b8045]
  const blossomCols = [0xf26b8a, 0xff7c54, 0xf78da7, 0xff9e44]

  function addBroadleaf(x, z, scale = 1, blossom = false) {
    if (!isClearOfRoad(x, z, 1.6)) return
    const h = (4.6 + rand() * 2.2) * scale, ry = rand() * TAU
    trunkList.push([x, h * 0.28, z, 0.22 * scale, h * 0.56, 0.22 * scale, ry, 0, 0, 0x614635])
    const baseCol = blossom ? pick(blossomCols) : pick(greenLeafCols)
    const cr = h * 0.36
    crownList.push([x, h * 0.72, z, cr * 1.15, cr * 0.82, cr * 1.15, ry, 0, 0, baseCol])
    for (let k = 0; k < 2; k++) {
      const a = ry + k * 2.4 + 0.5, d = cr * 0.48
      crownList.push([x + cos(a) * d, h * (0.62 + k * 0.08), z + sin(a) * d, cr * 0.75, cr * 0.62, cr * 0.75, a, 0, 0, baseCol])
    }
  }

  function addPalm(x, z, scale = 1) {
    if (!isClearOfRoad(x, z, 1.5)) return
    const h = (6.8 + rand() * 3.0) * scale, ry = rand() * TAU, lean = (rand() - 0.5) * 0.14
    palmTrunkList.push([x, h * 0.5, z, 0.24 * scale, h, 0.24 * scale, ry, lean, 0, 0x8a6d52])
    const topX = x + sin(lean) * h * 0.5 * sin(ry), topZ = z + sin(lean) * h * 0.5 * cos(ry)
    palmCrownList.push([topX, h - 0.15, topZ, scale * 1.05, scale * 0.95, scale * 1.05, ry, 0, 0, pick([0x439642, 0x52a848, 0x38853c])])
  }

  function addHedge(x, z, len, ry) {
    if (!isClearOfRoad(x, z, 1.4)) return
    hedgeList.push([x, 0.48, z, 0.85, 0.68, len, ry, 0, 0, pick([0x3b853e, 0x489646, 0x2f7539])])
    if (rand() < 0.65) {
      flowerList.push([x, 0.84, z, 0.55, 0.18, len * 0.72, ry, 0, 0, pick([0xf55d7a, 0xffc83b, 0xff7043, 0xf78cb5])])
    }
  }

  // Stretch 1 tree-lined boulevard (broadleaf shade trees + occasional coastal flame blossoms)
  for (let z = 140; z >= -1160; z -= 22) {
    if (abs(z + 720) < 22 || abs(z + 1050) < 22) continue
    if (abs(z + 265) < 8 || abs(z + 490) < 10) continue
    addBroadleaf(-10.2, z, 1.0, rand() < 0.22)
    if (abs(z + 920) > 12 && abs(z) > 12) addBroadleaf(10.2, z, 1.0, rand() < 0.22)
    if (abs(z + 720) > 28 && abs(z + 1050) > 28) {
      addHedge(-10.8, z + 11, 5.4, 0)
      if (abs(z + 920) > 14 && abs(z + 490) > 26 && abs(z) > 24) addHedge(10.8, z + 11, 5.4, 0)
    }
  }

  // Stretch 2 palm & broadleaf coastal avenue (x = 24..590)
  for (let x = -150; x <= 592; x += 22) {
    if (abs(x) < 22 || abs(x - 620) < 24) continue
    addPalm(x, -1050 - 10.2, 0.95 + rand() * 0.2)
    if (rand() < 0.5) addPalm(x, -1050 + 10.2, 0.95 + rand() * 0.15)
    else addBroadleaf(x, -1050 + 10.4, 0.95, rand() < 0.25)
    addHedge(x + 11, -1050 - 10.8, 5.2, PI / 2)
  }

  // Stretch 3/4 Coastal Boulevard: swaying Palm Promenade on the East boardwalk, shade trees on West!
  for (let z = -865; z >= -2020; z -= 20) {
    if (abs(z + 1050) < 22) continue
    // East seaside boardwalk palms (x = 631.6, safely inside 6.4m boardwalk!)
    addPalm(631.6, z, 1.0 + rand() * 0.25)
    // West sidewalk trees (set back cleanly to x = 609.2 so x=613 pull-over curb is 100% open!)
    if (rand() < 0.6) addPalm(609.2, z, 0.95)
    else addBroadleaf(609.2, z, 0.92, rand() < 0.28)
    if (z > -1230 || z < -1415) addHedge(608.6, z + 10, 4.8, 0)
  }

  // Palm grove & flowerbeds framing the outer perimeter of the U-turn plaza (safely >= 3.2m outside bulb curb!)
  for (let i = 0; i < 14; i++) {
    const th = -PI * (0.04 + i * 0.072)
    const r = BULB_R + 3.8 + (i % 2) * 1.4
    const px = BULB_CX + r * cos(th), pz = BULB_CZ + r * sin(th)
    if (abs(px - BULB_CX) < 5.5 && pz < -2068) continue // Keep unobstructed view of Sail Monument!
    addPalm(px, pz, 1.0 + rand() * 0.2)
  }

  // Build custom radiating palm-frond crown geometry (merged 8 arched fronds for instant tropical charm!)
  const palmFrondGeos = []
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    const fg = new T.ConeGeometry(0.52, 3.2, 4)
    fg.scale(1, 1, 0.18)
    fg.translate(0, 1.4, 0)
    fg.rotateX(1.12 + (i % 2) * 0.22)
    fg.rotateY(a)
    palmFrondGeos.push(fg)
  }
  const palmCrownGeo = mergeGeos(palmFrondGeos, false, false)

  const treeMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, flatShading: true, envMapIntensity: 0.35 })
  buildIM(new T.CylinderGeometry(0.65, 1.0, 1, 6), treeMat, trunkList, true, true)
  buildIM(new T.IcosahedronGeometry(1, 1), treeMat, crownList, true, true)
  buildIM(new T.CylinderGeometry(0.55, 1.0, 1, 7), treeMat, palmTrunkList, true, true)
  buildIM(palmCrownGeo, treeMat, palmCrownList, true, true)
  buildIM(new T.BoxGeometry(1, 1, 1), treeMat, hedgeList, false, true)
  buildIM(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }), flowerList, false, true)

  // =========================================================================
  // 10. STREETLIGHTS, COASTAL BALUSTRADE, SHARED BIKES, BEACH UMBRELLAS & SAILBOATS
  // =========================================================================
  const lampList = [], lampHeadList = [], railList = [], bikeFrameList = [], bikeWheelList = []

  // Sleek curved coastal streetlamp geometry
  const lampPoleGeo = mergeGeos([
    (() => { const g = new T.CylinderGeometry(0.075, 0.12, 7.6, 8); g.translate(0, 3.8, 0); return g })(),
    (() => { const g = new T.BoxGeometry(1.75, 0.11, 0.14); g.translate(0.85, 7.55, 0); return g })(),
  ], false, false)
  const lampGlowGeo = new T.BoxGeometry(0.68, 0.08, 0.26)

  const addLamp = (x, z, ry) => {
    if (!isClearOfRoad(x, z, 1.0)) return
    lampList.push([x, 0, z, 1, 1, 1, ry])
    const c = cos(ry), s = sin(ry)
    lampHeadList.push([x + c * 1.5, 7.48, z - s * 1.5, 1, 1, 1, ry])
  }

  for (let z = 120; z >= -1140; z -= 38) {
    if (abs(z + 720) < 22 || abs(z + 1050) < 22) continue
    addLamp(-8.5, z, 0)         // arm reaches +X over west curb
    if (abs(z + 920) > 10) addLamp(8.5, z, PI) // arm reaches -X over east curb
  }
  for (let x = -130; x <= 575; x += 38) {
    if (abs(x) < 22 || abs(x - 620) < 24) continue
    addLamp(x, -1050 - 8.5, -PI / 2)
    addLamp(x, -1050 + 8.5, PI / 2)
  }
  for (let z = -880; z >= -2010; z -= 38) {
    if (abs(z + 1050) < 22) continue
    addLamp(611.2, z, 0)        // safely 1.8m west of x=613 pull-over curb!
    addLamp(628.6, z, PI)
  }
  // U-turn bulb perimeter lamps (safely outside bulb curb!)
  for (let i = 0; i < 6; i++) {
    const th = -PI * (0.1 + i * 0.16)
    const lx = BULB_CX + (BULB_R + 1.9) * cos(th), lz = BULB_CZ + (BULB_R + 1.9) * sin(th)
    const ry = atan2(-(BULB_CZ - lz), BULB_CX - lx)
    addLamp(lx, lz, ry)
  }

  buildIM(lampPoleGeo, poleMat, lampList, false, false)
  buildIM(lampGlowGeo, new T.MeshBasicMaterial({ color: 0xfff6dc }), lampHeadList, false, false)

  // Crisp white coastal seaside balustrade along East boardwalk (x = 636.3) & U-turn overlook
  const railSegGeo = mergeGeos([
    (() => { const g = new T.BoxGeometry(0.14, 0.12, 4.0); g.translate(0, 1.05, 0); return g })(),
    (() => { const g = new T.BoxGeometry(0.10, 0.08, 4.0); g.translate(0, 0.35, 0); return g })(),
    (() => { const g = new T.BoxGeometry(0.18, 1.05, 0.18); g.translate(0, 0.55, -1.9); return g })(),
    (() => { const g = new T.BoxGeometry(0.08, 0.72, 0.08); g.translate(0, 0.7, -0.95); return g })(),
    (() => { const g = new T.BoxGeometry(0.08, 0.72, 0.08); g.translate(0, 0.7, 0); return g })(),
    (() => { const g = new T.BoxGeometry(0.08, 0.72, 0.08); g.translate(0, 0.7, 0.95); return g })(),
  ], false, false)
  for (let z = -846; z >= -2030; z -= 4) {
    if (abs(z + 1050) < 9) continue // Open onto viewing deck at Corner 2
    railList.push([633.4, WALK_Y, z, 1, 1, 1, 0])
  }
  for (let i = 0; i < bulbSeaEnd - 1; i++) {
    const [x0, z0] = bulb.pts[i], [nx0, nz0] = bulb.norms[i]
    const [x1, z1] = bulb.pts[i + 1], [nx1, nz1] = bulb.norms[i + 1]
    const ax = x0 + nx0 * 6.4, az = z0 + nz0 * 6.4
    const bx = x1 + nx1 * 6.4, bz = z1 + nz1 * 6.4
    const segL = hypot(bx - ax, bz - az)
    railList.push([(ax + bx) * 0.5, WALK_Y, (az + bz) * 0.5, 1, 1, segL / 4, atan2(bx - ax, bz - az)])
  }
  buildIM(railSegGeo, new T.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.5 }), railList, false, true)

  // Charming rows of sunny yellow & sky-blue Chinese shared bicycles parked on sidewalks!
  const addBikeRack = (x, z, ry, count) => {
    const c = cos(ry), s = sin(ry)
    for (let i = 0; i < count; i++) {
      const bx = x + c * (i * 0.62), bz = z - s * (i * 0.62)
      if (!isClearOfRoad(bx, bz, 1.5)) continue
      const col = i % 2 === 0 ? 0xf7be16 : 0x2698e6 // Iconic yellow & blue shared bikes!
      bikeFrameList.push([bx, WALK_Y + 0.58, bz, 0.14, 0.45, 1.15, ry, 0, 0, col])
      bikeWheelList.push([bx + s * 0.42, WALK_Y + 0.30, bz + c * 0.42, 0.08, 0.58, 0.58, ry, 0, 0, 0x1e2228])
      bikeWheelList.push([bx - s * 0.42, WALK_Y + 0.30, bz - c * 0.42, 0.08, 0.58, 0.58, ry, 0, 0, 0x1e2228])
    }
  }
  addBikeRack(10.0, -911.5, PI / 2, 6)  // Next to Bus Stop!
  addBikeRack(-10.2, -252, PI / 2, 5)   // Near Crosswalk café
  addBikeRack(630.4, -1185, PI / 2, 6)  // Coastal boardwalk bike dock
  addBikeRack(630.4, -1520, PI / 2, 6)  // Mid coastal boardwalk
  addBikeRack(630.4, -1965, PI / 2, 5)  // Near U-turn plaza
  buildIM(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }), bikeFrameList, false, false)
  buildIM(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), bikeWheelList, false, false)

  // Colorful coastal beach umbrellas along the golden sand (x = 641..653)
  const umbPoleList = [], umbTopList = []
  const umbCols = [0xe84838, 0x2496d4, 0xf6ba28, 0x1aa88e, 0xf26f94]
  for (let z = -980; z >= -1990; z -= 42) {
    const ux = 641.5 + rand() * 11, uz = z + (rand() - 0.5) * 14
    const uy = -0.52 - (ux - 634) * 0.044
    umbPoleList.push([ux, uy + 1.15, uz, 0.06, 2.3, 0.06, 0])
    umbTopList.push([ux, uy + 2.25, uz, 1.9, 0.72, 1.9, rand() * TAU, 0, 0, pick(umbCols)])
  }
  buildIM(new T.CylinderGeometry(0.5, 0.5, 1, 6), new T.MeshStandardMaterial({ color: 0xeae5d8, roughness: 0.7 }), umbPoleList, false, false)
  buildIM(new T.ConeGeometry(1, 1, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, flatShading: true }), umbTopList, false, false)

  // Sailboats gently bobbing on the turquoise coastal bay!
  const sailboats = []
  const hullGeo = new T.BoxGeometry(2.2, 1.0, 6.2)
  const sailShape = new T.Shape()
  sailShape.moveTo(0, 0); sailShape.lineTo(0, 7.6); sailShape.lineTo(3.4, 0.4); sailShape.closePath()
  const sailGeo = new T.ShapeGeometry(sailShape)
  sailGeo.rotateY(PI / 2)
  const jibShape = new T.Shape()
  jibShape.moveTo(0, 0.6); jibShape.lineTo(0, 6.2); jibShape.lineTo(-2.1, 0.6); jibShape.closePath()
  const jibGeo = new T.ShapeGeometry(jibShape)
  jibGeo.rotateY(PI / 2)
  const sailFullGeo = mergeGeos([sailGeo, jibGeo], false, false)
  const hullMat = new T.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.4 })
  const sailMat = new T.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.55, side: T.DoubleSide })

  const boatCoords = [
    [715, -1045], [755, -1180], [725, -1340], [790, -1480], [735, -1620],
    [780, -1780], [740, -1950], [695, -2140], [560, -2170], [820, -2110],
    [810, -1240], [745, -950],
  ]
  for (let i = 0; i < boatCoords.length; i++) {
    const [bx, bz] = boatCoords[i]
    const bg = new T.Group()
    bg.position.set(bx, -1.55, bz)
    const baseYaw = rand() * TAU
    bg.rotation.y = baseYaw
    const hm = new T.Mesh(hullGeo, hullMat); hm.position.y = 0.25; bg.add(hm)
    const sm = new T.Mesh(sailFullGeo, sailMat); sm.position.y = 0.8; bg.add(sm)
    group.add(bg)
    sailboats.push({ g: bg, x: bx, z: bz, yaw: baseYaw, phase: i * 1.37 })
  }

  // =========================================================================
  // 11. PARKED SCENIC TRAFFIC (STRICTLY OUT OF DRIVING LANES & PULL-OVER CURBS!)
  // =========================================================================
  // Sleek sculpted extruded sedan body + glass cabin for instanced parked cars
  function makeCarProfileGeo(w, pts2D) {
    const sh = new T.Shape()
    sh.moveTo(pts2D[0][0], pts2D[0][1])
    for (let i = 1; i < pts2D.length; i++) sh.lineTo(pts2D[i][0], pts2D[i][1])
    sh.closePath()
    const g = new T.ExtrudeGeometry(sh, { depth: w, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 })
    g.translate(0, 0, -w * 0.5)
    g.rotateY(-PI / 2) // Maps shape +X -> local +Z (rear), -X -> local -Z (front nose!)
    g.deleteAttribute('uv')
    return g
  }

  const parkedBodyGeo = makeCarProfileGeo(1.66, [
    [-2.15, 0.28], [-2.10, 0.72], [-1.25, 0.86], [-0.55, 1.38],
    [0.72, 1.38], [1.45, 0.90], [2.12, 0.82], [2.15, 0.28],
  ])
  const parkedGlassGeo = makeCarProfileGeo(1.52, [
    [-1.12, 0.88], [-0.52, 1.33], [0.68, 1.33], [1.32, 0.92],
  ])
  const parkedWheelGeo = mergeGeos([
    (() => { const g = new T.CylinderGeometry(0.30, 0.30, 0.22, 12); g.rotateZ(PI / 2); g.translate(-0.78, 0.30, -1.32); return g })(),
    (() => { const g = new T.CylinderGeometry(0.30, 0.30, 0.22, 12); g.rotateZ(PI / 2); g.translate(0.78, 0.30, -1.32); return g })(),
    (() => { const g = new T.CylinderGeometry(0.30, 0.30, 0.22, 12); g.rotateZ(PI / 2); g.translate(-0.78, 0.30, 1.32); return g })(),
    (() => { const g = new T.CylinderGeometry(0.30, 0.30, 0.22, 12); g.rotateZ(PI / 2); g.translate(0.78, 0.30, 1.32); return g })(),
  ], false, false)

  const pBodyList = [], pGlassList = [], pWheelList = [], pShadowList = []
  const carPaintCols = [0xf2f4f6, 0xcbd2da, 0x394554, 0x265e8c, 0xba3834, 0x3b7d6a, 0xd8c39e, 0x283447, 0xe8a82e]

  function tryPlaceParkedCar(x, z, yaw, yBase = WALK_Y) {
    // STRICT safety buffer: at least 5.2m outside EVERY road curb (total >= 12.2m from centerline)!
    if (!isClearOfRoad(x, z, 5.2) || isInWaterOrBeach(x, z, 3.0)) return
    // Extra strict clearance near southbound pull-over curb (x=613, z in [-1420..-1230]) & U-turn!
    if (abs(x - 613) < 8 && z < -1220 && z > -1430) return
    if (hypot(x - BULB_CX, z - BULB_CZ) < BULB_R + 10) return
    const col = pick(carPaintCols)
    pBodyList.push([x, yBase, z, 1, 1, 1, yaw, 0, 0, col])
    pGlassList.push([x, yBase, z, 1, 1, 1, yaw, 0, 0, 0x22384c])
    pWheelList.push([x, yBase, z, 1, 1, 1, yaw, 0, 0, 0x1a1e24])
    pShadowList.push([x, yBase + 0.025, z, 2.5, 1, 5.2, yaw])
  }

  // Exam Center parking lot (east of Start, x = 14.2, facing West toward road)
  for (let z = -18; z <= 18; z += 4.2) {
    if (abs(z) < 4) continue
    tryPlaceParkedCar(14.5, z, PI / 2)
  }
  // Recessed storefront forecourt parking pockets along Stretch 1 (x = +/-13.8)
  for (let z = -75; z >= -980; z -= 58) {
    if (abs(z + 490) < 40 || abs(z + 720) < 35 || abs(z + 920) < 28 || abs(z + 265) < 24) continue
    tryPlaceParkedCar(-13.8, z, rand() < 0.5 ? 0 : PI)
    tryPlaceParkedCar(13.8, z - 24, rand() < 0.5 ? 0 : PI)
  }
  // Side-street parked cars along cross-street -720 (off main road, |x| > 36)
  for (let x = -140; x <= 140; x += 36) {
    if (abs(x) < 38) continue
    tryPlaceParkedCar(x, -720 - 13.6, PI / 2)
    tryPlaceParkedCar(x + 14, -720 + 13.6, -PI / 2)
  }
  // Stretch 2 storefront forecourt bays (z = -1036.2, well south of sidewalk!)
  for (let x = 45; x <= 555; x += 48) {
    tryPlaceParkedCar(x, -1050 + 13.8, -PI / 2)
    if (rand() < 0.6) tryPlaceParkedCar(x + 22, -1050 - 13.8, PI / 2)
  }
  // Stretch 3/4 West resort forecourts (x = 605.5, 7.5m west of curb x=613, outside pull-over zone!)
  for (let z = -1120; z >= -1960; z -= 68) {
    tryPlaceParkedCar(605.5, z, rand() < 0.5 ? 0 : PI)
  }

  const shadowTex = mkTex(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 8, 64, 64, 64)
    g.addColorStop(0, 'rgba(10,16,28,0.72)')
    g.addColorStop(0.6, 'rgba(12,18,30,0.34)')
    g.addColorStop(1, 'rgba(12,18,30,0)')
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  })
  const contactShadowMat = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  const shadowQuadGeo = new T.PlaneGeometry(1, 1); shadowQuadGeo.rotateX(-PI / 2)

  buildIM(parkedBodyGeo, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.30, metalness: 0.32, envMapIntensity: 0.8 }), pBodyList, true, true)
  buildIM(parkedGlassGeo, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14, metalness: 0.65, envMapIntensity: 1.1 }), pGlassList, false, false)
  buildIM(parkedWheelGeo, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), pWheelList, false, false)
  buildIM(shadowQuadGeo, contactShadowMat, pShadowList, false, false)

  // =========================================================================
  // 12. DYNAMIC INTERACTIVE ACTORS (PEDESTRIAN, SLOW LEAD CAR, ONCOMING BUS)
  // =========================================================================

  // --- 12A. Walk-Animated Pedestrian at (pedX, 0, -265) ---
  const pedGroup = new T.Group()
  pedGroup.position.set(8, 0, -265)
  group.add(pedGroup)

  const pedShadow = new T.Mesh(shadowQuadGeo, contactShadowMat)
  pedShadow.position.set(0, 0.022, 0); pedShadow.scale.set(0.9, 1, 0.9)
  pedGroup.add(pedShadow)

  const pedBody = new T.Group()
  pedBody.position.y = 0.86
  pedGroup.add(pedBody)

  const pedMat = (hex, r = 0.78) => new T.MeshStandardMaterial({ color: hex, roughness: r })
  const jacketMat = pedMat(0xeb5638, 0.72)  // High-visibility sunlit coral-orange jacket
  const pantsMat = pedMat(0x283a52, 0.85)
  const skinMat = pedMat(0xf4caa2, 0.75)
  const shoeMat = pedMat(0xf4f5f7, 0.7)
  const hairMat = pedMat(0x1f2228, 0.85)
  const bagMat = pedMat(0xf6c945, 0.75)

  // Torso, shirt collar & backpack (local forward = -Z)
  const pedTorso = new T.Mesh(new T.BoxGeometry(0.42, 0.54, 0.24), jacketMat)
  pedTorso.position.y = 0.28; pedBody.add(pedTorso)
  const pedBackpack = new T.Mesh(new T.BoxGeometry(0.32, 0.38, 0.16), bagMat)
  pedBackpack.position.set(0, 0.30, 0.17); pedBody.add(pedBackpack)

  // Head + sporty sun cap visor pointing -Z (forward)
  const pedHead = new T.Group()
  pedHead.position.y = 0.68; pedBody.add(pedHead)
  pedHead.add(new T.Mesh(new T.SphereGeometry(0.13, 12, 10), skinMat))
  const pedCap = new T.Mesh(new T.SphereGeometry(0.136, 12, 8, 0, TAU, 0, PI * 0.55), pedMat(0x1d6896))
  pedCap.position.y = 0.02; pedHead.add(pedCap)
  const pedVisor = new T.Mesh(new T.BoxGeometry(0.17, 0.025, 0.13), pedMat(0x1d6896))
  pedVisor.position.set(0, 0.04, -0.14); pedHead.add(pedVisor)
  const pedHair = new T.Mesh(new T.BoxGeometry(0.20, 0.12, 0.14), hairMat)
  pedHair.position.set(0, -0.02, 0.07); pedHead.add(pedHair)

  // Articulated Legs & Arms pivoted at hips and shoulders
  const makeLimb = (px, py, w, len, mat, footMat = null) => {
    const piv = new T.Group()
    piv.position.set(px, py, 0)
    const seg = new T.Mesh(new T.BoxGeometry(w, len, w), mat)
    seg.position.y = -len * 0.5
    piv.add(seg)
    if (footMat) {
      const shoe = new T.Mesh(new T.BoxGeometry(w + 0.02, 0.10, 0.24), footMat)
      shoe.position.set(0, -len + 0.05, -0.04)
      piv.add(shoe)
    }
    pedBody.add(piv)
    return piv
  }
  const pedLegL = makeLimb(-0.11, 0.02, 0.13, 0.84, pantsMat, shoeMat)
  const pedLegR = makeLimb(0.11, 0.02, 0.13, 0.84, pantsMat, shoeMat)
  const pedArmL = makeLimb(-0.27, 0.50, 0.105, 0.56, jacketMat)
  const pedArmR = makeLimb(0.27, 0.50, 0.105, 0.56, jacketMat)
  for (const a of [pedArmL, pedArmR]) {
    const hand = new T.Mesh(new T.SphereGeometry(0.052, 8, 6), skinMat)
    hand.position.y = -0.58; a.add(hand)
  }

  // --- 12B. Attractive Moving Slow Lead Car at (614.75, 0, passZ), Facing South (+Z -> ry = PI) ---
  const slowCarGroup = new T.Group()
  slowCarGroup.position.set(614.75, 0, -1640)
  slowCarGroup.rotation.y = PI // Nose (-Z) rotated PI -> faces South (+Z)!
  group.add(slowCarGroup)

  const slowPaintMat = new T.MeshPhysicalMaterial({
    color: 0x2688c7, metalness: 0.34, roughness: 0.24, clearcoat: 0.65, envMapIntensity: 0.95,
  })
  const slowGlassMat = new T.MeshStandardMaterial({ color: 0x1c3244, metalness: 0.68, roughness: 0.12, envMapIntensity: 1.25 })
  const chromeMat = new T.MeshStandardMaterial({ color: 0xd0d8e0, metalness: 0.85, roughness: 0.22 })
  const darkTrimMat = new T.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.75 })
  const tailLedMat = new T.MeshStandardMaterial({ color: 0xd81818, emissive: 0xff2818, emissiveIntensity: 0.95, roughness: 0.2 })
  const headLedMat = new T.MeshBasicMaterial({ color: 0xfff8de })

  // Sculpted sporty coastal sedan shell (local -Z = front, +Z = rear)
  const slowShell = new T.Mesh(makeCarProfileGeo(1.74, [
    [-2.20, 0.26], [-2.18, 0.66], [-1.32, 0.88], [-0.54, 1.42],
    [0.66, 1.42], [1.46, 0.94], [2.14, 0.86], [2.20, 0.56], [2.14, 0.26],
  ]), slowPaintMat)
  slowShell.castShadow = slowShell.receiveShadow = true
  slowCarGroup.add(slowShell)

  const slowCabin = new T.Mesh(makeCarProfileGeo(1.58, [
    [-1.18, 0.90], [-0.50, 1.37], [0.62, 1.37], [1.34, 0.96],
  ]), slowGlassMat)
  slowCarGroup.add(slowCabin)

  // Bumpers, grille, mirrors, full-width red LED taillight bar (highly visible to overtaking player!)
  const addPart = (p, geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m }
  addPart(slowCarGroup, new T.BoxGeometry(1.78, 0.16, 4.38), darkTrimMat, 0, 0.26, 0)
  addPart(slowCarGroup, new T.BoxGeometry(0.92, 0.18, 0.06), darkTrimMat, 0, 0.54, -2.24)
  addPart(slowCarGroup, new T.BoxGeometry(0.86, 0.04, 0.08), chromeMat, 0, 0.58, -2.25)
  addPart(slowCarGroup, new T.BoxGeometry(1.58, 0.10, 0.07), tailLedMat, 0, 0.78, 2.21) // Full-width LED taillight!
  for (const s of [-1, 1]) {
    addPart(slowCarGroup, new T.BoxGeometry(0.36, 0.13, 0.08), headLedMat, s * 0.64, 0.62, -2.23)
    addPart(slowCarGroup, new T.BoxGeometry(0.42, 0.17, 0.09), tailLedMat, s * 0.64, 0.78, 2.22)
    addPart(slowCarGroup, new T.BoxGeometry(0.19, 0.11, 0.14), slowPaintMat, s * 0.96, 1.02, -0.78)
    // Subtle red rear taillight halo sprites
    const tg = new T.Sprite(new T.SpriteMaterial({
      map: haloTex, color: 0xff2b1c, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending,
    }))
    tg.position.set(s * 0.66, 0.78, 2.32); tg.scale.set(0.7, 0.45, 1); slowCarGroup.add(tg)
  }
  // Coastal blue license plate (front & rear)
  const slowPlateTex = mkTex(256, 72, c => {
    c.fillStyle = '#0e4fa3'; c.fillRect(0, 0, 256, 72)
    c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.strokeRect(4, 4, 248, 64)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 42px "Microsoft YaHei",Arial,sans-serif'; c.fillText('闽D·6B821', 128, 38)
  })
  const slowPlateMat = new T.MeshBasicMaterial({ map: slowPlateTex })
  addPart(slowCarGroup, new T.PlaneGeometry(0.46, 0.14), slowPlateMat, 0, 0.56, 2.24)
  const fp = addPart(slowCarGroup, new T.PlaneGeometry(0.46, 0.14), slowPlateMat, 0, 0.42, -2.25)
  fp.rotation.y = PI

  // 4 rotating multi-spoke alloy wheels
  const slowWheels = []
  const makeSpokedWheel = (rad, width) => {
    const wg = new T.Group()
    const tire = new T.Mesh(new T.CylinderGeometry(rad, rad, width, 20), darkTrimMat)
    tire.rotation.z = PI / 2; wg.add(tire)
    const rim = new T.Mesh(new T.CylinderGeometry(rad * 0.66, rad * 0.66, width + 0.02, 16), chromeMat)
    rim.rotation.z = PI / 2; wg.add(rim)
    const bar = new T.Mesh(new T.BoxGeometry(width + 0.03, rad * 1.1, 0.07), darkTrimMat)
    wg.add(bar)
    const bar2 = new T.Mesh(new T.BoxGeometry(width + 0.03, 0.07, rad * 1.1), darkTrimMat)
    wg.add(bar2)
    return wg
  }
  for (const [wx, wz] of [[-0.82, -1.36], [0.82, -1.36], [-0.82, 1.32], [0.82, 1.32]]) {
    const w = makeSpokedWheel(0.31, 0.21)
    w.position.set(wx, 0.31, wz)
    slowCarGroup.add(w)
    slowWheels.push(w)
  }
  const slowShadow = addPart(slowCarGroup, shadowQuadGeo, contactShadowMat, 0, 0.022, 0)
  slowShadow.scale.set(2.8, 1, 5.6)

  // --- 12C. Oncoming Modern Coastal Electric Bus at (oncomingX, 0, -1055.25), Facing West (-X -> ry = +PI/2) ---
  const busGroup = new T.Group()
  busGroup.position.set(480, 0, -1055.25)
  busGroup.rotation.y = PI / 2 // Local front (-Z) rotated +PI/2 -> faces West (-X)!
  group.add(busGroup)

  const busWhiteMat = new T.MeshStandardMaterial({ color: 0xf4f7f8, roughness: 0.32, metalness: 0.12, envMapIntensity: 0.75 })
  const busTealMat = new T.MeshStandardMaterial({ color: 0x109480, roughness: 0.35, metalness: 0.18, envMapIntensity: 0.75 })
  const busGoldMat = new T.MeshStandardMaterial({ color: 0xf2b824, roughness: 0.4 })
  const busGlassMat = new T.MeshStandardMaterial({ color: 0x162634, roughness: 0.12, metalness: 0.7, envMapIntensity: 1.2 })

  // Contoured electric city bus body (10.5m long x 2.48m wide x 3.05m tall)
  addPart(busGroup, new T.BoxGeometry(2.48, 1.05, 10.5), busTealMat, 0, 0.88, 0)         // Lower coastal emerald band
  addPart(busGroup, new T.BoxGeometry(2.50, 0.12, 10.54), busGoldMat, 0, 1.44, 0)        // Warm sunlit gold belt stripe
  addPart(busGroup, new T.BoxGeometry(2.46, 1.48, 10.42), busWhiteMat, 0, 2.24, 0)       // Upper white body
  addPart(busGroup, new T.BoxGeometry(2.50, 1.12, 9.55), busGlassMat, 0, 2.15, 0.08)     // Panoramic side windows
  addPart(busGroup, new T.BoxGeometry(2.36, 1.52, 0.16), busGlassMat, 0, 1.98, -5.22)    // Huge panoramic front windshield
  addPart(busGroup, new T.BoxGeometry(2.26, 1.05, 0.12), busGlassMat, 0, 2.18, 5.22)     // Rear window
  // Roof electric battery pod & AC unit
  addPart(busGroup, new T.BoxGeometry(1.75, 0.36, 5.6), busWhiteMat, 0, 3.16, -0.3)
  addPart(busGroup, new T.BoxGeometry(1.55, 0.24, 2.2), busTealMat, 0, 3.10, 3.4)
  // Front bumper, dark fascia & curb-side passenger doors (+X = North curb side!)
  addPart(busGroup, new T.BoxGeometry(2.52, 0.42, 0.28), darkTrimMat, 0, 0.56, -5.24)
  addPart(busGroup, new T.BoxGeometry(0.08, 1.95, 1.18), busGlassMat, 1.24, 1.38, -3.7)  // Front door
  addPart(busGroup, new T.BoxGeometry(0.08, 1.95, 1.35), busGlassMat, 1.24, 1.38, 0.6)   // Middle door

  // Glowing Amber LED Route Display on front brow ("18路 滨海环线")
  const busLedTex = mkTex(512, 96, c => {
    c.fillStyle = '#0d1218'; c.fillRect(0, 0, 512, 96)
    c.fillStyle = '#ffb824'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 58px "Microsoft YaHei",Arial,sans-serif'
    c.fillText('18路  滨海环线', 256, 50, 480)
  })
  const busLed = addPart(busGroup, new T.PlaneGeometry(1.85, 0.34), new T.MeshBasicMaterial({ map: busLedTex }), 0, 2.78, -5.29)
  busLed.rotation.y = PI

  // Green Chinese EV bus license plate ("闽D 08219D")
  const evPlateTex = mkTex(256, 72, c => {
    const g = c.createLinearGradient(0, 0, 0, 72)
    g.addColorStop(0, '#eef7ee'); g.addColorStop(1, '#4cd46e')
    c.fillStyle = g; c.fillRect(0, 0, 256, 72)
    c.strokeStyle = '#15251a'; c.lineWidth = 4; c.strokeRect(4, 4, 248, 64)
    c.fillStyle = '#101c14'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 38px "Microsoft YaHei",Arial,sans-serif'; c.fillText('闽D 08219D', 128, 38)
  })
  const evPlateMat = new T.MeshBasicMaterial({ map: evPlateTex })
  const bfp = addPart(busGroup, new T.PlaneGeometry(0.52, 0.16), evPlateMat, 0, 0.60, -5.39)
  bfp.rotation.y = PI
  addPart(busGroup, new T.PlaneGeometry(0.52, 0.16), evPlateMat, 0, 0.72, 5.29)

  // Headlights, daytime glow halos, taillights & tall bus mirrors
  for (const s of [-1, 1]) {
    addPart(busGroup, new T.BoxGeometry(0.42, 0.22, 0.08), headLedMat, s * 0.90, 0.78, -5.28)
    const hg = new T.Sprite(new T.SpriteMaterial({
      map: haloTex, color: 0xfff0c8, transparent: true, opacity: 0.65, depthWrite: false, blending: T.AdditiveBlending,
    }))
    hg.position.set(s * 0.90, 0.78, -5.42); hg.scale.set(1.1, 0.8, 1); busGroup.add(hg)
    addPart(busGroup, new T.BoxGeometry(0.32, 0.42, 0.08), tailLedMat, s * 0.96, 1.05, 5.28)
    // Tall cantilevered bus side mirrors
    addPart(busGroup, new T.BoxGeometry(0.28, 0.05, 0.32), darkTrimMat, s * 1.32, 2.38, -5.26)
    addPart(busGroup, new T.BoxGeometry(0.12, 0.42, 0.18), darkTrimMat, s * 1.44, 2.15, -5.38)
  }

  // 4 rotating heavy transit wheels
  const busWheels = []
  for (const [wx, wz] of [[-1.16, -3.05], [1.16, -3.05], [-1.16, 2.85], [1.16, 2.85]]) {
    const w = makeSpokedWheel(0.46, 0.28)
    w.position.set(wx, 0.46, wz)
    busGroup.add(w)
    busWheels.push(w)
  }
  const busShadow = addPart(busGroup, shadowQuadGeo, contactShadowMat, 0, 0.024, 0)
  busShadow.scale.set(3.6, 1, 12.2)

  // =========================================================================
  // 13. PER-TICK UPDATE LOOP (ZERO ALLOCATIONS, DIRTY-FLAGGED LIGHTS)
  // =========================================================================
  let lastRed = null
  let prevPedX = null, pedFacing = PI / 2, pedDist = 0, pedMoving = 0
  let prevPassZ = null, slowSpin = 0
  let prevOncomingX = null, busSpin = 0

  function applyTrafficLight(isRed) {
    const r = !!isRed
    if (r === lastRed) return
    lastRed = r
    for (const h of signalHeads.nsRed) { h.lens.material = r ? redLitMat : redDimMat; h.glow.visible = r }
    for (const h of signalHeads.nsGreen) { h.lens.material = r ? grnDimMat : grnLitMat; h.glow.visible = !r }
    // Cross-street E/W lights show opposite phase
    for (const h of signalHeads.ewRed) { h.lens.material = !r ? redLitMat : redDimMat; h.glow.visible = !r }
    for (const h of signalHeads.ewGreen) { h.lens.material = !r ? grnDimMat : grnLitMat; h.glow.visible = r }
  }
  applyTrafficLight(false)

  function update(params = {}) {
    const time = Number.isFinite(params.time) ? params.time : 0
    const red = !!params.red
    const pedX = Number.isFinite(params.pedX) ? params.pedX : 8
    const passZ = Number.isFinite(params.passZ) ? params.passZ : -1640
    const oncomingX = Number.isFinite(params.oncomingX) ? params.oncomingX : 480

    // 1. Traffic light at z = -720
    applyTrafficLight(red)

    // 2. Walk-animated pedestrian at (pedX, 0, -265), stepping naturally onto sidewalk curbs when |pedX| > 7
    pedGroup.position.set(pedX, smoothstep(HW - 0.1, HW + 0.35, abs(pedX)) * WALK_Y, -265)
    if (prevPedX !== null) {
      const dx = pedX - prevPedX
      if (abs(dx) > 1e-4 && abs(dx) < 5) {
        // Local forward is -Z -> ry = +PI/2 faces West (-X), ry = -PI/2 faces East (+X)
        pedFacing = dx < 0 ? PI / 2 : -PI / 2
        pedDist += abs(dx)
        pedMoving = 1
      } else if (abs(dx) >= 5) {
        pedFacing = pedX >= 0 ? PI / 2 : -PI / 2
        pedDist = 0
      } else {
        pedMoving *= 0.84
      }
    } else {
      pedFacing = pedX >= 0 ? PI / 2 : -PI / 2
    }
    prevPedX = pedX
    pedGroup.rotation.y = pedFacing

    const onRoad = abs(pedX) < HW + 0.3
    const walkAmp = onRoad ? max(pedMoving, 0.85) : pedMoving
    const stridePhase = pedDist > 0.05 ? pedDist * 3.1 : time * 5.6 + pedX * 2.4
    const swing = sin(stridePhase) * walkAmp
    pedLegL.rotation.x = swing * 0.58
    pedLegR.rotation.x = -swing * 0.58
    pedArmL.rotation.x = -swing * 0.48
    pedArmR.rotation.x = swing * 0.48
    pedBody.position.y = 0.86 + abs(sin(stridePhase)) * 0.042 * walkAmp
    pedTorso.rotation.y = swing * 0.08
    pedHead.rotation.y = walkAmp < 0.2 ? sin(time * 1.4) * 0.25 : 0

    // 3. Attractive moving slow lead car facing South at (614.75, 0, passZ)
    slowCarGroup.position.set(614.75, 0, passZ)
    if (prevPassZ !== null) {
      const dz = passZ - prevPassZ
      if (abs(dz) < 12) slowSpin -= dz / 0.31
    }
    prevPassZ = passZ
    for (let i = 0; i < 4; i++) slowWheels[i].rotation.x = slowSpin

    // 4. Oncoming coastal electric bus heading West at (oncomingX, 0, -1055.25)
    busGroup.position.set(oncomingX, 0, -1055.25)
    if (prevOncomingX !== null) {
      const dx = oncomingX - prevOncomingX
      if (abs(dx) < 18) busSpin += dx / 0.46
    }
    prevOncomingX = oncomingX
    for (let i = 0; i < 4; i++) busWheels[i].rotation.x = busSpin

    // 5. Subtle coastal ambient animations (ocean shimmer, flashing caution beacons, school flag, sailboats)
    waterTex.offset.set(time * 0.035, sin(time * 0.35) * 0.04)

    const blink = sin(time * 5.5) > 0
    amberBeaconMat.color.setHex(blink ? 0xffc224 : 0x593e0c)
    for (let i = 0; i < amberSprites.length; i++) amberSprites[i].visible = blink

    if (schoolFlagMesh) {
      const fPos = schoolFlagMesh.geometry.attributes.position
      for (let i = 0; i < fPos.count; i++) {
        const fx = fPos.getX(i)
        fPos.setZ(i, sin(fx * 3.1 - time * 5.2) * 0.11 * (fx / 2.1))
      }
      fPos.needsUpdate = true
    }

    for (let i = 0; i < sailboats.length; i++) {
      const b = sailboats[i]
      b.g.position.y = -1.55 + sin(time * 1.3 + b.phase) * 0.14
      b.g.rotation.z = sin(time * 1.1 + b.phase) * 0.055
      b.g.rotation.x = cos(time * 0.85 + b.phase) * 0.028
    }
  }

  return { group, update }
}
