import { useEffect, useState } from 'react';

interface IntroOverlayProps {
  inIntro: boolean;
  introKey: number;
  albumCount: number;
  sceneCount: number;
  onSkip: () => void;
}

const INTRO_WORDS = 'Album Showcase'.split(' ');

export function IntroOverlay({
  inIntro,
  introKey,
  albumCount,
  sceneCount,
  onSkip,
}: IntroOverlayProps) {
  const [mounted, setMounted] = useState(inIntro);

  useEffect(() => {
    if (inIntro) {
      setMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), 2000);
    return () => window.clearTimeout(timer);
  }, [inIntro, introKey]);

  if (!mounted) return null;

  let charIndex = 0;

  return (
    <div
      key={introKey}
      id="intro"
      className={inIntro ? undefined : 'out'}
      onClick={(e) => {
        e.stopPropagation();
        if (inIntro) onSkip();
      }}
    >
      <div className="stage">
        <div className="in-k">
          <i />
          <span>A collection in glass</span>
          <i />
        </div>
        <h1 id="in-t" aria-label="Album Showcase">
          {INTRO_WORDS.map((word, wIdx) => (
            <span className="w" key={wIdx}>
              {[...word].map((ch, cIdx) => {
                const delay = 1.5 + charIndex++ * 0.06;
                return (
                  <span key={cIdx} style={{ animationDelay: `${delay}s` }}>
                    {ch}
                  </span>
                );
              })}
            </span>
          ))}
        </h1>
        <div id="in-rule" />
        <div id="in-s">
          {albumCount} albums &nbsp;·&nbsp; {sceneCount} scenes &nbsp;·&nbsp; all in glass
        </div>
      </div>
      <button
        id="skip"
        className="pill"
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (inIntro) onSkip();
        }}
      >
        Skip intro ›
      </button>
    </div>
  );
}
