/*
 * BottomCluster — the front-page control tiles.
 *
 * Explicitly visible navigation: Explore, paired zoom controls, Sky and Tour.
 * Random destination is in Explore. Hide leaves a discoverable Show controls
 * action and, during a tour, a Stop action. The tour toggles a
 * continuous cycle through the whole pool. The zoom tiles grey out at the ends of
 * the scale ladder (− at the outermost rung, + at the innermost). Glyphs are
 * inline monochrome SVGs (no emoji).
 */
import { Z } from './styles';
import { StarIcon } from './icons';
import { PREFERS_REDUCED_MOTION } from '../lib/motion';
import { rightPage, useDuoLayout } from '../lib/duoFold';

/** Explore glyph: a compass, for the panel of places to go and things to show. */
function CompassIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.8 8.2 13.5 13.5 8.2 15.8 10.5 10.5" />
    </svg>
  );
}

// All cluster glyphs are SVGs on the same centered 24×24 box, so they align
// pixel-perfectly with each other (text glyphs sat on the font baseline and read
// off-center next to it).
function MinusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
      <line x1="6" y1="12" x2="18" y2="12" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
      <line x1="6" y1="12" x2="18" y2="12" />
      <line x1="12" y1="6" x2="12" y2="18" />
    </svg>
  );
}
/** Ambient-tour glyph: looping arrows — a continuous auto-cycle through bodies. */
function TourIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9a8 8 0 0 1 13.5-3.2L20 8" />
      <path d="M20 4v4h-4" />
      <path d="M20 15a8 8 0 0 1-13.5 3.2L4 16" />
      <path d="M4 20v-4h4" />
    </svg>
  );
}

/** Hide glyph: a chevron pointing down, where the strip goes. */
function HideIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export interface BottomClusterProps {
  visible: boolean;
  onVisibilityChange?: (visible: boolean) => void;
  /** Brief reveal cue on the Sky tile after the cinematic tour lands. */
  pulse?: boolean;
  accent: string;
  accentRgb: string;
  onAction: (action: string, arg?: string) => void;
  /** At the innermost rung (Sun) → zoom-in (+) is disabled. */
  atInnermost: boolean;
  /** At the outermost rung (Stellar) → zoom-out (−) is disabled. */
  atOutermost: boolean;
  skyActive: boolean;
  /** Ambient tour running — the tour tile shows its pressed/active state. */
  tourActive: boolean;
}

interface TileProps {
  caption?: string;
  id?: string;
  label: string;
  glyph: React.ReactNode;
  onClick: () => void;
  size: number;
  accent: string;
  accentRgb: string;
  disabled?: boolean;
  active?: boolean;
  /** Pressed-state semantics for toggles (Sky). */
  pressed?: boolean;
  /** Class applied to the button (reveal blink). */
  className?: string;
  /** Class applied to the glyph span (twinkle). */
  glyphClass?: string;
}

function Tile({ id, label, caption, glyph, onClick, size, accent, accentRgb, disabled, active, pressed, className, glyphClass }: TileProps) {
  return (
    <button
      id={id}
      type="button"
      aria-label={label}
      aria-disabled={disabled || undefined}
      aria-pressed={pressed}
      tabIndex={disabled ? -1 : 0}
      className={className}
      onClick={(e) => { e.stopPropagation(); if (!disabled) onClick(); }}
      style={{
        // One size and one shape for every tile: a glyph over a caption, 48
        // square. The strip's own outline frames them, so a tile is outlined
        // only while it is on.
        width: size, height: size, borderRadius: 10, padding: '5px 2px 4px', flexShrink: 0,
        display: 'grid', placeItems: 'center', alignContent: 'center', gap: 1,
        background: active ? `rgba(${accentRgb},0.10)` : 'transparent',
        border: `1px solid ${active ? `rgba(${accentRgb},0.42)` : 'transparent'}`,
        color: active ? accent : 'rgba(255,255,255,0.85)',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.28 : 1,
        pointerEvents: disabled ? 'none' : 'auto',
        fontFamily: "'Cormorant Garamond','Garamond','Georgia',serif", fontSize: 22, lineHeight: 1,
        transition: PREFERS_REDUCED_MOTION ? 'none' : 'opacity 0.18s, color 0.18s, border-color 0.18s, background 0.18s',
      }}
    >
      {pressed !== undefined && <span className="sr-only">{label}</span>}
      <span aria-hidden="true" className={glyphClass} style={{ display: 'grid', placeItems: 'center', lineHeight: 0 }}>{glyph}</span>
      {caption && <span style={{ fontFamily: 'system-ui, sans-serif', fontSize: 10.5, lineHeight: 1.2, letterSpacing: 0.1, whiteSpace: 'nowrap' }}>{caption}</span>}
    </button>
  );
}

