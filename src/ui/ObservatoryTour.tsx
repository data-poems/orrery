/*
 * Observatory opening tour: captions and the one small button that skips,
 * steps or replays it. This component says which constellation is up next
 * and when its caption shows; the camera controller makes the slow pan.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  OBSERVATORY_TOUR_LEAD,
  OBSERVATORY_TOUR_LEAD_MS,
  OBSERVATORY_TOUR_STOPS,
  OBSERVATORY_TOUR_GLIDE_MS,
  OBSERVATORY_TOUR_HOLD_MS,
  claimObservatoryTour,
} from '../lib/observatoryTour';

interface ObservatoryTourProps {
  /** The sky has loaded and the camera stands at Earth. */
  ready: boolean;
  reducedMotion: boolean;
  /** Something else is on screen (an info card): hide the idle Tour button. */
  quiet: boolean;
  /** Aim at a constellation, or clear the aim with null. */
  onStop: (id: string | null) => void;
  onActiveChange: (active: boolean) => void;
}

const LEAD = -1;

function tourStorage(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

export default function ObservatoryTour({ ready, reducedMotion, quiet, onStop, onActiveChange }: ObservatoryTourProps) {
  // null: not playing. LEAD: the opening line. 0 and up: a stop.
  const [step, setStep] = useState<number | null>(null);
  const [manual, setManual] = useState(false);
  // The stop whose pan has ended, so its caption can show.
  const [arrivedStep, setArrivedStep] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const autoTried = useRef(false);
  const active = step !== null;
  const last = OBSERVATORY_TOUR_STOPS.length - 1;

  const end = useCallback(() => {
    setStep(null);
    onStop(null);
  }, [onStop]);

  const start = useCallback((stepByStep: boolean) => {
    setManual(stepByStep);
    setArrivedStep(null);
    setStep(stepByStep ? 0 : LEAD);
  }, []);

  // One automatic play, a moment after the sky settles.
  useEffect(() => {
    if (!ready || autoTried.current) return;
    autoTried.current = true;
    if (!claimObservatoryTour(tourStorage(), { prefersReducedMotion: reducedMotion, search: window.location.search })) return;
    const id = window.setTimeout(() => start(false), 900);
    return () => window.clearTimeout(id);
  }, [ready, reducedMotion, start]);

  useEffect(() => { onActiveChange(active); }, [active, onActiveChange]);

  // Each stop aims the camera; the automatic tour moves on by itself. A stop
  // with a constellation is a slow pan first, then its caption; under reduced
  // motion (stepped by hand) the camera is placed and the caption shows at once.
  useEffect(() => {
    if (step === null) return;
    const aim = step >= 0 ? OBSERVATORY_TOUR_STOPS[step].id : null;
    const glideMs = aim && !manual ? OBSERVATORY_TOUR_GLIDE_MS : 0;
    // On the last stop the camera stays where the tour left it.
    if (aim) onStop(aim);
    if (manual) return;
    const arrive = glideMs ? window.setTimeout(() => setArrivedStep(step), glideMs) : 0;
    const next = window.setTimeout(() => {
      if (step >= last) end();
      else setStep(step + 1);
    }, step === LEAD ? OBSERVATORY_TOUR_LEAD_MS : glideMs + OBSERVATORY_TOUR_HOLD_MS + (aim ? 0 : 600));
    return () => { window.clearTimeout(arrive); window.clearTimeout(next); };
  }, [step, manual, last, end, onStop]);

  // Any touch, drag, scroll or key hands the sky back.
  useEffect(() => {
    if (!active) return;
    const stop = (event: Event) => {
      if (rootRef.current && event.target instanceof Node && rootRef.current.contains(event.target)) return;
      if (event instanceof KeyboardEvent && (event.key === 'Tab' || event.key === 'Shift')) return;
      end();
    };
    window.addEventListener('pointerdown', stop, true);
    window.addEventListener('wheel', stop, { capture: true, passive: true });
    window.addEventListener('keydown', stop, true);
    return () => {
      window.removeEventListener('pointerdown', stop, true);
      window.removeEventListener('wheel', stop, true);
      window.removeEventListener('keydown', stop, true);
    };
  }, [active, end]);

  const stop = step !== null && step >= 0 ? OBSERVATORY_TOUR_STOPS[step] : null;
  const arrived = manual || !stop?.id || arrivedStep === step;
  const title = step === LEAD ? OBSERVATORY_TOUR_LEAD : stop?.title ?? '';
  const line = stop?.line ?? '';
  const buttonLabel = !active ? 'Tour' : !manual ? 'Skip tour' : step === last ? 'End tour' : 'Next';
  const fade = reducedMotion ? undefined : 'orrery-fade-in 0.7s ease both';
  if (!ready || (!active && quiet)) return null;

  return (
    <div ref={rootRef}>
      <div className="sr-only" role="status" aria-live="polite">
        {active ? (line ? `${title}: ${line}.` : `${title}.`) : ''}
      </div>
      {active && arrived && (
        <div
          key={step}
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '50%',
            ...(step === LEAD
              ? { top: '50%', transform: 'translate(-50%, -50%)' }
              : { bottom: 'calc(env(safe-area-inset-bottom, 0px) + 66px)', transform: 'translateX(-50%)' }),
            zIndex: 25,
            width: 'max-content',
            maxWidth: 'calc(100vw - 32px)',
            textAlign: 'center',
            pointerEvents: 'none',
            fontFamily: 'inherit',
            textShadow: '0 0 6px #000, 0 0 14px #000, 0 0 22px #000',
            animation: fade,
          }}
        >
          <div style={{
            color: '#fff', fontSize: step === LEAD ? 18 : 16, fontWeight: 600, lineHeight: 1.5,
            letterSpacing: '0.26em', textIndent: '0.26em', textTransform: 'uppercase',
          }}>
            {title}
          </div>
          {line && (
            <div style={{ color: 'rgba(255,255,255,0.82)', fontSize: 19, fontStyle: 'italic', lineHeight: 1.25, marginTop: 4 }}>
              {line}
            </div>
          )}
        </div>
      )}
      <button
        type="button"
        className="observatory-tour-button"
        onClick={() => {
          if (!active) start(reducedMotion);
          else if (!manual || step === last) end();
          else setStep((step ?? 0) + 1);
        }}
        style={{
          position: 'fixed',
          left: '50%',
          transform: 'translateX(-50%)',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)',
          zIndex: 25,
          minHeight: 48,
          minWidth: 96,
          padding: '6px 16px',
          border: 0,
          background: 'none',
          color: active ? 'rgba(255,255,255,0.82)' : 'rgba(255,255,255,0.5)',
          cursor: 'pointer',
          fontFamily: 'inherit',
          fontSize: 16,
          fontStyle: 'italic',
          letterSpacing: '0.06em',
          textShadow: '0 0 6px #000, 0 0 12px #000',
        }}
      >
        {buttonLabel}
      </button>
    </div>
  );
}
