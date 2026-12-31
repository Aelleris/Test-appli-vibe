import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import type { DieType } from '../types';

interface Props {
  dice: DieType[];
  color: string;
  rollSignal: number;
}

function d10Geometry(): ConvexGeometry {
  const points: THREE.Vector3[] = [
    new THREE.Vector3(0, 1.35, 0),
    new THREE.Vector3(0, -1.35, 0),
  ];
  for (let i = 0; i < 5; i++) {
    const angle = (i * 72 * Math.PI) / 180;
    points.push(new THREE.Vector3(Math.cos(angle), 0.38, Math.sin(angle)));
  }
  for (let i = 0; i < 5; i++) {
    const angle = ((i * 72 + 36) * Math.PI) / 180;
    points.push(new THREE.Vector3(Math.cos(angle), -0.38, Math.sin(angle)));
  }
  return new ConvexGeometry(points);
}

function geometryFor(type: DieType): THREE.BufferGeometry {
  switch (type) {
    case 4:
      return new THREE.TetrahedronGeometry(1.1, 0);
    case 6:
      return new THREE.BoxGeometry(1.3, 1.3, 1.3);
    case 8:
      return new THREE.OctahedronGeometry(1.15, 0);
    case 10:
    case 100:
      return d10Geometry();
    case 12:
      return new THREE.DodecahedronGeometry(1.1, 0);
    case 20:
      return new THREE.IcosahedronGeometry(1.15, 0);
  }
}

export default function DiceTray3D({ dice, color, rollSignal }: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const meshesRef = useRef<THREE.Mesh[]>([]);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const colorRef = useRef(color);
  colorRef.current = color;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0.5, 8);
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
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      for (const mesh of meshesRef.current) {
        const spin = mesh.userData.spin as number;
        if (spin > 0.05) {
          const axis = mesh.userData.axis as THREE.Vector3;
          mesh.rotation.x += axis.x * spin * delta;
          mesh.rotation.y += axis.y * spin * delta;
          mesh.rotation.z += axis.z * spin * delta;
          mesh.userData.spin = spin * Math.pow(0.02, delta);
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
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    for (const mesh of meshesRef.current) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    meshesRef.current = [];

    const specs: { geometry: THREE.BufferGeometry; offsetX: number }[] = [];
    for (const type of dice) {
      if (type === 100) {
        specs.push({ geometry: d10Geometry(), offsetX: -0.7 });
        specs.push({ geometry: d10Geometry(), offsetX: 0.7 });
      } else {
        specs.push({ geometry: geometryFor(type), offsetX: 0 });
      }
    }

    const perRow = 4;
    const rowCount = Math.ceil(specs.length / perRow);
    specs.forEach((spec, index) => {
      const row = Math.floor(index / perRow);
      const inRow = index % perRow;
      const inRowCount = Math.min(perRow, specs.length - row * perRow);
      const x = spec.offsetX + (inRow - (inRowCount - 1) / 2) * 2.1;
      const y = (rowCount - 1) * 1.1 - row * 2.2;

      const material = new THREE.MeshStandardMaterial({
        color: colorRef.current,
        flatShading: true,
        roughness: 0.6,
      });
      const mesh = new THREE.Mesh(spec.geometry, material);
      mesh.position.set(x, y, 0);
      mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI,
      );
      mesh.userData.spin = 0;
      mesh.userData.axis = new THREE.Vector3(1, 1, 1);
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
    for (const mesh of meshesRef.current) {
      mesh.userData.spin = 8 + Math.random() * 6;
      mesh.userData.axis = new THREE.Vector3(
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
      ).normalize();
    }
  }, [rollSignal]);

  return <div ref={mountRef} style={{ width: '100%', height: '100%' }} />;
}
