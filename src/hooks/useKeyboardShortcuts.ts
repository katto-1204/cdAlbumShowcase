import { useEffect } from 'react';
import type { ShowcaseEngine } from '../engine/ShowcaseEngine';
import type { ShowcaseState } from '../types/showcase';

interface KeyboardShortcutOptions {
  engine: ShowcaseEngine | null;
  state: ShowcaseState;
  settingsOpen: boolean;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onToggleUiHidden: () => void;
  onToggleLetterbox: () => void;
  onToggleFullscreen: () => void;
}

export function useKeyboardShortcuts({
  engine,
  state,
  settingsOpen,
  onOpenSettings,
  onCloseSettings,
  onToggleUiHidden,
  onToggleLetterbox,
  onToggleFullscreen,
}: KeyboardShortcutOptions): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT') return;

      const k = e.key.toLowerCase();

      if (settingsOpen) {
        if (k === 'escape' || k === '?') onCloseSettings();
        return;
      }

      if (k === '?') {
        onOpenSettings();
        return;
      }

      if (!engine) return;

      if (state.inIntro) {
        if (['enter', ' ', 'arrowright', 'escape'].includes(k)) {
          e.preventDefault();
          engine.go(1);
        }
        return;
      }

      if (k === 'i') {
        engine.restartIntro();
        return;
      }
      if (k === 'f') {
        onToggleFullscreen();
        return;
      }
      if (k === 'm') {
        engine.toggleMute();
        return;
      }
      if (k === 's') {
        engine.cycleWhoosh();
        return;
      }
      if (k === 'b') {
        engine.toggleBrowse();
        return;
      }

      if (state.mode === 'browse') {
        if (k === 'arrowright') engine.stepBrowseAlbum(1);
        else if (k === 'arrowleft') engine.stepBrowseAlbum(-1);
        else if (k === ' ') {
          e.preventDefault();
          engine.toggleLid();
        } else if (k === 'escape') engine.exitBrowse();
        else if (k === 'a') engine.selectAlbum(-1);
        else if (k === 'h') onToggleUiHidden();
        return;
      }

      if (k === 'arrowright') engine.next();
      else if (k === 'arrowleft') engine.prev();
      else if (k === ' ') {
        e.preventDefault();
        engine.togglePause();
      } else if (k === 'h') onToggleUiHidden();
      else if (k === 'l') onToggleLetterbox();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    engine,
    state.inIntro,
    state.mode,
    settingsOpen,
    onOpenSettings,
    onCloseSettings,
    onToggleUiHidden,
    onToggleLetterbox,
    onToggleFullscreen,
  ]);
}
