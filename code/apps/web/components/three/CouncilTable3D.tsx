'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { councilTilt, settle } from '@/lib/council-motion';

// Semantic material roles; colours are read from the active CSS theme.
function palette() {
  const css = getComputedStyle(document.documentElement);
  const read = (name: string) => new THREE.Color(css.getPropertyValue(name).trim());
  return { wood: read('--color-base-300'), ink: read('--color-base-100'), gold: read('--color-base-content') };
}

function woodMaps() {
  const color = document.createElement('canvas');
  const relief = document.createElement('canvas');
  color.width = color.height = relief.width = relief.height = 512;
  const g = color.getContext('2d');
  const b = relief.getContext('2d');
  if (!g || !b) return null;
  const tones = palette();
  const image = g.createImageData(512, 512);
  const heights = b.createImageData(512, 512);
  // Long irregular fibres, joinery seams and satin wear, not concentric cartoon rings.
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const grain = Math.sin(y * 1.8 + Math.sin(x * 0.014) * 5 + Math.sin(x * 0.043 + y * 0.016) * 2);
    const pores = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    const noise = pores - Math.floor(pores);
    const seam = y % 104 < 2 ? 0.3 : 1;
    const shade = (0.65 + grain * 0.055 + noise * 0.06) * seam;
    const tone = tones.ink.clone().lerp(tones.wood, shade);
    tone.convertLinearToSRGB();
    const i = (y * 512 + x) * 4;
    image.data[i] = tone.r * 255; image.data[i + 1] = tone.g * 255; image.data[i + 2] = tone.b * 255; image.data[i + 3] = 255;
    const height = seam < 1 ? 40 : 150 + grain * 16 + noise * 12;
    heights.data[i] = heights.data[i + 1] = heights.data[i + 2] = height; heights.data[i + 3] = 255;
  }
  g.putImageData(image, 0, 0); b.putImageData(heights, 0, 0);
  const albedo = new THREE.CanvasTexture(color); albedo.colorSpace = THREE.SRGBColorSpace; albedo.anisotropy = 4;
  const bump = new THREE.CanvasTexture(relief); bump.anisotropy = 4;
  return { albedo, bump };
}

function Candle({ angle, still, gold }: { angle: number; still: boolean; gold: THREE.Color }) {
  const flame = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(s => {
    const f = still ? 1 : 1 + Math.sin(s.clock.elapsedTime * 2.1 + angle) * 0.025 + Math.sin(s.clock.elapsedTime * 3.7 + angle * 2) * 0.015;
    flame.current?.scale.set(0.018, 0.046 * f, 0.018);
    if (light.current) light.current.intensity = 0.45 * f;
  });
  return <group position={[Math.cos(angle) * 1.63, 0.03, Math.sin(angle) * 1.63]}>
    <mesh><cylinderGeometry args={[0.08, 0.1, 0.04, 32]} /><meshStandardMaterial color={gold} metalness={0.8} roughness={0.48} /></mesh>
    <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.038, 0.043, 0.23, 32]} /><meshStandardMaterial color={gold} roughness={0.8} /></mesh>
    <mesh ref={flame} position={[0, 0.275, 0]} scale={[0.018, 0.046, 0.018]}><sphereGeometry args={[1, 16, 16]} /><meshBasicMaterial color={gold} toneMapped={false} /></mesh>
    <pointLight ref={light} position={[0, 0.3, 0]} color={gold} intensity={0.45} distance={1.5} decay={2} />
  </group>;
}

function Table({ still, onReady }: { still: boolean; onReady: () => void }) {
  const maps = useMemo(woodMaps, []);
  const tones = useMemo(palette, []);
  const group = useRef<THREE.Group>(null);
  const ready = useRef(false);
  useEffect(() => () => { maps?.albedo.dispose(); maps?.bump.dispose(); }, [maps]);
  useFrame((s, d) => {
    if (group.current) {
      group.current.rotation.x = settle(group.current.rotation.x, councilTilt(s.pointer.y, still), d);
      group.current.rotation.z = settle(group.current.rotation.z, -councilTilt(s.pointer.x, still), d);
    }
    if (!ready.current) { ready.current = true; requestAnimationFrame(onReady); }
  });
  return <group ref={group}>
    <mesh position={[0, -0.1, 0]}><cylinderGeometry args={[2.02, 1.94, 0.2, 96]} /><meshStandardMaterial color={tones.wood} roughness={0.75} /></mesh>
    <mesh position={[0, 0.005, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[1.96, 96]} /><meshPhysicalMaterial map={maps?.albedo} bumpMap={maps?.bump} bumpScale={0.012} roughness={0.64} metalness={0} clearcoat={0.18} clearcoatRoughness={0.52} /></mesh>
    {[1.99, 1.89].map((r, i) => <mesh key={r} position={[0, 0.015, 0]} rotation-x={-Math.PI / 2}><torusGeometry args={[r, i ? 0.008 : 0.027, 12, 128]} /><meshStandardMaterial color={tones.gold} metalness={0.82} roughness={0.46} /></mesh>)}
    {[0, 1, 2, 3].map(i => <Candle key={i} angle={i * Math.PI / 2 + Math.PI / 4} still={still} gold={tones.gold} />)}
  </group>;
}

export default function CouncilTable3D({ still, onReady }: { still: boolean; onReady: () => void }) {
  const tones = useMemo(palette, []);
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0, 5.5, 0.7], fov: 44 }} frameloop={still ? 'demand' : 'always'} gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}>
    <ambientLight intensity={0.45} color={tones.gold} />
    <directionalLight position={[-3, 6, 2]} intensity={1.1} color={tones.gold} />
    <Environment resolution={64}>
      <Lightformer intensity={1.3} color={tones.gold} position={[0, 5, 0]} rotation-x={-Math.PI / 2} scale={[6, 6, 1]} />
      <Lightformer intensity={0.5} color={tones.gold} position={[-5, 2, -1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
    </Environment>
    <Table still={still} onReady={onReady} />
  </Canvas>;
}
