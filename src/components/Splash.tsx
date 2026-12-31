import { useEffect, useState } from 'react';

const DURATION = 3000;

/** Logo pulsante all'avvio per 3 secondi. Tocca per saltare. */
export default function Splash() {
  const [phase, setPhase] = useState<'show' | 'fade' | 'gone'>('show');
  useEffect(() => {
    const a = setTimeout(() => setPhase('fade'), DURATION);
    const b = setTimeout(() => setPhase('gone'), DURATION + 400);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (phase === 'gone') return null;
  return (
    <div onClick={() => setPhase('gone')} role="presentation"
      className={'fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0f0f17] transition-opacity duration-[400ms] ' + (phase === 'fade' ? 'opacity-0' : 'opacity-100')}>
      <div className="relative w-40 h-40 flex items-center justify-center">
        <span className="aura-ring" />
        <span className="aura-ring" style={{ animationDelay: '0.8s' }} />
        <svg viewBox="0 0 512 512" className="aura-logo w-32 h-32" aria-label="GymTracker">
          <defs>
            <linearGradient id="splash-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#818cf8" /><stop offset="1" stopColor="#4f46e5" />
            </linearGradient>
          </defs>
          <rect width="512" height="512" rx="110" fill="url(#splash-g)" />
          <g fill="#fff">
            <rect x="96" y="226" width="40" height="60" rx="8" /><rect x="376" y="226" width="40" height="60" rx="8" />
            <rect x="64" y="206" width="32" height="100" rx="8" /><rect x="416" y="206" width="32" height="100" rx="8" />
            <rect x="136" y="248" width="240" height="16" />
          </g>
        </svg>
      </div>
      <div className="mt-8 text-2xl font-bold tracking-wide text-white aura-text">GymTracker</div>
    </div>
  );
}
