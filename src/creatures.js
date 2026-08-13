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

function makeJelly(color) {
  const group = new THREE.Group()
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(rnd(0.5, 1), 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    }),
  )
  group.add(bell)
  const tentCount = 5 + ((Math.random() * 5) | 0)
  for (let i = 0; i < tentCount; i++) {
    const tent = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.01, rnd(1.2, 2.4), 5),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.15,
        roughness: 0.5,
      }),
    )
    const a = (i / tentCount) * Math.PI * 2
    tent.position.set(Math.cos(a) * 0.3, -0.9, Math.sin(a) * 0.3)
    tent.userData.phase = rnd(0, Math.PI * 2)
    group.add(tent)
  }
  group.userData.kind = 'jelly'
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

const makers = [makeBlob, makeWorm, makeJelly, makeSpiral, makeStar]

export function createCreatures(scene) {
  const list = []
  const COUNT = 28

  for (let i = 0; i < COUNT; i++) {
    const color = pick(PALETTE)
    const mesh = pick(makers)(color)
    mesh.position.set(rnd(-18, 18), rnd(-1, 10), rnd(-18, 18))
    const baseScale = rnd(0.7, 1.4)
    mesh.scale.setScalar(baseScale)
    mesh.userData = {
      ...mesh.userData,
      vel: new THREE.Vector3(rnd(-0.4, 0.4), rnd(-0.15, 0.15), rnd(-0.4, 0.4)),
      spin: new THREE.Vector3(rnd(-0.4, 0.4), rnd(-0.6, 0.6), rnd(-0.3, 0.3)),
      phase: rnd(0, Math.PI * 2),
      wander: rnd(0.3, 1),
      interest: rnd(0.4, 1),
      baseScale,
      color,
    }
    scene.add(mesh)
    list.push(mesh)
  }

  const tmp = new THREE.Vector3()

  return {
    list,
    update(t, dt) {
      for (const c of list) {
        const d = c.userData
        d.vel.x += Math.sin(t * d.wander + d.phase) * 0.15 * dt
        d.vel.y += Math.cos(t * d.wander * 0.8 + d.phase) * 0.08 * dt
        d.vel.z += Math.sin(t * d.wander * 1.1 + d.phase * 2) * 0.15 * dt
        d.vel.multiplyScalar(0.992)

        // Soft bounds
        for (const axis of ['x', 'y', 'z']) {
          const lim = axis === 'y' ? [ -1.5, 11 ] : [ -20, 20 ]
          if (c.position[axis] < lim[0]) d.vel[axis] += 0.4 * dt
          if (c.position[axis] > lim[1]) d.vel[axis] -= 0.4 * dt
        }

        c.position.addScaledVector(d.vel, dt * 2.2)

        if (d.vel.lengthSq() > 0.001) {
          tmp.copy(d.vel).normalize()
          const look = c.position.clone().add(tmp)
          c.lookAt(look)
        }

        c.rotation.x += d.spin.x * dt * 0.3
        c.rotation.y += d.spin.y * dt * 0.4

        c.scale.setScalar(d.baseScale * (1 + Math.sin(t * 2 + d.phase) * 0.06))

        if (d.kind === 'jelly') {
          c.children.forEach((ch, i) => {
            if (i === 0) return
            ch.rotation.x = Math.sin(t * 3 + (ch.userData.phase || 0)) * 0.35
          })
        }

        if (d.kind === 'worm') {
          c.children.forEach((ch, i) => {
            ch.position.y = Math.sin(t * 4 + i * 0.6 + d.phase) * 0.08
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
