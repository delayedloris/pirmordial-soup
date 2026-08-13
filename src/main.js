import * as THREE from 'three'
import { createSoup } from './soup.js'
import { createCreatures } from './creatures.js'
import { DocumentaryCamera } from './camera.js'

const canvas = document.getElementById('c')
const captionEl = document.getElementById('caption')

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
})
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05

const scene = new THREE.Scene()
scene.fog = new THREE.FogExp2(0x0a1c16, 0.018)
scene.background = new THREE.Color(0x06120e)

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  200,
)

const hemi = new THREE.HemisphereLight(0x7ec8a3, 0x1a0f08, 0.55)
scene.add(hemi)

const key = new THREE.DirectionalLight(0xffe0b0, 0.85)
key.position.set(12, 22, 8)
scene.add(key)

const fill = new THREE.PointLight(0x3ad1a0, 1.4, 60, 2)
fill.position.set(-8, 4, -6)
scene.add(fill)

const rim = new THREE.PointLight(0xff6b4a, 0.7, 40, 2)
rim.position.set(6, 2, 10)
scene.add(rim)

const soup = createSoup(scene)
const creatures = createCreatures(scene)
const docCam = new DocumentaryCamera(camera, creatures, captionEl)

function onResize() {
  const w = window.innerWidth
  const h = window.innerHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}
window.addEventListener('resize', onResize)

const clock = new THREE.Clock()

function frame() {
  const t = clock.getElapsedTime()
  const dt = Math.min(clock.getDelta(), 0.05)

  soup.update(t)
  creatures.update(t, dt)
  docCam.update(t, dt)

  fill.intensity = 1.2 + Math.sin(t * 0.4) * 0.25
  rim.intensity = 0.55 + Math.sin(t * 0.7 + 1.2) * 0.2

  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}

frame()
