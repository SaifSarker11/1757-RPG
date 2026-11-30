'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { canUseWebGL, prefersReducedMotion } from './webgl';

const Battlefield = dynamic(() => import('./OpeningBattlefield3D'), { ssr: false });
const Council = dynamic(() => import('./CouncilTable3D'), { ssr: false });

function useWebGL() {
  const [state, setState] = useState<{ ok: boolean; still: boolean }>({ ok: false, still: false });
  useEffect(() => { setState({ ok: canUseWebGL(), still: prefersReducedMotion() }); }, []);
  return state;
}

export function OpeningScene3D() {
  const { ok, still } = useWebGL();
  if (!ok) return null;
  return <div className="three-layer three-layer--opening" aria-hidden="true"><Battlefield still={still} /></div>;
}

/** Bounded 3D battlefield for its own landing section; never layered behind the 1757 title. */
export function BattlefieldSection3D() {
  const { ok, still } = useWebGL();
  if (!ok) return null;
  return <div className="three-layer three-layer--section" aria-hidden="true"><Battlefield still={still} /></div>;
}

export function CouncilScene3D() {
  const { ok, still } = useWebGL();
  const layer = useRef<HTMLDivElement>(null);
  const onReady = useCallback(() => {
    layer.current?.setAttribute('data-scene-ready', 'true');
    layer.current?.parentElement?.setAttribute('data-three', 'true');
  }, []);
  useEffect(() => {
    const board = layer.current?.parentElement;
    return () => { board?.removeAttribute('data-three'); };
  }, [ok]);
  if (!ok) return null;
  return <div ref={layer} className="three-layer three-layer--council" aria-hidden="true"><Council still={still} onReady={onReady} /></div>;
}