export default function BottomCluster({
  visible, onVisibilityChange, pulse, accent, accentRgb, onAction, atInnermost, atOutermost, skyActive, tourActive,
}: BottomClusterProps) {
  // 48 on every screen: Android's minimum touch target.
  const size = 48;
  // iPhone Duo book pose: the strip moves to the right page, off the fold.
  const duo = useDuoLayout();
  const page = duo?.kind === 'book' ? rightPage(duo) : null;
  const textButton = { minWidth: 48, minHeight: 48, padding: '6px 8px', color: '#fff',
    background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 10,
    fontFamily: 'system-ui, sans-serif', fontSize: 12, cursor: 'pointer' } as const;
  const setVisible = (next: boolean) => {
    onVisibilityChange?.(next);
    requestAnimationFrame(() => document.getElementById(next ? 'orrery-open-controls' : 'orrery-show-controls')?.focus());
  };

  return (
    <nav
      aria-label="View controls"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'fixed', zIndex: Z.controls,
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + 20px)',
        left: page ? page.center : '50%', transform: 'translateX(-50%)',
        display: 'flex', gap: 2, padding: 4, maxWidth: page ? page.width - 16 : '94vw', overflowX: 'auto',
        background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 14, backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
        opacity: 1,
        transition: PREFERS_REDUCED_MOTION ? 'none' : 'opacity 0.6s ease',
      }}
    >
      {!visible ? <>
        <button id="orrery-show-controls" type="button" style={textButton} onClick={() => setVisible(true)}>Show controls</button>
        {tourActive && <button type="button" style={textButton} onClick={() => onAction('autotour')}>Stop tour</button>}
      </> : <>
      <Tile id="orrery-open-controls" label="Open controls" caption="Explore" glyph={<CompassIcon />} size={size} accent={accent} accentRgb={accentRgb}
        onClick={() => onAction('controls')} />
      <Tile label="Zoom out" caption="Out" glyph={<MinusIcon />} size={size} accent={accent} accentRgb={accentRgb}
        disabled={atOutermost} onClick={() => onAction('zoom', 'out')} />
      <Tile label="Zoom in" caption="In" glyph={<PlusIcon />} size={size} accent={accent} accentRgb={accentRgb}
        disabled={atInnermost} onClick={() => onAction('zoom', 'in')} />
      <Tile label="Stargaze: sky and constellations" caption="Sky" glyph={<StarIcon />} size={size} accent={accent} accentRgb={accentRgb}
        active={skyActive} pressed={skyActive}
        className={pulse ? 'sky-toggle-blink' : undefined}
        glyphClass={skyActive ? 'orrery-twinkle' : undefined}
        onClick={() => onAction('toggleSky')} />
      <Tile label={tourActive ? 'Stop ambient tour' : 'Start ambient tour'} caption={tourActive ? 'Stop' : 'Tour'} glyph={<TourIcon />} size={size}
        accent={accent} accentRgb={accentRgb} active={tourActive} pressed={tourActive}
        glyphClass={tourActive ? 'orrery-twinkle' : undefined}
        onClick={() => onAction('autotour')} />
      <Tile label="Hide controls" caption="Hide" glyph={<HideIcon />} size={size} accent={accent} accentRgb={accentRgb}
        onClick={() => setVisible(false)} />
      </>}
    </nav>
  );
}
