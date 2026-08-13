import * as THREE from 'three'

const CAPTIONS = [
  'In the warm shallows, life begins to stir.',
  'A solitary form drifts through nutrient haze.',
  'Colors bloom where chemistry turns restless.',
  'Two travelers pass without recognition.',
  'Soft currents shepherd the earliest swimmers.',
  'Something pulses — almost intentional.',
  'The soup thickens with quiet ambition.',
  'Spirals coil where heat meets darkness.',
  'A brief encounter in endless water.',
  'Light filters down; bodies answer.',
  'Hunger has not yet learned its name.',
  'Motion without mind, still somehow seeking.',
]

export class DocumentaryCamera {
  constructor(camera, creatures, captionEl) {
    this.camera = camera
    this.creatures = creatures
    this.captionEl = captionEl
    this.mode = 'wide'
    this.target = null
    this.shotUntil = 0
    this.cutCooldown = 0
    this.offset = new THREE.Vector3(8, 5, 10)
    this.look = new THREE.Vector3()
    this.desiredPos = new THREE.Vector3(10, 6, 14)
    this.desiredLook = new THREE.Vector3(0, 2, 0)
    this.panDir = new THREE.Vector3(1, 0, -0.3).normalize()
    this._tmp = new THREE.Vector3()
    this._tmp2 = new THREE.Vector3()
    this.captionIdx = 0
    this._setShot('wide', 8)
  }

  _fadeCaption(text) {
    if (!this.captionEl) return
    this.captionEl.classList.add('fade')
    setTimeout(() => {
      this.captionEl.textContent = text
      this.captionEl.classList.remove('fade')
    }, 700)
  }

  _nextCaption() {
    this.captionIdx = (this.captionIdx + 1) % CAPTIONS.length
    this._fadeCaption(CAPTIONS[this.captionIdx])
  }

  _setShot(mode, duration) {
    this.mode = mode
    this.shotUntil = performance.now() / 1000 + duration
    this.cutCooldown = 1.2

    if (mode === 'wide') {
      const a = Math.random() * Math.PI * 2
      const r = 14 + Math.random() * 8
      this.desiredPos.set(Math.cos(a) * r, 5 + Math.random() * 4, Math.sin(a) * r)
      this.desiredLook.set(
        (Math.random() - 0.5) * 6,
        1 + Math.random() * 3,
        (Math.random() - 0.5) * 6,
      )
      this.panDir.set(-Math.sin(a), 0.02, Math.cos(a)).normalize()
      this.target = null
    } else if (mode === 'follow' || mode === 'close') {
      const c = this.creatures.list[(Math.random() * this.creatures.list.length) | 0]
      this.target = c
      const dist = mode === 'close' ? 2.8 + Math.random() * 1.5 : 5 + Math.random() * 3
      const elev = mode === 'close' ? 0.8 + Math.random() : 2 + Math.random() * 2
      const a = Math.random() * Math.PI * 2
      this.offset.set(Math.cos(a) * dist, elev, Math.sin(a) * dist)
    } else if (mode === 'orbit') {
      this.target = this.creatures.list[(Math.random() * this.creatures.list.length) | 0]
      this.orbitAngle = Math.random() * Math.PI * 2
      this.orbitRadius = 4 + Math.random() * 3
      this.orbitHeight = 1.5 + Math.random() * 2
    }

    this._nextCaption()
  }

  _pickNextShot() {
    const r = Math.random()
    if (r < 0.28) this._setShot('wide', 7 + Math.random() * 5)
    else if (r < 0.55) this._setShot('follow', 6 + Math.random() * 5)
    else if (r < 0.78) this._setShot('close', 4 + Math.random() * 3)
    else this._setShot('orbit', 5 + Math.random() * 4)
  }

  update(t, dt) {
    const now = performance.now() / 1000
    this.cutCooldown = Math.max(0, this.cutCooldown - dt)

    if (now > this.shotUntil && this.cutCooldown <= 0) {
      this._pickNextShot()
    }

    // Occasional hard cut mid-shot if something interesting happens
    if (this.cutCooldown <= 0 && Math.random() < 0.002) {
      this._pickNextShot()
    }

    if (this.mode === 'wide') {
      this.desiredPos.addScaledVector(this.panDir, dt * 0.35)
      this.desiredLook.x += Math.sin(t * 0.15) * dt * 0.15
      this.desiredLook.z += Math.cos(t * 0.12) * dt * 0.12
    } else if ((this.mode === 'follow' || this.mode === 'close') && this.target) {
      this.desiredPos.copy(this.target.position).add(this.offset)
      // slow drift of offset
      this.offset.x += Math.sin(t * 0.2) * dt * 0.15
      this.offset.z += Math.cos(t * 0.18) * dt * 0.15
      this.desiredLook.copy(this.target.position)
      this.desiredLook.y += 0.2
    } else if (this.mode === 'orbit' && this.target) {
      this.orbitAngle += dt * 0.25
      this.desiredPos.set(
        this.target.position.x + Math.cos(this.orbitAngle) * this.orbitRadius,
        this.target.position.y + this.orbitHeight,
        this.target.position.z + Math.sin(this.orbitAngle) * this.orbitRadius,
      )
      this.desiredLook.copy(this.target.position)
    }

    // Smooth documentary ease — slower for pans, snappier after cuts
    const lerp = this.cutCooldown > 0.5 ? 1 : 1 - Math.exp(-dt * 1.4)
    if (this.cutCooldown > 0.85) {
      // hard cut
      this.camera.position.copy(this.desiredPos)
      this.look.copy(this.desiredLook)
    } else {
      this.camera.position.lerp(this.desiredPos, lerp)
      this.look.lerp(this.desiredLook, lerp)
    }
    this.camera.lookAt(this.look)

    // Subtle dutch / breathe
    this.camera.rotateZ(Math.sin(t * 0.2) * 0.01)
  }
}
