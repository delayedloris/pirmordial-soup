import * as THREE from 'three'

export function createSoup(scene) {
  const group = new THREE.Group()
  scene.add(group)

  // Floor sediment
  const floorGeo = new THREE.PlaneGeometry(80, 80, 64, 64)
  const pos = floorGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    pos.setZ(i, Math.sin(x * 0.35) * Math.cos(y * 0.28) * 0.6 + Math.sin(x * 0.9 + y) * 0.15)
  }
  floorGeo.computeVertexNormals()

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1a2e24,
    roughness: 0.92,
    metalness: 0.05,
    flatShading: true,
  })
  const floor = new THREE.Mesh(floorGeo, floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -4
  group.add(floor)

  // Nutrient haze particles
  const COUNT = 1400
  const positions = new Float32Array(COUNT * 3)
  const colors = new Float32Array(COUNT * 3)
  const speeds = new Float32Array(COUNT)
  const phases = new Float32Array(COUNT)

  const palette = [
    new THREE.Color(0x5eead4),
    new THREE.Color(0xfbbf24),
    new THREE.Color(0xf472b6),
    new THREE.Color(0xa78bfa),
    new THREE.Color(0x34d399),
    new THREE.Color(0xfb923c),
  ]

  for (let i = 0; i < COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 50
    positions[i * 3 + 1] = Math.random() * 18 - 2
    positions[i * 3 + 2] = (Math.random() - 0.5) * 50
    const c = palette[i % palette.length].clone().multiplyScalar(0.5 + Math.random() * 0.5)
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
    speeds[i] = 0.15 + Math.random() * 0.4
    phases[i] = Math.random() * Math.PI * 2
  }

  const pGeo = new THREE.BufferGeometry()
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const pMat = new THREE.PointsMaterial({
    size: 0.12,
    vertexColors: true,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  })
  const points = new THREE.Points(pGeo, pMat)
  group.add(points)

  // Soft light shafts via translucent planes
  for (let i = 0; i < 5; i++) {
    const shaft = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5 + Math.random() * 2, 16),
      new THREE.MeshBasicMaterial({
        color: 0x9fd9b8,
        transparent: true,
        opacity: 0.03 + Math.random() * 0.03,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    shaft.position.set((Math.random() - 0.5) * 30, 4, (Math.random() - 0.5) * 30)
    shaft.rotation.y = Math.random() * Math.PI
    shaft.rotation.z = (Math.random() - 0.5) * 0.2
    group.add(shaft)
  }

  return {
    update(t) {
      const arr = pGeo.attributes.position.array
      for (let i = 0; i < COUNT; i++) {
        const ix = i * 3
        arr[ix + 1] += Math.sin(t * speeds[i] + phases[i]) * 0.003
        arr[ix] += Math.cos(t * speeds[i] * 0.7 + phases[i]) * 0.002
        if (arr[ix + 1] > 16) arr[ix + 1] = -2
        if (arr[ix + 1] < -3) arr[ix + 1] = 15
      }
      pGeo.attributes.position.needsUpdate = true
      points.rotation.y = t * 0.01
    },
  }
}
