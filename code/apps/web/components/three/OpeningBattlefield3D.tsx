'use client';

import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { battlefieldScroll } from '@/lib/scroll-progress';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

/** Particle budgets: phones get roughly a third of desktop's overdraw. */
const FULL = { smoke: 42, embers: 260 };
const LITE = { smoke: 16, embers: 80 };

function groundTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#3a2418'); grad.addColorStop(1, '#1a0f0a');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = `rgba(${90 + Math.random() * 80},${50 + Math.random() * 40},${25 + Math.random() * 20},${Math.random() * 0.25})`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 1 + Math.random() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Cannon({ position, rotation }: { position: [number, number, number]; rotation: number }) {
  return <group position={position} rotation-y={rotation}>
    <mesh position={[0, 0.55, 0]} rotation-z={Math.PI / 2 - 0.18} castShadow>
      <cylinderGeometry args={[0.16, 0.24, 2.1, 18]} />
      <meshStandardMaterial color="#2b2a28" metalness={0.85} roughness={0.35} />
    </mesh>
    {[-0.42, 0.42].map(z => <mesh key={z} position={[0.15, 0.42, z]} castShadow>
      <torusGeometry args={[0.3, 0.05, 8, 24]} />
      <meshStandardMaterial color="#55362a" roughness={0.8} />
    </mesh>)}
    <mesh position={[-0.55, 0.2, 0]}><boxGeometry args={[1.4, 0.16, 0.5]} /><meshStandardMaterial color="#4a2c1e" roughness={0.9} /></mesh>
  </group>;
}

function Tree({ position, scale }: { position: [number, number, number]; scale: number }) {
  return <group position={position} scale={scale}>
    <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.12, 0.2, 1.8, 6]} /><meshStandardMaterial color="#2a1a10" /></mesh>
    <mesh position={[0, 2.3, 0]}><icosahedronGeometry args={[1.2, 1]} /><meshStandardMaterial color="#1f2a14" roughness={1} flatShading /></mesh>
  </group>;
}

function Smoke({ SMOKE }: { SMOKE: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => Array.from({ length: SMOKE }, () => ({
    x: (Math.random() - 0.5) * 30, z: -4 - Math.random() * 18, y: Math.random() * 6, s: 1 + Math.random() * 2.5, v: 0.2 + Math.random() * 0.4,
  })), []);
  const m = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, d) => {
    const dt = Math.min(d, 0.05);
    data.forEach((p, i) => {
      p.y += p.v * dt; p.x += 0.15 * dt;
      if (p.y > 9) { p.y = 0; p.x = (Math.random() - 0.5) * 30; }
      m.position.set(p.x, p.y, p.z); m.scale.setScalar(p.s * (1 + p.y * 0.15)); m.updateMatrix();
      ref.current!.setMatrixAt(i, m.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, SMOKE]}>
    <sphereGeometry args={[1, 10, 10]} />
    <meshStandardMaterial color="#6b5a50" transparent opacity={0.09} depthWrite={false} />
  </instancedMesh>;
}

function Embers({ EMBERS }: { EMBERS: number }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const a = new Float32Array(EMBERS * 3);
    for (let i = 0; i < EMBERS; i++) { a[i * 3] = (Math.random() - 0.5) * 30; a[i * 3 + 1] = Math.random() * 10; a[i * 3 + 2] = -Math.random() * 16; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    return g;
  }, []);
  useFrame((_, d) => {
    const a = geo.attributes.position.array as Float32Array;
    const dt = Math.min(d, 0.05);
    for (let i = 0; i < EMBERS; i++) {
      a[i * 3 + 1] += dt * (0.4 + (i % 7) * 0.08);
      a[i * 3] += Math.sin(a[i * 3 + 1] + i) * dt * 0.2;
      if (a[i * 3 + 1] > 10) a[i * 3 + 1] = 0;
    }
    geo.attributes.position.needsUpdate = true;
    if (ref.current) ref.current.rotation.y += dt * 0.01;
  });
  return <points ref={ref} geometry={geo}>
    <pointsMaterial color="#e01e1e" size={0.07} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
  </points>;
}

function CameraRig() {
  const { camera, pointer } = useThree();
  useFrame((state, d) => {
    const t = state.clock.elapsedTime;
    const k = 1 - Math.exp(-2 * Math.min(d, 0.05));
    camera.position.x += (pointer.x * 1.6 + Math.sin(t * 0.1) * 0.8 - camera.position.x) * k;
    camera.position.y += (2.6 + battlefieldScroll.progress * 1.8 + pointer.y * 0.6 - camera.position.y) * k;
    camera.position.z += (6 - battlefieldScroll.progress * 5 - camera.position.z) * k;
    camera.lookAt(0, 1.4, -8);
  });
  return null;
}

function Battlefield({ lite }: { lite: boolean }) {
  const q = lite ? LITE : FULL;
  const tex = useMemo(groundTexture, []);
  const cannons = useMemo(() => Array.from({ length: 7 }, (_, i) => ({ p: [-10.5 + i * 3.5, 0, -9 - (i % 2) * 2.5] as [number, number, number], r: -0.3 + Math.random() * 0.6 })), []);
  const trees = useMemo(() => Array.from({ length: 26 }, () => ({ p: [(Math.random() - 0.5) * 44, 0, -16 - Math.random() * 10] as [number, number, number], s: 0.9 + Math.random() * 0.9 })), []);
  return <>
    <fog attach="fog" args={['#2a0606', 8, 34]} />
    <color attach="background" args={['#111111']} />
    <ambientLight intensity={0.35} color="#f9d4af" />
    <directionalLight position={[-6, 8, 4]} intensity={1.6} color="#f9d4af" />
    <pointLight position={[0, 1.5, -6]} intensity={30} distance={14} color="#e01e1e" />
    <Environment resolution={64}>
      <Lightformer intensity={1.5} color="#f9d4af" position={[0, 5, 0]} scale={[10, 10, 1]} />
      <Lightformer intensity={1} color="#4f0505" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
    </Environment>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -10]}>
      <planeGeometry args={[80, 40]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
    {cannons.map((c, i) => <Cannon key={i} position={c.p} rotation={c.r} />)}
    {trees.map((t, i) => <Tree key={i} position={t.p} scale={t.s} />)}
    <Smoke SMOKE={q.smoke} />
    <Embers EMBERS={q.embers} />
    <CameraRig />
  </>;
}

export default function OpeningBattlefield3D({ still, lite = false, active = true }: { still: boolean; lite?: boolean; active?: boolean }) {
  return <Canvas
    dpr={lite ? 1 : [1, 1.5]}
    camera={{ position: [0, 2.6, 6], fov: 50 }}
    frameloop={still || !active ? 'demand' : 'always'}
    gl={{ antialias: !lite, powerPreference: lite ? 'low-power' : 'high-performance' }}
    onCreated={({ gl }) => gl.domElement.parentElement?.parentElement?.setAttribute('data-scene-ready', 'true')}
  >
    <Battlefield lite={lite} />
  </Canvas>;
}
