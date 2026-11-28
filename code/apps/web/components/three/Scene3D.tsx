'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { canUseWebGL, prefersReducedMotion } from './webgl';
import type { TokenState } from './CouncilTable3D';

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

export function CouncilScene3D({ tokens, seats }: { tokens: TokenState[]; seats: number }) {
  const { ok, still } = useWebGL();
  useEffect(() => {
    document.querySelector('.council-board')?.toggleAttribute('data-three', ok);
  }, [ok]);
  if (!ok) return null;
  return <div className="three-layer three-layer--council" aria-hidden="true"><Council tokens={tokens} seats={seats} still={still} /></div>;
}
