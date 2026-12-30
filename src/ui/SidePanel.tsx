/*
 * SidePanel — the full controls as a slide-in panel from the right edge.
 *
 * Opened by the bottom strip's Explore tile (or the `m` key) via the
 * `orrery:toggle-controls` window event. A light backdrop closes on click-out;
 * Escape closes and restores focus. The common controls (zoom, sky, tour) live
 * on the BottomCluster; this panel holds the rest: where to go (scale views,
 * a random destination, the opening tour), what to show (sky and layers), and
 * About.
 *
 * Laid out to fit a phone screen without scrolling: outlined buttons in
 * wrapping rows, five across for the views and two across for the rest.
 */
import { hideBackgroundFromAssistiveTech } from '../lib/modalBackground';
import { useEffect } from 'react';
import { PREFERS_REDUCED_MOTION } from '../lib/motion';
import { CloseIcon } from './icons';
import { isTouchPrimary } from './styles';

export interface SidePanelProps {
  accent: string;
  onAction: (action: string, arg?: string) => void;
  layerState: Record<string, boolean>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const VIEW_PRESETS = ['Inner', 'System', 'Outer', 'Kuiper', 'Oort'] as const;
const LAYERS: ReadonlyArray<{ label: string; arg: string }> = [
  { label: 'Near-Earth objects', arg: 'neo' },
  { label: 'Dwarf planets', arg: 'dwarf' },
  { label: 'Asteroid belt', arg: 'asteroidBelt' },
  { label: 'Comets', arg: 'comets' },
  { label: 'Meteor showers', arg: 'meteors' },
  { label: 'Deep space', arg: 'deepSpace' },
  { label: 'Asterisms', arg: 'asterisms' },
];


// Inline monochrome glyphs (currentColor). Text arrows and triangles such as
// U+2197 and U+25B6 can turn into color emoji on some phones.
function ArrowUpRightIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="7" y1="17" x2="17" y2="7" />
      <polyline points="8 7 17 7 17 16" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 4.5v15a.5.5 0 0 0 .77.42l11.5-7.5a.5.5 0 0 0 0-.84L7.77 4.08A.5.5 0 0 0 7 4.5z" />
    </svg>
  );
}

