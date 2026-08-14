import * as THREE from 'three'

export class DocumentaryCamera {
  constructor(camera, creatures) {
    this.camera = camera
    this.creatures = creatures
    this.mode = 'wide'
    this.target = null
    this.shotUntil = 0
    this.offset = new THREE.Vector3(8, 5, 10)
    this.look = new THREE.Vector3()
    this.desiredPos = new THREE.Vector3(10, 6, 14)
    this.desiredLook = new THREE.Vector3(0, 2, 0)
    this.panVel = new THREE.Vector3(0.6, 0, -0.2)
    this.lookPan = new THREE.Vector3(0.08, 0, 0.05)
    this.orbitAngle = 0
    this.orbitRadius = 5
    this.orbitHeight = 2
    this.orbitSpeed = 0.35
    this._setShot('wide')
    // Snap onto the first frame so we don't ease in from origin
    this.camera.position.copy(this.desiredPos)
    this.look.copy(this.desiredLook)
    this.camera.lookAt(this.look)
  }

  _shotDuration() {
    return 5 + Math.random() * 5
  }

  _setShot(mode) {
    this.mode = mode
    this.shotUntil = performance.now() / 1000 + this._shotDuration()

    if (mode === 'wide') {
      const a = Math.random() * Math.PI * 2
      const r = 14 + Math.random() * 8
      this.desiredPos.set(Math.cos(a) * r, 5 + Math.random() * 4, Math.sin(a) * r)
      this.desiredLook.set(
        (Math.random() - 0.5) * 6,
        1 + Math.random() * 3,
        (Math.random() - 0.5) * 6,
      )
      // Steady lateral pan across the soup
      const speed = 0.55 + Math.random() * 0.35
      this.panVel.set(-Math.sin(a) * speed, (Math.random() - 0.5) * 0.08, Math.cos(a) * speed)
      this.lookPan.set(
        (Math.random() - 0.5) * 0.12,
        (Math.random() - 0.5) * 0.04,
        (Math.random() - 0.5) * 0.12,
      )
      this.target = null
    } else if (mode === 'follow' || mode === 'close') {
      const c = this.creatures.list[(Math.random() * this.creatures.list.length) | 0]
      this.target = c
      const dist = mode === 'close' ? 2.8 + Math.random() * 1.5 : 5 + Math.random() * 3
      const elev = mode === 'close' ? 0.8 + Math.random() : 2 + Math.random() * 2
      const a = Math.random() * Math.PI * 2
      this.offset.set(Math.cos(a) * dist, elev, Math.sin(a) * dist)
      // Slow orbiting pan while tracking
      const panSpeed = mode === 'close' ? 0.25 : 0.4
      this.panVel.set(-Math.sin(a) * panSpeed, 0, Math.cos(a) * panSpeed)
      this.desiredPos.copy(c.position).add(this.offset)
      this.desiredLook.copy(c.position)
      this.desiredLook.y += 0.2
    } else if (mode === 'orbit') {
      this.target = this.creatures.list[(Math.random() * this.creatures.list.length) | 0]
      this.orbitAngle = Math.random() * Math.PI * 2
      this.orbitRadius = 4 + Math.random() * 3
      this.orbitHeight = 1.5 + Math.random() * 2
      this.orbitSpeed = 0.35 + Math.random() * 0.2
      this.desiredPos.set(
        this.target.position.x + Math.cos(this.orbitAngle) * this.orbitRadius,
        this.target.position.y + this.orbitHeight,
        this.target.position.z + Math.sin(this.orbitAngle) * this.orbitRadius,
      )
      this.desiredLook.copy(this.target.position)
    }

    // Hard cut: jump straight to the new framing
    this.camera.position.copy(this.desiredPos)
    this.look.copy(this.desiredLook)
    this.camera.lookAt(this.look)
  }

  _pickNextShot() {
    const modes = ['wide', 'follow', 'close', 'orbit']
    let next = modes[(Math.random() * modes.length) | 0]
    // Avoid back-to-back identical modes so cuts read clearly
    if (next === this.mode) next = modes[(modes.indexOf(next) + 1) % modes.length]
    this._setShot(next)
  }

  update(t, dt) {
    const now = performance.now() / 1000

    if (now > this.shotUntil) {
      this._pickNextShot()
    }

    if (this.mode === 'wide') {
      this.desiredPos.addScaledVector(this.panVel, dt)
      this.desiredLook.addScaledVector(this.lookPan, dt)
    } else if ((this.mode === 'follow' || this.mode === 'close') && this.target) {
      this.offset.addScaledVector(this.panVel, dt)
      this.desiredPos.copy(this.target.position).add(this.offset)
      this.desiredLook.copy(this.target.position)
      this.desiredLook.y += 0.2
    } else if (this.mode === 'orbit' && this.target) {
      this.orbitAngle += dt * this.orbitSpeed
      this.desiredPos.set(
        this.target.position.x + Math.cos(this.orbitAngle) * this.orbitRadius,
        this.target.position.y + this.orbitHeight,
        this.target.position.z + Math.sin(this.orbitAngle) * this.orbitRadius,
      )
      this.desiredLook.copy(this.target.position)
    }

    // Steady: desired moves at constant pan speed; camera holds it 1:1
    this.camera.position.copy(this.desiredPos)
    this.look.copy(this.desiredLook)
    this.camera.lookAt(this.look)
  }
}
