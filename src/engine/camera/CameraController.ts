import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CameraViewPreset, Vec3 } from '@/types/scene';

interface CameraTween {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

export class CameraController {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly controls: OrbitControls;
  private tween: CameraTween | null = null;
  private autoTour = false;
  private defaultPos = new THREE.Vector3(24, 18, 28);
  private defaultTarget = new THREE.Vector3(0, 2.5, 0);

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement) {
    this.camera = camera;
    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxDistance = 110;
    this.controls.minDistance = 4;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.addEventListener('start', () => {
      // Cancel tween/tour smoothly when user grabs camera manually
      this.tween = null;
      this.autoTour = false;
    });
  }

  setDefault(pos: Vec3, target: Vec3, immediate = false): void {
    this.defaultPos.set(pos.x, pos.y, pos.z);
    this.defaultTarget.set(target.x, target.y, target.z);
    if (immediate) {
      this.camera.position.copy(this.defaultPos);
      this.controls.target.copy(this.defaultTarget);
      this.controls.update();
    } else {
      this.flyTo(pos, target, 0.75);
    }
  }

  flyTo(pos: Vec3, target: Vec3, duration = 0.75): void {
    this.autoTour = false;
    this.tween = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(pos.x, pos.y, pos.z),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(target.x, target.y, target.z),
      elapsed: 0,
      duration: Math.max(0.1, duration),
    };
  }

  focusPoint(point: Vec3, distance = 11): void {
    const dir = new THREE.Vector3()
      .subVectors(this.camera.position, this.controls.target)
      .normalize();
    if (dir.lengthSq() < 0.01) dir.set(0.6, 0.55, 0.65).normalize();
    const targetPos = {
      x: point.x + dir.x * distance,
      y: Math.max(point.y + 3.5, point.y + dir.y * distance),
      z: point.z + dir.z * distance,
    };
    this.flyTo(targetPos, point, 0.7);
  }

  setViewPreset(preset: CameraViewPreset): void {
    const t = { x: this.defaultTarget.x, y: this.defaultTarget.y, z: this.defaultTarget.z };
    switch (preset) {
      case 'top':
        this.flyTo({ x: t.x, y: 42, z: t.z + 0.5 }, t);
        break;
      case 'front':
        this.flyTo({ x: t.x, y: t.y + 5, z: 36 }, t);
        break;
      case 'side':
        this.flyTo({ x: 38, y: t.y + 5, z: t.z }, t);
        break;
      case 'isometric':
      default:
        this.flyTo(
          { x: this.defaultPos.x, y: this.defaultPos.y, z: this.defaultPos.z },
          t
        );
        break;
    }
  }

  reset(): void {
    this.autoTour = false;
    this.flyTo(
      { x: this.defaultPos.x, y: this.defaultPos.y, z: this.defaultPos.z },
      { x: this.defaultTarget.x, y: this.defaultTarget.y, z: this.defaultTarget.z }
    );
  }

  setAutoTour(enabled: boolean): void {
    this.autoTour = enabled;
    if (enabled) this.tween = null;
  }

  isAutoTourActive(): boolean {
    return this.autoTour;
  }

  getState(): { position: Vec3; target: Vec3 } {
    return {
      position: {
        x: Number(this.camera.position.x.toFixed(2)),
        y: Number(this.camera.position.y.toFixed(2)),
        z: Number(this.camera.position.z.toFixed(2)),
      },
      target: {
        x: Number(this.controls.target.x.toFixed(2)),
        y: Number(this.controls.target.y.toFixed(2)),
        z: Number(this.controls.target.z.toFixed(2)),
      },
    };
  }

  update(deltaSec: number): void {
    if (this.tween) {
      this.tween.elapsed += deltaSec;
      const t = Math.min(1, this.tween.elapsed / this.tween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.tween.startPos, this.tween.endPos, ease);
      this.controls.target.lerpVectors(this.tween.startTarget, this.tween.endTarget, ease);
      if (t >= 1) this.tween = null;
    } else if (this.autoTour) {
      const offset = this.camera.position.clone().sub(this.controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), deltaSec * 0.25);
      this.camera.position.copy(this.controls.target).add(offset);
    }
    this.controls.update();
  }

  dispose(): void {
    this.controls.dispose();
  }
}
