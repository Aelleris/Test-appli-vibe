import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildDie } from '../lib/dice3d';
import type { DieVariant, FaceData } from '../lib/dice3d';
import type { DieType, RollResult } from '../types';

interface Props {
  dice: DieType[];
  color: string;
  rollSignal: number;
  results: RollResult[] | null;
}

type RollRole = { kind: 'single' } | { kind: 'tens' } | { kind: 'units' };

interface DieSpec {
  type: DieType;
  variant: DieVariant;
  dieIndex: number;
  role: RollRole;
  offsetX: number;
}

const UP = new THREE.Vector3(0, 1, 0);
const TUMBLE_DURATION = 1;
const SETTLE_DURATION = 0.45;

const textureCache = new Map<string, THREE.Texture>();

function contrastColor(hex: string): string {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.5 ? '#1b1410' : '#f0e6d2';
}

function labelTexture(label: string, color: string): THREE.Texture {
  const key = `${label}|${color}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let fontSize = 92;
  ctx.font = `bold ${fontSize}px Georgia, serif`;
  while (ctx.measureText(label).width > 104 && fontSize > 28) {
    fontSize -= 4;
    ctx.font = `bold ${fontSize}px Georgia, serif`;
  }
  ctx.fillText(label, 64, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  textureCache.set(key, texture);
  return texture;
}

function labelQuaternion(normal: THREE.Vector3): THREE.Quaternion {
  const zAxis = normal.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0);
  if (Math.abs(zAxis.dot(up)) > 0.95) up.set(0, 0, 1);
  const yAxis = up.clone().addScaledVector(zAxis, -up.dot(zAxis)).normalize();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();
  const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  return new THREE.Quaternion().setFromRotationMatrix(basis);
}

export default function DiceTray3D({ dice, color, rollSignal, results }: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const meshesRef = useRef<THREE.Mesh[]>([]);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const clockRef = useRef<THREE.Clock | null>(null);
  const colorRef = useRef(color);
  colorRef.current = color;
  const resultsRef = useRef(results);
  resultsRef.current = results;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 5.5, 6.5);
    camera.lookAt(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const directional = new THREE.DirectionalLight(0xffffff, 1.2);
    directional.position.set(3, 5, 4);
    scene.add(directional);

    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    const clock = new THREE.Clock();
    clockRef.current = clock;
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const now = clock.elapsedTime;
      for (const mesh of meshesRef.current) {
        const data = mesh.userData;
        if (data.phase === 'tumble') {
          const spin = data.spin as number;
          if (spin > 0.05) {
            const axis = data.axis as THREE.Vector3;
            mesh.rotation.x += axis.x * spin * delta;
            mesh.rotation.y += axis.y * spin * delta;
            mesh.rotation.z += axis.z * spin * delta;
            data.spin = spin * Math.pow(0.02, delta);
          }
          if (now >= (data.tumbleEnd as number)) {
            if (data.targetQuat) {
              data.phase = 'settle';
              data.settleStart = now;
              data.startQuat = mesh.quaternion.clone();
            } else {
              data.phase = 'idle';
            }
          }
        } else if (data.phase === 'settle') {
          const k = Math.min(1, (now - (data.settleStart as number)) / SETTLE_DURATION);
          const ease = 1 - Math.pow(1 - k, 3);
          mesh.quaternion.slerpQuaternions(
            data.startQuat as THREE.Quaternion,
            data.targetQuat as THREE.Quaternion,
            ease,
          );
          if (k >= 1) data.phase = 'idle';
        }
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
      sceneRef.current = null;
      clockRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    for (const mesh of meshesRef.current) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      for (const child of mesh.children) {
        const labelMesh = child as THREE.Mesh;
        labelMesh.geometry.dispose();
        (labelMesh.material as THREE.Material).dispose();
      }
    }
    meshesRef.current = [];

    const specs: DieSpec[] = [];
    dice.forEach((type, dieIndex) => {
      if (type === 100) {
        specs.push({ type, variant: 'tens', dieIndex, role: { kind: 'tens' }, offsetX: -0.7 });
        specs.push({ type, variant: 'units', dieIndex, role: { kind: 'units' }, offsetX: 0.7 });
      } else {
        specs.push({ type, variant: 'normal', dieIndex, role: { kind: 'single' }, offsetX: 0 });
      }
    });

    const perRow = 4;
    const rowCount = Math.ceil(specs.length / perRow);
    const textColor = contrastColor(colorRef.current);

    specs.forEach((spec, index) => {
      const row = Math.floor(index / perRow);
      const inRow = index % perRow;
      const inRowCount = Math.min(perRow, specs.length - row * perRow);
      const x = spec.offsetX + (inRow - (inRowCount - 1) / 2) * 2.1;
      const y = (rowCount - 1) * 1.1 - row * 2.2;

      const { geometry, faces } = buildDie(spec.type, spec.variant);
      const material = new THREE.MeshStandardMaterial({
        color: colorRef.current,
        flatShading: true,
        roughness: 0.6,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, 0);
      mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI,
      );

      const valueToFace = new Map<number, number>();
      faces.forEach((face: FaceData, faceIndex: number) => {
        valueToFace.set(face.value, faceIndex);
        const labelMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(face.radius, face.radius),
          new THREE.MeshBasicMaterial({
            map: labelTexture(face.label, textColor),
            transparent: true,
            depthWrite: false,
          }),
        );
        labelMesh.position.copy(face.centroid).addScaledVector(face.normal, 0.015);
        labelMesh.quaternion.copy(labelQuaternion(face.normal));
        mesh.add(labelMesh);
      });

      mesh.userData.faces = faces;
      mesh.userData.valueToFace = valueToFace;
      mesh.userData.role = spec.role;
      mesh.userData.dieIndex = spec.dieIndex;
      mesh.userData.phase = 'idle';
      mesh.userData.spin = 0;

      scene.add(mesh);
      meshesRef.current.push(mesh);
    });
  }, [dice, color]);

  const firstSignal = useRef(true);
  useEffect(() => {
    if (firstSignal.current) {
      firstSignal.current = false;
      return;
    }
    const rolled = resultsRef.current;
    const now = clockRef.current?.elapsedTime ?? 0;
    for (const mesh of meshesRef.current) {
      const data = mesh.userData;
      const result = rolled?.[data.dieIndex as number];
      let targetQuat: THREE.Quaternion | null = null;
      if (result) {
        const role = data.role as RollRole;
        const key =
          role.kind === 'single'
            ? result.value
            : role.kind === 'tens'
              ? (result.tens ?? 0) * 10
              : (result.units ?? 1);
        const faceIndex = (data.valueToFace as Map<number, number>).get(key);
        if (faceIndex !== undefined) {
          const normal = (data.faces as FaceData[])[faceIndex].normal;
          const align = new THREE.Quaternion().setFromUnitVectors(normal, UP);
          const yaw = new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * Math.PI * 2);
          targetQuat = yaw.multiply(align);
        }
      }
      data.phase = 'tumble';
      data.spin = 22 + Math.random() * 18;
      data.axis = new THREE.Vector3(
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
      ).normalize();
      data.tumbleEnd = now + TUMBLE_DURATION;
      data.targetQuat = targetQuat;
    }
  }, [rollSignal]);

  return <div ref={mountRef} style={{ width: '100%', height: '100%' }} />;
}
