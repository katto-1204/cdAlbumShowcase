<div align="center">

# 💿 CD ALBUM SHOWCASE

**A collection in glass — 10 iridescent 3D CD jewel cases choreographed across 24 cinematic scenes.**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=fff)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=fff)](https://vite.dev)
[![Three.js](https://img.shields.io/badge/Three.js-0.160-000000?style=for-the-badge&logo=threedotjs&logoColor=fff)](https://threejs.org)
[![Web Audio](https://img.shields.io/badge/Web_Audio-Synthesized-FF3AA8?style=for-the-badge&logo=audiomack&logoColor=fff)](#synthesized-audio)

---

### Featured Collection

<table>
  <tr>
    <td align="center"><img src="public/covers/cover-01.jpg" width="110" alt="Flower Boy" /><br /><sub><b>Flower Boy</b><br />Tyler, the Creator</sub></td>
    <td align="center"><img src="public/covers/cover-02.jpg" width="110" alt="Blond" /><br /><sub><b>Blond</b><br />Frank Ocean</sub></td>
    <td align="center"><img src="public/covers/cover-03.jpg" width="110" alt="Currents" /><br /><sub><b>Currents</b><br />Tame Impala</sub></td>
    <td align="center"><img src="public/covers/cover-04.jpg" width="110" alt="Dangerous Woman" /><br /><sub><b>Dangerous Woman</b><br />Ariana Grande</sub></td>
    <td align="center"><img src="public/covers/cover-05.jpg" width="110" alt="Tell Me Your Wish" /><br /><sub><b>Tell Me Your Wish</b><br />Girls’ Generation</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="public/covers/cover-06.jpg" width="110" alt="Starboy" /><br /><sub><b>Starboy</b><br />The Weeknd</sub></td>
    <td align="center"><img src="public/covers/cover-07.jpg" width="110" alt="Breaking Dawn" /><br /><sub><b>Breaking Dawn</b><br />The Boyz</sub></td>
    <td align="center"><img src="public/covers/cover-08.jpg" width="110" alt="Midas Touch" /><br /><sub><b>Midas Touch</b><br />KISS OF LIFE</sub></td>
    <td align="center"><img src="public/covers/cover-09.jpg" width="110" alt="GLU" /><br /><sub><b>GLU</b><br />Usher</sub></td>
    <td align="center"><img src="public/covers/cover-10.jpg" width="110" alt="Until I Reach the Sun" /><br /><sub><b>Until I Reach the Sun</b><br />The Ridleys</sub></td>
  </tr>
</table>

</div>

---

## ✨ Highlights

| Feature | Details |
| :--- | :--- |
| 🪟 **Physically-Based Jewel Cases** | Clear acrylic lids, smoked trays, procedural spine/back/barcode art, and thin-film iridescent CD diffraction bands lit by a 10-softbox PMREM studio environment. |
| 🎬 **24 Choreographed Scenes** | Animated letter-by-letter intro, **13 group formations**, **10 unique solo showcases**, and a **3-tier Podium finale** with per-scene transitions (`dip`, `flash`, `iris`, `wipe`, `spiral`, `implode`, `burst`, `flip`, `drop`). |
| 🖱️ **Interactive Browse Mode** | Raycasted grid hover & selection, drag-to-orbit, scroll-to-zoom, click the case to hinge open/close the lid, and click the spinning disc to slide it out of the tray. |
| 🔊 **Synthesized Audio** | Zero external audio files — **12 procedural Web Audio transition sounds** (*Glass sweep, Rewind, Laser zip, Sub drop, Reverse cymbal, Card flick, Wind-up, Harp gliss, Doppler pass, Bass sweep, Original, Shuffle*) + tactile lid/disc click SFX. |
| 🎥 **Built-in Capture Tools** | One-click **60fps WebM video recording** (with live HTML typography & audio compositing) and crisp **PNG screenshots**. |
| 🎨 **Live Album Editor & Sets** | Swap any cover image, bulk-upload up to 10 covers, edit titles/artists in real time, customize the 3D watermark, and export/import portable `.json` sets. |

---

## 🎭 Scene Timeline

<details open>
<summary><b>Explore all 24 scenes</b></summary>

| Act | Count | Scenes / Styles |
| :--- | :---: | :--- |
| **00 · Intro** | 1 | Sweeping staggered glass entrance + animated Brier Sans title sequence |
| **01–13 · Group Formations** | 13 | `The Wall` · `Orbit` · `Helix` · `The Fan` · `Fly-through` · `Cascade` · `Sphere` · `Spotlight` · `Burst` · `Cover Flow` · `Rain` · `Wave` · `Finale` |
| **14–23 · Solo Showcases** | 10 | `Lift-off Reveal` · `Low-Angle Turntable` · `Disc Slide-Out` · `Drop & Bounce` · `360° Tumble` · `Exploded Layers` · `Macro Push-In` · `Laid Flat` · `360° Camera Orbit` · `Dolly-Zoom Hero` |
| **24 · Finale** | 1 | `The Podium` — top 3 albums drop onto lit pedestals while the remaining 7 arc behind |

</details>

---

## 🏗️ Architecture

The 60fps WebGL loop and Web Audio synth live in pure TypeScript modules under `src/engine/`, completely decoupled from React state so animations never trigger unnecessary re-renders.

```mermaid
flowchart LR
  subgraph React["React UI Layer (src/components + src/hooks)"]
    App["App.tsx"]
    HUD["HudOverlay / BrowseOverlay / IntroOverlay"]
    Modals["AlbumsModal / SettingsModal"]
    Hooks["useShowcase · useIdleHud · useKeyboardShortcuts"]
  end

  subgraph Engine["3D & Audio Engine (src/engine)"]
    SE["ShowcaseEngine (60fps Loop + Raycasting)"]
    Scene["sceneSetup (WebGL + PMREM + Watermark)"]
    Case["jewelCase (Textures + PBR Materials + Podium)"]
    Choreo["choreography (24 Scenes + Cameras + FX)"]
    Audio["audio (12 Web Audio Synths)"]
    Rec["recorder (WebM + PNG Export)"]
  end

  App --> Hooks --> SE
  App --> HUD
  App --> Modals
  SE --> Scene
  SE --> Case
  SE --> Choreo
  SE --> Audio
  SE --> Rec
```

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
| :---: | :--- |
| <kbd>Space</kbd> | Play / pause *(Browse mode: open / close jewel case)* |
| <kbd>←</kbd> <kbd>→</kbd> | Previous / next scene or album |
| <kbd>B</kbd> | Enter / exit Browse mode |
| <kbd>A</kbd> | Return to all-albums grid *(Browse mode)* |
| <kbd>Esc</kbd> | Exit Browse mode or close Settings |
| <kbd>I</kbd> | Replay intro |
| <kbd>F</kbd> | Toggle fullscreen |
| <kbd>M</kbd> | Mute / unmute sound |
| <kbd>S</kbd> | Cycle transition sound effect |
| <kbd>H</kbd> | Hide / show interface |
| <kbd>L</kbd> | Toggle cinema letterbox bars |
| <kbd>?</kbd> | Open / close Settings & shortcuts |

---

## 📁 Project Structure

```text
├── public/
│   ├── covers/              # 10 default album cover JPEGs
│   └── fonts/               # BrierSans.otf display typeface
└── src/
    ├── components/          # Separated, focused React UI overlays & modals
    ├── data/                # Default album metadata
    ├── engine/              # Three.js scene, PBR jewel cases, choreography, audio, recorder
    ├── hooks/               # Engine lifecycle, idle HUD auto-hide, keyboard shortcuts
    ├── styles/              # Modular CSS split by feature (global, intro, hud, browse, modals)
    ├── types/               # Shared TypeScript interfaces
    ├── App.tsx
    └── main.tsx
```

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start the Vite dev server
npm run dev

# Type-check and build for production
npm run build

# Preview the production build
npm run preview
```
