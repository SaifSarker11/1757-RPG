'use client';

import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

export type TokenState = 'loyal' | 'traitor' | 'current' | 'pending';
const TOKEN_COLOR: Record<TokenState, string> = { loyal: '#1f8a4c', traitor: '#e01e1e', current: '#f9d4af', pending: '#55362a' };

function woodTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#240905'; g.fillRect(0, 0, 512, 512);
  for (let r = 4; r < 256; r += 3 + Math.random() * 5) {
    g.strokeStyle = `rgba(${55 + Math.random() * 30},${15 + Math.random() * 10},8,${0.25 + Math.random() * 0.3})`;
    g.lineWidth = 1 + Math.random() * 2;
    g.beginPath(); g.ellipse(256, 256, r, r * (0.96 + Math.random() * 0.06), Math.random(), 0, Math.PI * 2); g.stroke();
  }
  g.strokeStyle = 'rgba(249,212,175,0.35)'; g.lineWidth = 2;
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120); g.lineTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); g.stroke(); }
  g.beginPath(); g.arc(256, 256, 120, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(256, 256, 204, 0, Math.PI * 2); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function Candle({ angle }: { angle: number }) {
  const flame = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(s => {
    const f = 1 + Math.sin(s.clock.elapsedTime * 13 + angle * 7) * 0.08 + Math.sin(s.clock.elapsedTime * 7.3 + angle) * 0.06;
    flame.current?.scale.set(1, f, 1);
    if (light.current) light.current.intensity = 2.2 * f;
  });
  const x = Math.cos(angle) * 1.55, z = Math.sin(angle) * 1.55;
  return <group position={[x, 0.08, z]}>
    <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.09, 0.11, 0.06, 16]} /><meshStandardMaterial color="#c9a46a" metalness={0.9} roughness={0.3} /></mesh>
    <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.045, 0.05, 0.3, 12]} /><meshStandardMaterial color="#f2e2c8" roughness={0.6} /></mesh>
    <mesh ref={flame} position={[0, 0.4, 0]}><coneGeometry args={[0.03, 0.12, 8]} /><meshBasicMaterial color="#ffcf7a" /></mesh>
    <pointLight ref={light} position={[0, 0.5, 0]} color="#ffb060" distance={3} decay={2} />
  </group>;
}

function Token({ index, state }: { index: number; state: TokenState }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s, d) => {
    if (!ref.current) return;
    const target = state === 'current' ? 0.2 + Math.sin(s.clock.elapsedTime * 2) * 0.04 : 0.06;
    ref.current.position.y += (target - ref.current.position.y) * (1 - Math.exp(-6 * Math.min(d, 0.05)));
    if (state === 'current') ref.current.rotation.y += Math.min(d, 0.05) * 1.2;
  });
  return <mesh ref={ref} position={[(index - 2) * 0.34, 0.06, 0.55]} rotation-x={0}>
    <cylinderGeometry args={[0.13, 0.13, 0.04, 32]} />
    <meshStandardMaterial color={TOKEN_COLOR[state]} metalness={0.7} roughness={0.3} emissive={TOKEN_COLOR[state]} emissiveIntensity={state === 'pending' ? 0 : 0.25} />
  </mesh>;
}

function Table({ tokens, seats }: { tokens: TokenState[]; seats: number }) {
  const wood = useMemo(woodTexture, []);
  const group = useRef<THREE.Group>(null);
  useFrame((s, d) => {
    if (!group.current) return;
    const k = 1 - Math.exp(-2 * Math.min(d, 0.05));
    group.current.rotation.x += (s.pointer.y * 0.06 - group.current.rotation.x) * k;
    group.current.rotation.z += (-s.pointer.x * 0.06 - group.current.rotation.z) * k;
  });
  const candles = [0, 1, 2, 3].map(i => i / 4 * Math.PI * 2 + Math.PI / 4);
  return <group ref={group}>
    <mesh position={[0, -0.12, 0]}><cylinderGeometry args={[2.05, 1.9, 0.24, 96]} /><meshStandardMaterial color="#2a0d05" roughness={0.6} /></mesh>
    <mesh position={[0, 0.005, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[1.95, 96]} /><meshStandardMaterial map={wood} roughness={0.45} metalness={0.1} /></mesh>
    <mesh position={[0, 0.02, 0]} rotation-x={-Math.PI / 2}><torusGeometry args={[2.0, 0.06, 16, 128]} /><meshStandardMaterial color="#d6a85c" metalness={1} roughness={0.25} /></mesh>
    <mesh position={[0, 0.02, 0]} rotation-x={-Math.PI / 2}><torusGeometry args={[0.95, 0.02, 12, 96]} /><meshStandardMaterial color="#f9d4af" metalness={1} roughness={0.3} /></mesh>
    {Array.from({ length: Math.max(seats, 6) }, (_, i) => {
      const a = -Math.PI / 2 + i * Math.PI * 2 / Math.max(seats, 6);
      return <mesh key={i} position={[Math.cos(a) * 1.75, 0.02, Math.sin(a) * 1.75]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.12, 0.15, 32]} /><meshStandardMaterial color="#f9d4af" metalness={0.8} roughness={0.3} side={THREE.DoubleSide} /></mesh>;
    })}
    {candles.map(a => <Candle key={a} angle={a} />)}
    {tokens.map((t, i) => <Token key={i} index={i} state={t} />)}
  </group>;
}

export default function CouncilTable3D({ tokens, seats, still }: { tokens: TokenState[]; seats: number; still: boolean }) {
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0, 5.2, 1.2], fov: 44 }} frameloop={still ? 'demand' : 'always'} gl={{ antialias: true, alpha: true }}>
    <ambientLight intensity={0.2} color="#f9d4af" />
    <directionalLight position={[2, 6, 3]} intensity={0.6} color="#f9d4af" />
    <Environment resolution={64}>
      <Lightformer intensity={0.8} color="#f9d4af" position={[0, 5, 0]} scale={[8, 8, 1]} />
      <Lightformer intensity={1} color="#e01e1e" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
    </Environment>
    <Table tokens={tokens} seats={seats} />
  </Canvas>;
}
