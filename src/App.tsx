import { useCallback, useEffect, useRef, useState } from 'react';
import { AlbumsModal } from './components/AlbumsModal';
import { BrowseOverlay } from './components/BrowseOverlay';
import { HudOverlay } from './components/HudOverlay';
import { IntroOverlay } from './components/IntroOverlay';
import { LetterboxAndFx } from './components/LetterboxAndFx';
import { SettingsModal } from './components/SettingsModal';
import { ViewportCanvas } from './components/ViewportCanvas';
import { DEFAULT_COVERS } from './data/defaultCovers';
import { useIdleHud } from './hooks/useIdleHud';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useShowcase } from './hooks/useShowcase';

export function App() {
  const { viewportRef, fxRef, engineRef, state, setProgressFillRef } = useShowcase();
  const idle = useIdleHud();

  const [uiHidden, setUiHidden] = useState(false);
  const [noLetterbox, setNoLetterbox] = useState(false);
  const [albumsOpen, setAlbumsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const wasPausedAlbumsRef = useRef(false);
  const wasPausedSettingsRef = useRef(false);

  // Sync body classes for CSS transitions (.intro, .browsing, .nolb)
  useEffect(() => {
    document.body.classList.toggle('intro', state.inIntro);
  }, [state.inIntro]);

  useEffect(() => {
    document.body.classList.toggle('browsing', state.mode === 'browse');
  }, [state.mode]);

  useEffect(() => {
    document.body.classList.toggle('nolb', noLetterbox);
  }, [noLetterbox]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen();
    }
  }, []);

  const openAlbums = useCallback(() => {
    const engine = engineRef.current;
    if (engine) {
      wasPausedAlbumsRef.current = engine.isPaused();
      engine.setPaused(true);
    }
    setAlbumsOpen(true);
  }, [engineRef]);

  const closeAlbums = useCallback(() => {
    setAlbumsOpen(false);
    engineRef.current?.setPaused(wasPausedAlbumsRef.current);
  }, [engineRef]);

  const openSettings = useCallback(() => {
    const engine = engineRef.current;
    if (engine) {
      wasPausedSettingsRef.current = engine.isPaused();
      engine.setPaused(true);
    }
    setSettingsOpen(true);
  }, [engineRef]);

  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
    engineRef.current?.setPaused(wasPausedSettingsRef.current);
  }, [engineRef]);

  useKeyboardShortcuts({
    engine: engineRef.current,
    state,
    settingsOpen,
    onOpenSettings: openSettings,
    onCloseSettings: closeSettings,
    onToggleUiHidden: () => setUiHidden((v) => !v),
    onToggleLetterbox: () => setNoLetterbox((v) => !v),
    onToggleFullscreen: toggleFullscreen,
  });

  const covers = engineRef.current?.getCovers() ?? DEFAULT_COVERS;
  const getImage = useCallback(
    (index: number) => engineRef.current?.getImage(index),
    [engineRef],
  );

  return (
    <>
      <ViewportCanvas viewportRef={viewportRef} />
      <LetterboxAndFx fxRef={fxRef} />

      <IntroOverlay
        inIntro={state.inIntro}
        introKey={state.introKey}
        albumCount={covers.length}
        sceneCount={state.totalScenes - 1}
        onSkip={() => engineRef.current?.go(1)}
      />

      <HudOverlay
        state={state}
        idle={idle}
        uiHidden={uiHidden}
        setProgressFillRef={setProgressFillRef}
        onGoToScene={(k) => engineRef.current?.go(k)}
        onPrev={() => engineRef.current?.prev()}
        onNext={() => engineRef.current?.next()}
        onTogglePause={() => engineRef.current?.togglePause()}
        onToggleMute={() => engineRef.current?.toggleMute()}
        onCycleWhoosh={() => engineRef.current?.cycleWhoosh()}
        onToggleRecord={() => engineRef.current?.toggleRecord()}
        onScreenshot={() => engineRef.current?.takeScreenshot()}
        onToggleFullscreen={toggleFullscreen}
        onToggleBrowse={() => engineRef.current?.toggleBrowse()}
        onRestartIntro={() => engineRef.current?.restartIntro()}
        onOpenAlbums={openAlbums}
        onOpenSettings={openSettings}
        onToggleUiHidden={() => setUiHidden((v) => !v)}
      />

      <BrowseOverlay
        covers={covers}
        selected={state.browseSelected}
        coversVersion={state.coversVersion}
        getImage={getImage}
        onSelect={(i) => engineRef.current?.selectAlbum(i)}
        onStep={(d) => engineRef.current?.stepBrowseAlbum(d)}
        onToggleLid={() => engineRef.current?.toggleLid()}
        onExit={() => engineRef.current?.exitBrowse()}
      />

      <AlbumsModal
        open={albumsOpen}
        covers={covers}
        coversVersion={state.coversVersion}
        getImage={getImage}
        onClose={closeAlbums}
        onUpdateMeta={(i, title, artist) =>
          engineRef.current?.updateAlbumMeta(i, title, artist)
        }
        onReplaceCover={(i, file) => void engineRef.current?.replaceCoverFile(i, file)}
        onUploadMultiple={(files) => void engineRef.current?.uploadMultipleCovers(files)}
        onSaveSet={() => engineRef.current?.exportAlbumSet()}
        onLoadSet={(file) =>
          engineRef.current ? engineRef.current.importAlbumSet(file) : Promise.resolve()
        }
      />

      <SettingsModal
        open={settingsOpen}
        watermarkText={state.watermarkText}
        watermarkVisible={state.watermarkVisible}
        onClose={closeSettings}
        onWatermarkTextChange={(text) => engineRef.current?.setWatermarkText(text)}
        onWatermarkVisibleChange={(visible) =>
          engineRef.current?.setWatermarkVisible(visible)
        }
      />
    </>
  );
}
