// Camera, light and output: the same for every icon, so the set looks like one family.
import * as THREE from 'three'
import { MODELS } from './models.js'

const SIZE = 300, SCALE = 4, FILL = 0.8 // the model's longest side covers this much of the picture

/** A small photo studio: big soft panels give the long highlights on the plastic. */
function studio() {
  const s = new THREE.Scene()
  s.background = new THREE.Color(0.95, 0.92, 0.91)
  const panel = (w, h, power, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m)
  }
  panel(5, 3, 7, -3, 7, 5)
  panel(2, 6, 3.5, 8, 3, 1)
  panel(3, 3, 2, -8, 1, 2)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.74, 0.66, 0.66) }))
  floor.rotation.x = -Math.PI / 2; floor.position.y = -6; s.add(floor)
  return s
}

export async function run(only) {
  const names = only ? only.split(',') : Object.keys(MODELS)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(SIZE * SCALE, SIZE * SCALE, false)
  renderer.toneMapping = THREE.NoToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.VSMShadowMap
  const env = new THREE.PMREMGenerator(renderer).fromScene(studio(), 0.02).texture

  for (const name of names) {
    if (!MODELS[name]) throw new Error(`no model called ${name}`)
    const scene = new THREE.Scene()
    scene.environment = env; scene.environmentIntensity = 0.8
    const key = new THREE.DirectionalLight(0xfffaf2, 1.15)
    key.position.set(-3, 7, 6); key.castShadow = true
    key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.blurSamples = 25; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 })
    scene.add(key)

    const model = MODELS[name]()
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
    const holder = new THREE.Group(); holder.add(model); scene.add(holder)

    // fit by the projected outline, not the bounding box, so every icon fills its square equally
    const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100)
    cam.position.set(0, 1.5, 11); cam.lookAt(0, 0, 0)
    const v = new THREE.Vector3()
    for (let pass = 0; pass < 5; pass++) {
      scene.updateMatrixWorld(true); cam.updateMatrixWorld(true)
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9
      model.traverse((o) => {
        if (!o.isMesh) return
        const p = o.geometry.attributes.position
        for (let i = 0; i < p.count; i += 2) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(cam)
          x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y)
        }
      })
      const k = (2 * FILL) / Math.max(x1 - x0, y1 - y0), unit = 11 * Math.tan(THREE.MathUtils.degToRad(12))
      holder.position.x = (holder.position.x - ((x0 + x1) / 2) * unit) * k
      holder.position.y = (holder.position.y - ((y0 + y1) / 2) * unit) * k
      holder.scale.multiplyScalar(k)
    }
    renderer.render(scene, cam)

    let src = renderer.domElement
    for (let s = SIZE * SCALE / 2; s >= SIZE; s /= 2) { // halving keeps the edges smooth
      const c = Object.assign(document.createElement('canvas'), { width: s, height: s })
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, s, s); src = c
    }
    const blob = await new Promise((r) => src.toBlob(r, 'image/webp', 0.9))
    await fetch(`/save?name=${name}`, { method: 'POST', body: blob })
    scene.traverse((o) => o.geometry?.dispose())
  }
  await fetch('/done', { method: 'POST', body: `${names.length} icons` })
}
