import type { ShowcaseState } from '../types/showcase';

interface HudOverlayProps {
  state: ShowcaseState;
  idle: boolean;
  uiHidden: boolean;
  setProgressFillRef: (sceneIdx: number, el: HTMLElement | null) => void;
  onGoToScene: (sceneIdx: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onCycleWhoosh: () => void;
  onToggleRecord: () => void;
  onScreenshot: () => void;
  onToggleFullscreen: () => void;
  onToggleBrowse: () => void;
  onRestartIntro: () => void;
  onOpenAlbums: () => void;
  onOpenSettings: () => void;
  onToggleUiHidden: () => void;
}

export function HudOverlay({
  state,
  idle,
  uiHidden,
  setProgressFillRef,
  onGoToScene,
  onPrev,
  onNext,
  onTogglePause,
  onToggleMute,
  onCycleWhoosh,
  onToggleRecord,
  onScreenshot,
  onToggleFullscreen,
  onToggleBrowse,
  onRestartIntro,
  onOpenAlbums,
  onOpenSettings,
  onToggleUiHidden,
}: HudOverlayProps) {
  const uiClasses = [idle ? 'idle' : '', uiHidden ? 'off' : '']
    .filter(Boolean)
    .join(' ');

  const infoClasses = ['anim', state.infoFadedOut ? 'out' : '']
    .filter(Boolean)
    .join(' ');

  const barIndices = Array.from(
    { length: state.totalScenes - 1 },
    (_, idx) => idx + 1,
  );

  return (
    <div id="ui" className={uiClasses || undefined}>
      <div id="info" key={state.infoKey} className={infoClasses}>
        <div id="num">{state.sceneNumberLabel}</div>
        <h1 id="title">{state.sceneTitle}</h1>
        <div id="artist">{state.sceneSubtitle}</div>
      </div>

      <div id="top">
        <div id="tools">
          <button id="mute" className="pill" type="button" onClick={onToggleMute}>
            {state.muted ? '♪ Off' : '♪ Sound'}
          </button>
          <button
            id="swb"
            className="pill"
            type="button"
            title="Cycle transition sound (S)"
            onClick={onCycleWhoosh}
          >
            ≋ {state.whooshName}
          </button>
          <button
            id="rec"
            className="pill"
            type="button"
            title="Record the whole show as WebM"
            onClick={onToggleRecord}
          >
            {state.recordLabel}
          </button>
          <button
            id="shot"
            className="pill"
            type="button"
            title="Screenshot"
            onClick={onScreenshot}
          >
            ◉ Shot
          </button>
          <button
            id="fsb"
            className="pill"
            type="button"
            title="Fullscreen (F)"
            onClick={onToggleFullscreen}
          >
            ⛶
          </button>
        </div>

        <button
          id="browseBtn"
          className="pill"
          type="button"
          onClick={onToggleBrowse}
        >
          {state.mode === 'browse' ? '▶ Show' : '◎ Browse'}
        </button>
        <button
          id="restart"
          className="pill"
          type="button"
          title="Replay intro (I)"
          onClick={onRestartIntro}
        >
          ↺ Intro
        </button>
        <button id="albums" className="pill" type="button" onClick={onOpenAlbums}>
          ♪ Albums
        </button>
        <button
          id="setb"
          className="pill"
          type="button"
          title="Settings & shortcuts (?)"
          onClick={onOpenSettings}
        >
          ⚙
        </button>
        <button
          id="hide"
          className="pill"
          type="button"
          title="Hide / show interface (H)"
          onClick={onToggleUiHidden}
        >
          ◐
        </button>
      </div>

      <div id="ctrl">
        <button id="prev" type="button" aria-label="Previous" onClick={onPrev}>
          ‹
        </button>
        <button
          id="play"
          type="button"
          aria-label={state.paused ? 'Play' : 'Pause'}
          onClick={onTogglePause}
        >
          {state.paused ? '▶' : '❚❚'}
        </button>
        <button id="next" type="button" aria-label="Next" onClick={onNext}>
          ›
        </button>
      </div>

      <div id="bars">
        {barIndices.map((k) => {
          const isSep = k === state.groupSceneCount + 1 || k === state.totalScenes - 1;
          return (
            <div
              key={k}
              className={isSep ? 'bar sep' : 'bar'}
              onClick={() => onGoToScene(k)}
            >
              <i>
                <b ref={(el) => setProgressFillRef(k, el)} />
              </i>
            </div>
          );
        })}
      </div>
    </div>
  );
}