export default function SidePanel({ accent, onAction, layerState, open, onOpenChange }: SidePanelProps) {

  // Open/close via the shared window event (Explore tile, m key).
  useEffect(() => {
    const onToggle = () => onOpenChange(!open);
    const onOpen = () => onOpenChange(true);
    window.addEventListener('orrery:toggle-controls', onToggle);
    window.addEventListener('orrery:open-controls', onOpen);
    return () => {
      window.removeEventListener('orrery:toggle-controls', onToggle);
      window.removeEventListener('orrery:open-controls', onOpen);
    };
  }, [onOpenChange, open]);

  // While open: focus into the panel, trap Tab, close on Escape, restore focus.
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const root = document.getElementById('orrery-controls-panel');
    const focusables = () => root
      ? Array.from(root.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      : [];
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onOpenChange(false); return; }
      if (e.key !== 'Tab') return;
      const f = focusables();
      if (f.length === 0) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const restoreBackground = hideBackgroundFromAssistiveTech(root);
    return () => {
      document.removeEventListener('keydown', onKey);
      restoreBackground();
      prev?.focus?.();
    };
  }, [onOpenChange, open]);

  const heading: React.CSSProperties = {
    color: 'rgba(255,255,255,0.58)', fontSize: 10, letterSpacing: 2, fontWeight: 400,
    textTransform: 'uppercase', margin: '16px 0 6px',
  };
  // Every control in the panel is one of these: an outlined button at least
  // 48 tall with no fixed height, so enlarged text grows it. They sit in
  // wrapping rows, two or five across, and fall to one a row when text is
  // large enough to need it.
  const wrapRow: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 6 };
  const button = (active: boolean, basis: string): React.CSSProperties => ({
    display: 'flex', alignItems: 'center', gap: 8, minHeight: 48, minWidth: 48, maxWidth: '100%',
    flex: `1 1 ${basis}`, padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
    fontFamily: 'inherit', fontSize: 14, lineHeight: 1.25, letterSpacing: 0.3, textAlign: 'left',
    overflowWrap: 'anywhere',
    background: active ? `color-mix(in srgb, ${accent} 12%, transparent)` : 'transparent',
    border: `1px solid ${active ? accent : 'rgba(255,255,255,0.16)'}`,
    color: active ? accent : 'rgba(255,255,255,0.85)',
    transition: PREFERS_REDUCED_MOTION ? 'none' : 'color 0.18s, border-color 0.18s, background 0.18s',
  });
  const half = 'calc(50% - 3px)';
  const glyphCell: React.CSSProperties = { width: 16, flexShrink: 0, display: 'grid', placeItems: 'center' };
  const labelCell: React.CSSProperties = { flex: 1, minWidth: 0 };
  // On/off mark: a filled or open dot, so state does not rest on color alone.
  const mark = (on: boolean): React.CSSProperties => ({
    width: 8, height: 8, flexShrink: 0, borderRadius: '50%', boxSizing: 'border-box',
    background: on ? 'currentColor' : 'transparent', border: '1.5px solid currentColor', opacity: on ? 1 : 0.55,
  });

  const act = (a: string, arg?: string, close = false) => { onAction(a, arg); if (close) onOpenChange(false); };
  const toggles: ReadonlyArray<{ label: string; on: boolean; run: () => void }> = [
    { label: 'Sky and constellations', on: !!layerState.sky, run: () => act('toggleSky') },
    ...LAYERS.map(l => ({ label: l.label, on: !!layerState[l.arg], run: () => act('layer', l.arg) })),
  ];

  return (
    <>
      {open && (
        <div
          onClick={() => onOpenChange(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 45, background: 'rgba(2,3,8,0.35)' }}
        />
      )}

      <aside
        id="orrery-controls-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Controls"
        aria-hidden={!open}
        inert={!open}
        onClick={(e) => e.stopPropagation()}
        style={{
          // As tall as its contents, not the screen: the scene stays visible
          // below it. Scrolls only if large text makes it taller than the window.
          position: 'fixed', top: 0, right: 0, maxHeight: '100dvh', boxSizing: 'border-box', zIndex: 46,
          borderBottom: '1px solid rgba(255,255,255,0.12)', borderBottomLeftRadius: 14,
          // The side inset (a phone held sideways, an iPhone Duo's status area)
          // is added to the width, not taken out of it: the buttons need 320.
          width: 'min(88vw, 320px + env(safe-area-inset-right,0px))',
          padding: '10px 14px calc(env(safe-area-inset-bottom,0px) + 14px)',
          paddingTop: 'calc(env(safe-area-inset-top,0px) + 10px)',
          paddingRight: 'calc(14px + env(safe-area-inset-right,0px))',
          background: 'rgba(8,11,22,0.92)', borderLeft: '1px solid rgba(255,255,255,0.12)',
          backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
          overflowY: 'auto',
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: PREFERS_REDUCED_MOTION ? 'none' : 'transform 0.32s cubic-bezier(0.22,1,0.36,1)',
          fontFamily: "'Cormorant Garamond','Garamond','Georgia',serif",
          color: '#eaf0ff',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ minWidth: 0, overflowWrap: 'anywhere', fontSize: 18, letterSpacing: 2, textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)' }}>Explore</span>
          <button type="button" aria-label="Close controls" onClick={() => onOpenChange(false)}
            style={{
              width: 48, height: 48, flexShrink: 0, borderRadius: 8, cursor: 'pointer', display: 'grid', placeItems: 'center',
              background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.7)',
              fontFamily: 'inherit', fontSize: 22,
            }}>
            <CloseIcon />
          </button>
        </div>

        <h3 style={{ ...heading, marginTop: 4 }}>Go to</h3>
        <div style={wrapRow}>
          {VIEW_PRESETS.map(p => (
            <button key={p} type="button" onClick={() => act('preset', p, true)}
              style={{ ...button(false, '48px'), justifyContent: 'center', textAlign: 'center', padding: '8px 4px', fontSize: 13 }}>{p}</button>
          ))}
        </div>
        <div style={{ ...wrapRow, marginTop: 6 }}>
          <button type="button" style={button(false, half)} onClick={() => act('dice', undefined, true)}>
            <span aria-hidden="true" style={glyphCell}><ArrowUpRightIcon /></span>
            <span style={labelCell}>Random destination</span>
          </button>
          <button type="button" style={button(false, half)} onClick={() => act('tour', undefined, true)}>
            <span aria-hidden="true" style={glyphCell}><PlayIcon /></span>
            <span style={labelCell}>Replay cinematic tour</span>
          </button>
        </div>

        <h3 style={heading}>Show</h3>
        <div style={wrapRow}>
          {toggles.map(t => (
            <button key={t.label} type="button" style={button(t.on, half)} onClick={t.run} aria-pressed={t.on}>
              <span style={labelCell}>{t.label}</span>
              <span aria-hidden="true" style={mark(t.on)} />
            </button>
          ))}
        </div>

        <h3 style={heading}>About</h3>
        <div style={wrapRow}>
          <button type="button" style={button(false, half)} onClick={() => act('info', undefined, true)}>
            <span style={labelCell}>About and data sources</span>
          </button>
          {/* Not offered where the main pointer is a finger: no keyboard. */}
          {!isTouchPrimary() && (
            <button type="button" style={button(false, half)} onClick={() => act('shortcuts', undefined, true)}>
              <span style={labelCell}>Keyboard shortcuts</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
