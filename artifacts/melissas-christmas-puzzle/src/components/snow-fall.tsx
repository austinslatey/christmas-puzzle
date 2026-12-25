import { useMemo } from 'react';

export function SnowFall({ count = 42 }: { count?: number }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        id: index,
        left: `${(index * 37 + 11) % 100}%`,
        delay: `${(index % 14) * 0.45}s`,
        duration: `${9 + (index % 8)}s`,
        size: `${3 + (index % 6)}px`,
        opacity: 0.28 + (index % 5) * 0.12,
        drift: `${((index % 7) - 3) * 18}px`,
      })),
    [count],
  );

  return (
    <div className="snowfall" aria-hidden="true">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          style={{
            left: flake.left,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            ['--drift' as string]: flake.drift,
          }}
        />
      ))}
    </div>
  );
}
