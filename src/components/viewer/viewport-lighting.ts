import { AmbientLight, DirectionalLight, Group, HemisphereLight } from 'three'
import type { Camera, Scene } from 'three'

type LightingPalette = {
  ambient: string
  ambientIntensity: number
  hemisphereSky: string
  hemisphereGround: string
  hemisphereIntensity: number
  keyLight: string
  keyIntensity: number
  fillLight: string
  fillIntensity: number
  rimLight: string
  rimIntensity: number
}

export function createViewportLighting(scene: Scene) {
  const cameraRig = new Group()
  const ambientLight = new AmbientLight()
  const hemisphereLight = new HemisphereLight()
  hemisphereLight.position.set(0, 0, 1)

  const keyLight = new DirectionalLight()
  keyLight.position.set(1.8, -1.4, 1.8)
  keyLight.target.position.set(0, 0, -5)

  const fillLight = new DirectionalLight()
  fillLight.position.set(-1.6, 1.2, 0.9)
  fillLight.target.position.set(0, 0, -5)

  const rimLight = new DirectionalLight()
  rimLight.position.set(-0.7, -2.3, 2.4)
  rimLight.target.position.set(0, 0, -4)

  cameraRig.add(keyLight, keyLight.target, fillLight, fillLight.target, rimLight, rimLight.target)
  scene.add(cameraRig, ambientLight, hemisphereLight)

  return {
    syncCamera(camera: Camera) {
      cameraRig.position.copy(camera.position)
      cameraRig.quaternion.copy(camera.quaternion)
      cameraRig.updateMatrixWorld(true)
    },
    applyPalette(palette: LightingPalette) {
      ambientLight.color.set(palette.ambient)
      ambientLight.intensity = palette.ambientIntensity
      hemisphereLight.color.set(palette.hemisphereSky)
      hemisphereLight.groundColor.set(palette.hemisphereGround)
      hemisphereLight.intensity = palette.hemisphereIntensity
      keyLight.color.set(palette.keyLight)
      keyLight.intensity = palette.keyIntensity
      fillLight.color.set(palette.fillLight)
      fillLight.intensity = palette.fillIntensity
      rimLight.color.set(palette.rimLight)
      rimLight.intensity = palette.rimIntensity
    },
  }
}

export type ViewportLighting = ReturnType<typeof createViewportLighting>
