import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/* All sizes in millimetres. The band lies in the XY plane (finger along Z), head on +Y. */
const BAND_R = 8.9
const BAND_TUBE = 0.85
const BAND_OUTER = BAND_R + BAND_TUBE
const CENTER_R = 3.4
const GIRDLE_Y = BAND_OUTER + CENTER_R * 0.86 + 0.35

type SideStone = { deg: number; z: number; r: number; kind: 'white' | 'amber' }

const SIDE_STONES: SideStone[] = [
  { deg: 19.5, z: -1.05, r: 0.95, kind: 'amber' },
  { deg: 26, z: 1.1, r: 0.88, kind: 'white' },
  { deg: 32.5, z: -0.95, r: 0.88, kind: 'white' },
  { deg: 39, z: 1.05, r: 0.92, kind: 'amber' },
  { deg: 52.5, z: 0.05, r: 0.74, kind: 'white' },
]

const UP = new THREE.Vector3(0, 1, 0)
const Z_AXIS = new THREE.Vector3(0, 0, 1)

/* ---------- Geometry helpers ---------- */

function bandSurfaceRadius(z: number) {
  const clamped = Math.min(Math.abs(z), BAND_TUBE * 0.98)
  return BAND_R + Math.sqrt(BAND_TUBE * BAND_TUBE - clamped * clamped)
}

/** Point on the band's outer surface. `deg` is measured from the top of the ring. */
function surfacePoint(side: number, deg: number, z: number, lift = 0) {
  const phi = THREE.MathUtils.degToRad(deg)
  const r = bandSurfaceRadius(z) + lift
  return new THREE.Vector3(side * Math.sin(phi) * r, Math.cos(phi) * r, z)
}

function surfaceNormal(side: number, deg: number, z: number) {
  const phi = THREE.MathUtils.degToRad(deg)
  const tubeCenter = new THREE.Vector3(side * Math.sin(phi) * BAND_R, Math.cos(phi) * BAND_R, 0)
  return surfacePoint(side, deg, z).sub(tubeCenter).normalize()
}

/** Direction of increasing `deg` along the band (heading down the shank). */
function bandTangent(side: number, deg: number) {
  const phi = THREE.MathUtils.degToRad(deg)
  return new THREE.Vector3(side * Math.cos(phi), -Math.sin(phi), 0)
}

function arcToDeg(mm: number) {
  return THREE.MathUtils.radToDeg(mm / BAND_OUTER)
}

/** Tube whose radius is scaled along its length by `taper(t)`. */
function taperedTube(
  curve: THREE.Curve<THREE.Vector3>,
  segments: number,
  radius: number,
  radialSegments: number,
  taper: (t: number) => number,
) {
  const geo = new THREE.TubeGeometry(curve, segments, radius, radialSegments)
  const pos = geo.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const p = curve.getPointAt(t)
    const s = taper(t)
    for (let j = 0; j <= radialSegments; j++) {
      const idx = i * (radialSegments + 1) + j
      v.fromBufferAttribute(pos, idx).sub(p).multiplyScalar(s).add(p)
      pos.setXYZ(idx, v.x, v.y, v.z)
    }
  }
  geo.computeVertexNormals()
  return geo
}

