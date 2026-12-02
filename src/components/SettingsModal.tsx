interface SettingsModalProps {
  open: boolean;
  watermarkText: string;
  watermarkVisible: boolean;
  onClose: () => void;
  onWatermarkTextChange: (text: string) => void;
  onWatermarkVisibleChange: (visible: boolean) => void;
}

export function SettingsModal({
  open,
  watermarkText,
  watermarkVisible,
  onClose,
  onWatermarkTextChange,
  onWatermarkVisibleChange,
}: SettingsModalProps) {
  return (
    <div
      id="smodal"
      hidden={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card">
        <div className="mh">
          <b>Settings</b>
          <span>Saved in this browser.</span>
          <button id="sclose" type="button" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div id="sbody">
          <h3>Watermark</h3>
          <label className="f">
            Text
            <input
              id="wmText"
              type="text"
              maxLength={24}
              placeholder="Watermark text"
              spellCheck={false}
              value={watermarkText}
              onChange={(e) => onWatermarkTextChange(e.target.value)}
            />
          </label>
          <label className="f">
            <input
              id="wmOn"
              type="checkbox"
              checked={watermarkVisible}
              onChange={(e) => onWatermarkVisibleChange(e.target.checked)}
            />
            Show watermark (also in screenshots and recordings)
          </label>

          <h3>Keyboard shortcuts</h3>
          <div className="keys">
            <kbd>Space</kbd>
            <span>Play / pause (browse mode: open / close the case)</span>
            <kbd>← →</kbd>
            <span>Previous / next scene or album</span>
            <kbd>B</kbd>
            <span>
              Browse mode · <kbd>A</kbd> back to all albums · <kbd>Esc</kbd> exit
            </span>
            <kbd>F</kbd>
            <span>Fullscreen</span>
            <kbd>I</kbd>
            <span>Replay the intro</span>
            <kbd>M</kbd>
            <span>Mute / unmute</span>
            <kbd>S</kbd>
            <span>Cycle the transition sound</span>
            <kbd>H</kbd>
            <span>Hide / show the interface</span>
            <kbd>L</kbd>
            <span>Toggle letterbox bars</span>
            <kbd>?</kbd>
            <span>Open / close this panel</span>
          </div>
        </div>
      </div>
    </div>
  );
}
