import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import type { DieType } from '../types';

export type DieVariant = 'normal' | 'tens' | 'units';

export interface FaceData {
  normal: THREE.Vector3;
  centroid: THREE.Vector3;
  radius: number;
  label: string;
  value: number;
}

export interface DieModel {
  geometry: THREE.BufferGeometry;
  faces: FaceData[];
}

function d10Geometry(): ConvexGeometry {
  const apex = 1;
  const ringY = apex / 9.4721;
  const ringRadius = 1;
  const points: THREE.Vector3[] = [
    new THREE.Vector3(0, apex, 0),
    new THREE.Vector3(0, -apex, 0),
  ];
  for (let i = 0; i < 5; i++) {
    const angle = (i * 72 * Math.PI) / 180;
    points.push(
      new THREE.Vector3(ringRadius * Math.cos(angle), ringY, ringRadius * Math.sin(angle)),
    );
  }
  for (let i = 0; i < 5; i++) {
    const angle = ((i * 72 + 36) * Math.PI) / 180;
    points.push(
      new THREE.Vector3(ringRadius * Math.cos(angle), -ringY, ringRadius * Math.sin(angle)),
    );
  }
  return new ConvexGeometry(points);
}

function baseGeometry(type: DieType): THREE.BufferGeometry {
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

interface RawFace {
  normal: THREE.Vector3;
  centroid: THREE.Vector3;
  radius: number;
  key: string;
}

function extractFaces(geometry: THREE.BufferGeometry): RawFace[] {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry;
  const position = geo.getAttribute('position');
  const groups: { normal: THREE.Vector3; vertices: THREE.Vector3[] }[] = [];

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();

  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1);
    c.fromBufferAttribute(position, i + 2);
    const normal = new THREE.Vector3()
      .subVectors(b, a)
      .cross(new THREE.Vector3().subVectors(c, a))
      .normalize();
    const group = groups.find((g) => g.normal.dot(normal) > 0.999);
    if (group) {
      group.vertices.push(a.clone(), b.clone(), c.clone());
    } else {
      groups.push({ normal, vertices: [a.clone(), b.clone(), c.clone()] });
    }
  }

  const faces: RawFace[] = groups.map((group) => {
    const centroid = new THREE.Vector3();
    for (const vertex of group.vertices) centroid.add(vertex);
    centroid.divideScalar(group.vertices.length);
    let radius = 0;
    for (const vertex of group.vertices) {
      radius = Math.max(radius, vertex.distanceTo(centroid));
    }
    const key = `${group.normal.x.toFixed(3)}|${group.normal.y.toFixed(3)}|${group.normal.z.toFixed(3)}`;
    return { normal: group.normal.clone(), centroid, radius, key };
  });
  faces.sort((f1, f2) => f1.key.localeCompare(f2.key));
  return faces;
}

export function buildDie(type: DieType, variant: DieVariant = 'normal'): DieModel {
  const geometry = baseGeometry(type);
  const rawFaces = extractFaces(geometry);
  const faces: FaceData[] = rawFaces.map((face) => ({
    normal: face.normal,
    centroid: face.centroid,
    radius: face.radius,
    label: '',
    value: 0,
  }));

  if (type === 6 && variant === 'normal') {
    for (const face of faces) {
      const n = face.normal;
      let value: number;
      if (n.y > 0.5) value = 1;
      else if (n.y < -0.5) value = 6;
      else if (n.z > 0.5) value = 2;
      else if (n.z < -0.5) value = 5;
      else if (n.x > 0.5) value = 3;
      else value = 4;
      face.value = value;
      face.label = String(value);
    }
  } else if (variant === 'tens') {
    faces.forEach((face, index) => {
      face.value = index * 10;
      face.label = index === 0 ? '00' : String(index * 10);
    });
  } else if (variant === 'units' || type === 10) {
    faces.forEach((face, index) => {
      face.value = index === 0 ? 10 : index;
      face.label = String(index);
    });
  } else {
    faces.forEach((face, index) => {
      face.value = index + 1;
      face.label = String(index + 1);
    });
  }

  return { geometry, faces };
}

export function labelQuaternion(normal: THREE.Vector3): THREE.Quaternion {
  const zAxis = normal.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0);
  if (Math.abs(zAxis.dot(up)) > 0.95) up.set(0, 0, 1);
  const yAxis = up.clone().addScaledVector(zAxis, -up.dot(zAxis)).normalize();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();
  const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  return new THREE.Quaternion().setFromRotationMatrix(basis);
}

export function landingQuaternion(
  normal: THREE.Vector3,
  viewDirection: THREE.Vector3,
  screenUp: THREE.Vector3,
): THREE.Quaternion {
  const zTarget = viewDirection.clone().normalize();
  const yTarget = screenUp
    .clone()
    .addScaledVector(zTarget, -screenUp.dot(zTarget))
    .normalize();
  const xTarget = new THREE.Vector3().crossVectors(yTarget, zTarget).normalize();
  const targetBasis = new THREE.Matrix4().makeBasis(xTarget, yTarget, zTarget);
  const labelBasis = new THREE.Matrix4().makeRotationFromQuaternion(labelQuaternion(normal));
  const rotation = targetBasis.multiply(labelBasis.transpose());
  return new THREE.Quaternion().setFromRotationMatrix(rotation);
}

export function rollingQuaternion(
  start: THREE.Quaternion,
  target: THREE.Quaternion,
  axis: THREE.Vector3,
  spinTurns: number,
  t: number,
): THREE.Quaternion {
  const clamped = Math.min(1, Math.max(0, t));
  const eased = clamped * clamped * (3 - 2 * clamped);
  const rotation = new THREE.Quaternion().slerpQuaternions(start, target, eased);
  const spin = new THREE.Quaternion().setFromAxisAngle(
    axis,
    Math.PI * 2 * spinTurns * clamped,
  );
  rotation.multiply(spin);
  if (clamped >= 1) return target.clone();
  return rotation;
}