/** Round brilliant with the classic 57 facets, girdle radius `r`, table up (+Y). */
function brilliantGeometry(r: number) {
  const crownH = 0.32 * r
  const pavilionD = 0.86 * r
  const girdleH = 0.02 * r
  const tableR = 0.57 * r
  const starR = 0.8 * r
  const lowerR = 0.24 * r

  const ring = (count: number, radius: number, y: number, offset: number) =>
    Array.from({ length: count }, (_, i) => {
      const a = ((i + offset) / count) * Math.PI * 2
      return new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius)
    })

  const crownY = (radius: number) => crownH - ((radius - tableR) / (r - tableR)) * (crownH - girdleH)
  const table = ring(8, tableR, crownH, 0)
  const stars = ring(8, starR, crownY(starR) + 0.015 * r, 0.5)
  const girdleTop = ring(16, r, girdleH, 0)
  const girdleBottom = ring(16, r, -girdleH, 0)
  const lower = ring(8, lowerR, -pavilionD * (1 - lowerR / r), 0.5)
  const culet = new THREE.Vector3(0, -pavilionD, 0)
  const tableCenter = new THREE.Vector3(0, crownH, 0)

  const tris: THREE.Vector3[][] = []
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => tris.push([a, b, c])
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    tri(a, b, c)
    tri(a, c, d)
  }

  for (let k = 0; k < 8; k++) {
    const k1 = (k + 1) % 8
    const km = (k + 7) % 8
    tri(tableCenter, table[k], table[k1])
    tri(table[k], table[k1], stars[k])
    quad(table[k], stars[km], girdleTop[2 * k], stars[k])
    tri(stars[k], girdleTop[2 * k], girdleTop[2 * k + 1])
    tri(stars[k], girdleTop[2 * k + 1], girdleTop[(2 * k + 2) % 16])
    quad(culet, lower[km], girdleBottom[2 * k], lower[k])
    tri(lower[k], girdleBottom[2 * k], girdleBottom[2 * k + 1])
    tri(lower[k], girdleBottom[2 * k + 1], girdleBottom[(2 * k + 2) % 16])
  }
  for (let i = 0; i < 16; i++) {
    const j = (i + 1) % 16
    quad(girdleTop[i], girdleBottom[i], girdleBottom[j], girdleTop[j])
  }

  const positions: number[] = []
  const e1 = new THREE.Vector3()
  const e2 = new THREE.Vector3()
  const n = new THREE.Vector3()
  const centroid = new THREE.Vector3()
  for (const [a, b, c] of tris) {
    e1.subVectors(b, a)
    e2.subVectors(c, a)
    n.crossVectors(e1, e2)
    centroid.copy(a).add(b).add(c).divideScalar(3)
    const [p, q, s] = n.dot(centroid) < 0 ? [a, c, b] : [a, b, c]
    positions.push(p.x, p.y, p.z, q.x, q.y, q.z, s.x, s.y, s.z)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.computeVertexNormals()
  return geo
}

function leafGeometry(length: number, width: number) {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(length * 0.25, width * 1.05, length * 0.7, width * 0.85, length, 0)
  shape.bezierCurveTo(length * 0.7, -width * 0.85, length * 0.25, -width * 1.05, 0, 0)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: Math.min(0.06, width * 0.35),
    bevelSegments: 3,
    curveSegments: 14,
  })
  return geo
}

/* ---------- Gem material: refraction, one internal bounce, dispersion ---------- */

