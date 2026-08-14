import * as THREE from 'three'

const PALETTE = [
  0xff6b6b, 0x4ecdc4, 0xffe66d, 0xa78bfa, 0xf472b6,
  0x34d399, 0xfb923c, 0x60a5fa, 0xf43f5e, 0x2dd4bf,
]

function rnd(a = 0, b = 1) {
  return a + Math.random() * (b - a)
}

function pick(arr) {
  return arr[(Math.random() * arr.length) | 0]
}

function makeBlob(color) {
  const g = new THREE.IcosahedronGeometry(rnd(0.35, 0.9), 1)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i)
    v.multiplyScalar(1 + Math.sin(v.x * 6 + v.y * 4) * 0.18)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.1,
      flatShading: true,
    }),
  )
  mesh.userData.kind = 'blob'
  return mesh
}

function makeWorm(color) {
  const group = new THREE.Group()
  const segs = 6 + ((Math.random() * 5) | 0)
  const mats = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.2,
    roughness: 0.4,
    flatShading: true,
  })
  for (let i = 0; i < segs; i++) {
    const r = 0.22 * (1 - (i / segs) * 0.45)
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mats)
    m.position.z = -i * r * 1.6
    group.add(m)
  }
  group.userData.kind = 'worm'
  return group
}

function makeSpiral(color) {
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 18 }, (_, i) => {
      const t = i / 17
      const a = t * Math.PI * 4
      return new THREE.Vector3(Math.cos(a) * t * 0.9, (t - 0.5) * 1.4, Math.sin(a) * t * 0.9)
    }),
  )
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 64, 0.08, 6, false),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.3,
      roughness: 0.3,
    }),
  )
  tube.userData.kind = 'spiral'
  return tube
}

function makeStar(color) {
  const group = new THREE.Group()
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.25, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.5,
      roughness: 0.3,
    }),
  )
  group.add(core)
  const arms = 5 + ((Math.random() * 3) | 0)
  for (let i = 0; i < arms; i++) {
    const arm = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, rnd(0.5, 1.1), 5),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.25,
        roughness: 0.4,
        flatShading: true,
      }),
    )
    const a = (i / arms) * Math.PI * 2
    arm.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45)
    arm.rotation.z = -Math.PI / 2
    arm.rotation.y = -a
    group.add(arm)
  }
  group.userData.kind = 'star'
  return group
}

const makers = [makeBlob, makeWorm, makeSpiral, makeStar]

export function createCreatures(scene) {
  const list = []
  const COUNT = 72

  for (let i = 0; i < COUNT; i++) {
    const color = pick(PALETTE)
    const mesh = pick(makers)(color)
    mesh.position.set(rnd(-18, 18), rnd(-1, 10), rnd(-18, 18))
    const baseScale = rnd(0.7, 1.4)
    mesh.scale.setScalar(baseScale)
    mesh.userData = {
      ...mesh.userData,
      vel: new THREE.Vector3(),
      targetVel: new THREE.Vector3(),
      spin: new THREE.Vector3(rnd(-0.25, 0.25), rnd(-0.4, 0.4), rnd(-0.2, 0.2)),
      phase: rnd(0, Math.PI * 2),
      // Slow overlapping frequencies → lazy floating paths
      fx: rnd(0.12, 0.35),
      fy: rnd(0.08, 0.22),
      fz: rnd(0.12, 0.35),
      fx2: rnd(0.25, 0.55),
      fz2: rnd(0.25, 0.55),
      amp: rnd(0.9, 1.8),
      interest: rnd(0.4, 1),
      baseScale,
      color,
    }
    scene.add(mesh)
    list.push(mesh)
  }

  const tmp = new THREE.Vector3()
  const look = new THREE.Vector3()

  return {
    list,
    update(t, dt) {
      for (const c of list) {
        const d = c.userData
        const a = d.amp
        // Two harmonics per axis so paths drift instead of looping
        d.targetVel.set(
          Math.sin(t * d.fx + d.phase) * a + Math.sin(t * d.fx2 + d.phase * 1.7) * a * 0.45,
          Math.sin(t * d.fy + d.phase * 1.3) * a * 0.35 + Math.cos(t * d.fy * 1.4 + d.phase) * a * 0.2,
          Math.cos(t * d.fz + d.phase * 0.6) * a + Math.sin(t * d.fz2 + d.phase * 2.1) * a * 0.45,
        )

        // Soft bounds — gently steer back
        for (const axis of ['x', 'y', 'z']) {
          const lim = axis === 'y' ? [-1.5, 11] : [-20, 20]
          if (c.position[axis] < lim[0]) d.targetVel[axis] += 1.2
          if (c.position[axis] > lim[1]) d.targetVel[axis] -= 1.2
        }

        // Ease velocity so motion feels like floating, not swimming hard
        d.vel.lerp(d.targetVel, 1 - Math.exp(-dt * 1.1))
        c.position.addScaledVector(d.vel, dt)

        if (d.vel.lengthSq() > 0.0004) {
          tmp.copy(d.vel).normalize()
          look.copy(c.position).add(tmp)
          // Blend facing so turns stay fluid
          c.lookAt(look)
        }

        c.rotation.x += d.spin.x * dt
        c.rotation.y += d.spin.y * dt

        c.scale.setScalar(d.baseScale * (1 + Math.sin(t * 1.4 + d.phase) * 0.05))

        if (d.kind === 'worm') {
          c.children.forEach((ch, i) => {
            ch.position.y = Math.sin(t * 2.5 + i * 0.6 + d.phase) * 0.08
          })
        }
      }
    },
    interestingNear(point, radius = 12) {
      let best = null
      let bestScore = -Infinity
      for (const c of list) {
        const dist = c.position.distanceTo(point)
        if (dist > radius) continue
        const score = c.userData.interest * (1 / (0.5 + dist)) + c.userData.vel.length() * 0.3
        if (score > bestScore) {
          bestScore = score
          best = c
        }
      }
      return best
    },
  }
}
