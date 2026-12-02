import type { ChangeEvent } from 'react';
import { pad } from '../engine/math';
import type { AlbumCover, ImageSource } from '../types/showcase';
import { CoverThumbCanvas } from './CoverThumbCanvas';

interface AlbumsModalProps {
  open: boolean;
  covers: readonly AlbumCover[];
  coversVersion: number;
  getImage: (index: number) => ImageSource | undefined;
  onClose: () => void;
  onUpdateMeta: (index: number, title: string, artist: string) => void;
  onReplaceCover: (index: number, file: File) => void;
  onUploadMultiple: (files: FileList) => void;
  onSaveSet: () => void;
  onLoadSet: (file: File) => Promise<void>;
}

export function AlbumsModal({
  open,
  covers,
  coversVersion,
  getImage,
  onClose,
  onUpdateMeta,
  onReplaceCover,
  onUploadMultiple,
  onSaveSet,
  onLoadSet,
}: AlbumsModalProps) {
  const handleLoadSet = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      await onLoadSet(file);
    } catch (err) {
      console.error(err);
      alert("That file isn't a saved album set.");
    }
  };

  const handleMultiUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onUploadMultiple(files);
    }
    e.target.value = '';
  };

  return (
    <div id="modal" hidden={!open}>
      <div className="card">
        <div className="mh">
          <b>Albums</b>
          <span>Swap any cover or edit its name. Images stay in this browser tab.</span>
          <button id="mclose" type="button" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div id="slots">
          {open &&
            covers.map((cover, i) => (
              <div className="slot" key={i}>
                <CoverThumbCanvas
                  image={getImage(i)}
                  size={88}
                  version={coversVersion}
                />
                <span>{pad(i + 1)}</span>
                <input
                  className="ti"
                  placeholder="Title"
                  maxLength={28}
                  value={cover.title}
                  onChange={(e) => onUpdateMeta(i, e.target.value, cover.artist)}
                />
                <input
                  className="ar"
                  placeholder="Artist"
                  maxLength={28}
                  value={cover.artist}
                  onChange={(e) => onUpdateMeta(i, cover.title, e.target.value)}
                />
                <label className="btn">
                  Replace
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onReplaceCover(i, file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            ))}
        </div>

        <div className="mf">
          <div className="mf-actions">
            <button id="saveSet" className="btn" type="button" onClick={onSaveSet}>
              Save set
            </button>
            <label className="btn">
              Load set
              <input
                id="loadSet"
                type="file"
                accept=".json,application/json"
                hidden
                onChange={handleLoadSet}
              />
            </label>
            <label className="btn">
              Upload several…
              <input
                id="multi"
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={handleMultiUpload}
              />
            </label>
          </div>
          <button id="mdone" className="btn" type="button" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