const gemVertex = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vObjNormal;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vObjNormal = normal;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const gemFragment = /* glsl */ `
  uniform samplerCube envMap;
  uniform vec3 tint;
  uniform float ior;
  uniform float spread;
  uniform float brightness;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vObjNormal;

  vec3 hash3(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx) - 0.5;
  }

  vec3 trace(vec3 V, vec3 N, vec3 Nin, vec3 Nout, float n) {
    vec3 T = refract(V, N, 1.0 / n);
    vec3 B = reflect(T, Nin);
    vec3 E = refract(B, -Nout, n);
    if (dot(E, E) < 1e-4) {
      B = reflect(B, -Nout);
      E = refract(B, -Nin, n);
      if (dot(E, E) < 1e-4) E = B;
    }
    return textureCube(envMap, E).rgb;
  }

  void main() {
    vec3 V = normalize(vWorldPos - cameraPosition);
    vec3 N = normalize(vWorldNormal);
    vec3 h = hash3(floor(vObjNormal * 23.0 + 0.5) * 7.13);
    vec3 Nin = normalize(-N + h * 1.3);
    vec3 Nout = normalize(N + h.zxy * 1.1);

    vec3 refr = vec3(
      trace(V, N, Nin, Nout, ior - spread).r,
      trace(V, N, Nin, Nout, ior).g,
      trace(V, N, Nin, Nout, ior + spread).b
    );

    float cosT = clamp(dot(-V, N), 0.0, 1.0);
    float f0 = pow((ior - 1.0) / (ior + 1.0), 2.0);
    float fresnel = f0 + (1.0 - f0) * pow(1.0 - cosT, 5.0);
    vec3 refl = textureCube(envMap, reflect(V, N)).rgb;

    vec3 color = refr * tint * brightness * (1.0 - fresnel) + refl * fresnel;
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function gemMaterial(envMap: THREE.Texture, opts: { tint: string; ior: number; spread: number; brightness: number }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      envMap: { value: envMap },
      tint: { value: new THREE.Color(opts.tint) },
      ior: { value: opts.ior },
      spread: { value: opts.spread },
      brightness: { value: opts.brightness },
    },
    vertexShader: gemVertex,
    fragmentShader: gemFragment,
  })
}

/** High-contrast jewellery studio: bright room, very bright softboxes, dark strips for facet contrast. */
function gemEnvironment(renderer: THREE.WebGLRenderer) {
  const envScene = new THREE.Scene()
  const disposables: { dispose: () => void }[] = []

  const roomGeo = new THREE.BoxGeometry(40, 40, 40)
  const roomMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#d9d9df').multiplyScalar(0.55),
    side: THREE.BackSide,
  })
  envScene.add(new THREE.Mesh(roomGeo, roomMat))
  disposables.push(roomGeo, roomMat)

  const panel = (w: number, h: number, pos: [number, number, number], intensity: number, color = '#ffffff') => {
    const geo = new THREE.PlaneGeometry(w, h)
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(...pos)
    mesh.lookAt(0, 0, 0)
    envScene.add(mesh)
    disposables.push(geo, mat)
  }

  panel(16, 16, [0, 19, 0], 8)
  panel(4, 26, [18, 2, 6], 6)
  panel(4, 26, [-18, 2, -6], 6)
  panel(26, 4, [0, 7, -19], 5)
  panel(8, 8, [10, 10, 17], 9)
  panel(6, 6, [-12, -3, 16], 5, '#fff1da')
  panel(5, 5, [14, -10, -12], 5, '#dfeaff')
  panel(3, 3, [-6, 14, 14], 12)

  panel(5, 30, [-17, 0, 9], 0.01)
  panel(5, 30, [16, 0, -10], 0.01)
  panel(30, 5, [0, -6, 18], 0.01)
  panel(5, 30, [8, 0, -18], 0.01)
  panel(5, 30, [-9, 0, -17], 0.01)
  panel(30, 4, [0, 12, 16], 0.01)
  panel(8, 30, [17, 0, 8], 0.02)
  panel(18, 18, [0, -19, 0], 0.05)

  const target = new THREE.WebGLCubeRenderTarget(256, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  })
  const cubeCamera = new THREE.CubeCamera(0.1, 100, target)
  cubeCamera.update(renderer, envScene)
  disposables.forEach((d) => d.dispose())
  return target
}

/* ---------- Ring ---------- */

function buildRing(gemEnv: THREE.Texture) {
  const ring = new THREE.Group()

  const metal = new THREE.MeshPhysicalMaterial({
    color: '#eeece8',
    metalness: 1,
    roughness: 0.12,
    clearcoat: 0.5,
    clearcoatRoughness: 0.08,
  })

  const diamond = gemMaterial(gemEnv, { tint: '#ffffff', ior: 2.42, spread: 0.06, brightness: 1.35 })
  const amber = gemMaterial(gemEnv, { tint: '#d65d1c', ior: 1.77, spread: 0.012, brightness: 2 })

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material = metal) => {
    const mesh = new THREE.Mesh(geo, mat)
    ring.add(mesh)
    return mesh
  }

  const bead = (pos: THREE.Vector3, r: number) => {
    const m = add(new THREE.SphereGeometry(r, 14, 10))
    m.position.copy(pos)
  }

  /** Raised leaf lying on the band surface, base at (deg, z), pointing at `angle` (0 = down the shank, + = towards +z). */
  const surfaceLeaf = (side: number, deg: number, z: number, angle: number, length: number, width: number) => {
    const normal = surfaceNormal(side, deg, z)
    const dir = bandTangent(side, deg)
      .multiplyScalar(Math.cos(angle))
      .add(Z_AXIS.clone().multiplyScalar(Math.sin(angle)))
    dir.sub(normal.clone().multiplyScalar(dir.dot(normal))).normalize()
    const across = new THREE.Vector3().crossVectors(normal, dir)
    const basis = new THREE.Matrix4().makeBasis(dir, across, normal)

    const leaf = new THREE.Group()
    leaf.position.copy(surfacePoint(side, deg, z, -0.02))
    leaf.quaternion.setFromRotationMatrix(basis)

    leaf.add(new THREE.Mesh(leafGeometry(length, width), metal))
    const vein = new THREE.CatmullRomCurve3([
      new THREE.Vector3(length * 0.08, 0, 0.13),
      new THREE.Vector3(length * 0.5, width * 0.08, 0.145),
      new THREE.Vector3(length * 0.88, 0, 0.12),
    ])
    leaf.add(new THREE.Mesh(taperedTube(vein, 16, 0.035, 6, (t) => 1 - t * 0.6), metal))
    ring.add(leaf)
  }

  /** Raised wire following a path given in (deg, z) band coordinates. */
  const surfaceWire = (
    side: number,
    path: [number, number][],
    radius: number,
    taper: (t: number) => number = () => 1,
  ) => {
    const curve = new THREE.CatmullRomCurve3(path.map(([d, z]) => surfacePoint(side, d, z, 0.02)))
    add(taperedTube(curve, Math.max(24, path.length * 6), radius, 8, taper))
    return curve
  }

  const curl = (side: number, deg: number, z: number, radius: number, turnSign: number) => {
    const path: [number, number][] = []
    const turns = 2.6 * Math.PI
    for (let i = 0; i <= 40; i++) {
      const th = (i / 40) * turns
      const rr = radius * (1 - th / (turns * 1.12))
      path.push([deg + arcToDeg(rr * Math.cos(th)), z + turnSign * rr * Math.sin(th)])
    }
    const curve = surfaceWire(side, path, 0.075, (t) => 1 - t * 0.45)
    bead(curve.getPointAt(1), 0.09)
  }

  // Band
  add(new THREE.TorusGeometry(BAND_R, BAND_TUBE, 48, 260))

  // Center stone
  const center = add(brilliantGeometry(CENTER_R), diamond)
  center.position.set(0, GIRDLE_Y, 0)
  center.rotation.y = Math.PI / 16

  // Six tapered claw prongs
  const prongBaseY = BAND_OUTER - 0.25
  const prongAngles = Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2 + Math.PI / 6)
  const radialPoint = (a: number, radial: number, y: number) =>
    new THREE.Vector3(Math.cos(a) * radial, y, Math.sin(a) * radial)

  for (const a of prongAngles) {
    const curve = new THREE.CatmullRomCurve3([
      radialPoint(a, 0.8, prongBaseY),
      radialPoint(a, 1.9, prongBaseY + 1.3),
      radialPoint(a, CENTER_R + 0.28, GIRDLE_Y - 0.75),
      radialPoint(a, CENTER_R + 0.24, GIRDLE_Y + 0.15),
      radialPoint(a, CENTER_R * 0.88, GIRDLE_Y + CENTER_R * 0.3),
    ])
    add(taperedTube(curve, 60, 0.36, 16, (t) => 1 - 0.3 * t))
    const tip = add(new THREE.SphereGeometry(0.29, 18, 14))
    tip.position.copy(curve.getPointAt(1))
    tip.scale.set(1, 0.8, 1)
  }

  // Tulip basket: scalloped wires between prongs, plus the gallery rail under the girdle
  for (let i = 0; i < 6; i++) {
    const a0 = prongAngles[i]
    const a1 = prongAngles[(i + 1) % 6] + (i === 5 ? Math.PI * 2 : 0)
    const mid = (a0 + a1) / 2
    const lowY = prongBaseY + 0.55
    const scallop = new THREE.CatmullRomCurve3([
      radialPoint(a0, 2.05, prongBaseY + 1.45),
      radialPoint(mid - 0.25, 1.75, lowY + 0.2),
      radialPoint(mid, 1.62, lowY),
      radialPoint(mid + 0.25, 1.75, lowY + 0.2),
      radialPoint(a1, 2.05, prongBaseY + 1.45),
    ])
    add(new THREE.TubeGeometry(scallop, 32, 0.15, 8))
  }
  const gallery = add(new THREE.TorusGeometry(CENTER_R + 0.12, 0.16, 12, 120))
  gallery.rotation.x = Math.PI / 2
  gallery.position.y = GIRDLE_Y - 0.8

  for (const side of [-1, 1]) {
    // Shoulder cluster: stones in claw settings on little branches
    for (const stone of SIDE_STONES) {
      const phi = THREE.MathUtils.degToRad(stone.deg)
      const normal = new THREE.Vector3(side * Math.sin(phi), Math.cos(phi), 0)
      const lift = bandSurfaceRadius(Math.min(Math.abs(stone.z), 0.6)) + 0.5
      const pos = normal.clone().multiplyScalar(lift).setZ(stone.z)

      const setting = new THREE.Group()
      setting.position.copy(pos)
      setting.quaternion.setFromUnitVectors(UP, normal)

      const gem = new THREE.Mesh(brilliantGeometry(stone.r), stone.kind === 'amber' ? amber : diamond)
      gem.rotation.y = stone.deg
      setting.add(gem)

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(stone.r * 0.8, stone.r * 0.35, 0.75, 20), metal)
      cup.position.y = -0.52
      setting.add(cup)

      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2 + stone.deg
        const base = new THREE.Vector3(Math.cos(ang) * stone.r * 0.72, -0.45, Math.sin(ang) * stone.r * 0.72)
        const top = new THREE.Vector3(Math.cos(ang) * (stone.r + 0.07), 0.17, Math.sin(ang) * (stone.r + 0.07))
        const claw = new THREE.Mesh(
          taperedTube(new THREE.LineCurve3(base, top), 6, 0.16, 10, (t) => 1 - 0.2 * t),
          metal,
        )
        setting.add(claw)
        const clawTip = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), metal)
        clawTip.position.copy(top)
        setting.add(clawTip)
      }
      ring.add(setting)

      const stoneBase = pos.clone().sub(normal.clone().multiplyScalar(0.8))
      const anchor = surfacePoint(side, stone.deg + 1.5, stone.z * 0.35, -0.12)
      const branch = new THREE.CatmullRomCurve3([
        anchor,
        anchor.clone().lerp(stoneBase, 0.5).add(normal.clone().multiplyScalar(0.12)),
        stoneBase,
      ])
      add(taperedTube(branch, 14, 0.22, 10, (t) => 1 - 0.25 * t))
    }

    // Large leaf in the gap between the last sapphire and the small diamond
    surfaceLeaf(side, 46.5, -0.2, Math.PI + 0.5, 1.45, 0.55)

    // Vine running down the outer face of the shank
    const stemPath: [number, number][] = []
    const start = 55
    const end = 134
    for (let d = start; d <= end; d += 2) {
      const t = (d - start) / (end - start)
      stemPath.push([d, 0.32 * Math.sin(t * Math.PI * 3)])
    }
    const stemCurve = surfaceWire(side, stemPath, 0.12, (t) => 1 - 0.5 * t)
    bead(stemCurve.getPointAt(1), 0.12)

    const stemZ = (d: number) => 0.32 * Math.sin(((d - start) / (end - start)) * Math.PI * 3)
    const leaves: [number, number, number, number][] = [
      [58, 1, 1.25, 0.44],
      [64, -1, 1.25, 0.44],
      [72, 1, 1.15, 0.42],
      [85, -1, 1.1, 0.4],
      [96, 1, 1.0, 0.36],
      [109, -1, 0.9, 0.33],
      [121, 1, 0.78, 0.28],
    ]
    for (const [d, dir, length, width] of leaves) {
      surfaceLeaf(side, d, stemZ(d) + dir * 0.06, dir * 0.8, length, width)
    }

    curl(side, 79, stemZ(79) - 0.36, 0.36, -1)
    curl(side, 103, stemZ(103) + 0.34, 0.32, 1)
    curl(side, 128, stemZ(128) - 0.3, 0.26, -1)

    for (const [d, dz] of [
      [68, -0.42],
      [91, 0.44],
      [116, -0.38],
    ] as const) {
      bead(surfacePoint(side, d, stemZ(d) + dz, 0.06), 0.11)
    }
  }

  ring.position.y = -(GIRDLE_Y + CENTER_R * 0.32 - BAND_OUTER) / 2
  return ring
}

/* ---------- Sparkles ---------- */

function sparkleTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const c = size / 2
  const glow = ctx.createRadialGradient(c, c, 0, c, c, c)
  glow.addColorStop(0, 'rgba(255,255,255,1)')
  glow.addColorStop(0.12, 'rgba(255,255,255,0.85)')
  glow.addColorStop(0.35, 'rgba(255,255,255,0.12)')
  glow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.beginPath()
  ctx.moveTo(c, 0)
  ctx.lineTo(c + 4, c - 4)
  ctx.lineTo(size, c)
  ctx.lineTo(c + 4, c + 4)
  ctx.lineTo(c, size)
  ctx.lineTo(c - 4, c + 4)
  ctx.lineTo(0, c)
  ctx.lineTo(c - 4, c - 4)
  ctx.closePath()
  ctx.fill()
  return new THREE.CanvasTexture(canvas)
}

function buildSparkles(parent: THREE.Object3D) {
  const material = new THREE.SpriteMaterial({
    map: sparkleTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const spots = [
    [0.6, 0.3, 0.5],
    [-0.7, 0.25, 0.3],
    [0.2, 0.32, -0.6],
    [-0.3, 0.12, 0.85],
  ]
  return spots.map(([x, y, z], index) => {
    const sprite = new THREE.Sprite(material)
    sprite.position.set(x * CENTER_R, GIRDLE_Y + y * CENTER_R, z * CENTER_R)
    sprite.userData.phase = index * 1.37
    parent.add(sprite)
    return sprite
  })
}

/* ---------- Viewer ---------- */

export function RingViewer() {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#f3f0ea')
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTexture
    const gemEnv = gemEnvironment(renderer)

    const key = new THREE.DirectionalLight('#ffffff', 2.2)
    key.position.set(10, 20, 14)
    scene.add(key)
    const rim = new THREE.DirectionalLight('#ffe8d2', 1.2)
    rim.position.set(-14, 8, -10)
    scene.add(rim)

    const ring = buildRing(gemEnv.texture)
    scene.add(ring)
    const sparkles = buildSparkles(ring)
    const clock = new THREE.Clock()

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 300)
    camera.position.set(23, 20, 36)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 1.5, 0)
    controls.enableDamping = true
    controls.enablePan = false
    controls.minDistance = 14
    controls.maxDistance = 80
    controls.autoRotate = true
    controls.autoRotateSpeed = 1.6
    const stopAuto = () => {
      controls.autoRotate = false
    }
    controls.addEventListener('start', stopAuto)

    const resize = () => {
      const { clientWidth, clientHeight } = host
      if (!clientWidth || !clientHeight) return
      renderer.setSize(clientWidth, clientHeight, false)
      renderer.domElement.style.width = '100%'
      renderer.domElement.style.height = '100%'
      camera.aspect = clientWidth / clientHeight
      camera.updateProjectionMatrix()
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(host)

    let frame = 0
    const tick = () => {
      const t = clock.getElapsedTime()
      for (const sprite of sparkles) {
        const pulse = Math.max(0, Math.sin(t * 2.2 + sprite.userData.phase * 2.1)) ** 6
        sprite.scale.setScalar(0.2 + pulse * 2.2)
        sprite.material.opacity = pulse * 0.9
      }
      controls.update()
      renderer.render(scene, camera)
      frame = requestAnimationFrame(tick)
    }
    tick()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      controls.removeEventListener('start', stopAuto)
      controls.dispose()
      scene.traverse((obj) => {
        if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose()
          obj.material.dispose()
        } else if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
          mats.forEach((m) => m.dispose())
        }
      })
      gemEnv.dispose()
      envTexture.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={hostRef} className="ring-canvas" />
}
