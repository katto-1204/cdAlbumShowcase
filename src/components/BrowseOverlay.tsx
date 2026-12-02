import type { AlbumCover, ImageSource } from '../types/showcase';
import { CoverThumbCanvas } from './CoverThumbCanvas';

interface BrowseOverlayProps {
  covers: readonly AlbumCover[];
  selected: number;
  coversVersion: number;
  getImage: (index: number) => ImageSource | undefined;
  onSelect: (index: number) => void;
  onStep: (delta: number) => void;
  onToggleLid: () => void;
  onExit: () => void;
}

export function BrowseOverlay({
  covers,
  selected,
  coversVersion,
  getImage,
  onSelect,
  onStep,
  onToggleLid,
  onExit,
}: BrowseOverlayProps) {
  const current = selected >= 0 ? covers[selected] : null;
  const title = current ? current.title : 'All albums';
  const artist = current ? current.artist : 'Click an album to select it';
  const hint = current
    ? 'Drag to rotate · Scroll to zoom · Click the case to open / close · Click the disc to take it out · ← → switch album'
    : 'Click an album · arrows step through one by one · B to exit';

  return (
    <div id="browse">
      <div id="bmeta">
        <div id="bname">{title}</div>
        <div id="bartist">{artist}</div>
      </div>

      <div id="bbtns">
        <button id="bprev" className="pill" type="button" onClick={() => onStep(-1)}>
          ‹
        </button>
        <button id="bnext" className="pill" type="button" onClick={() => onStep(1)}>
          ›
        </button>
        {selected >= 0 && (
          <button id="blid" className="pill" type="button" onClick={onToggleLid}>
            Open / close
          </button>
        )}
        <button id="bexit" className="pill" type="button" onClick={onExit}>
          Exit browse
        </button>
      </div>

      <div id="bstrip">
        <button
          type="button"
          className={selected === -1 ? 'th on' : 'th'}
          title="All albums"
          onClick={() => onSelect(-1)}
        >
          ALL
        </button>
        {covers.map((cover, i) => (
          <button
            key={i}
            type="button"
            className={selected === i ? 'th on' : 'th'}
            title={cover.title}
            onClick={() => onSelect(i)}
          >
            <CoverThumbCanvas
              image={getImage(i)}
              size={112}
              version={coversVersion}
            />
          </button>
        ))}
      </div>

      <div id="bhint">{hint}</div>
    </div>
  );
}
