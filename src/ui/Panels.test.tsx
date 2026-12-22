// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Panels, { type PanelProps } from './Panels';

const props: PanelProps = {
  moon: { name: 'New Moon', ill: 0 }, solarWind: null, selPlanet: null,
  neoStatus: 'loaded', selNeo: null, setSelNeo: vi.fn(), showNeo: false,
  selConstellation: null, setSelConstellation: vi.fn(), selAsterism: null, setSelAsterism: vi.fn(),
  cinematic: false, tourChrome: false, navStack: ['Solar System'], onZoomOut: vi.fn(),
  selMoonIdx: null, cameraDistance: 1, selComet: null, setSelComet: vi.fn(),
  selMeteor: null, setSelMeteor: vi.fn(), selSun: false, selSpacecraft: null, setSelSpacecraft: vi.fn(),
  selNearStar: null, setSelNearStar: vi.fn(), selGalaxy: null, setSelGalaxy: vi.fn(),
  currentAreaLabel: '', hudVisible: true,
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => vi.unstubAllGlobals());

it('announces selected sky patterns by name', () => {
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<Panels {...props} selConstellation="Ori" />);
  expect(host.querySelector('[role="status"].sr-only')?.textContent).toContain('Selected constellation Orion.');
  host.innerHTML = renderToStaticMarkup(<Panels {...props} selAsterism="Big Dipper" />);
  expect(host.querySelector('[role="status"].sr-only')?.textContent).toContain('Selected asterism Big Dipper.');
});

it('keeps focus on an About link across clock updates and restores it on close', async () => {
  const opener = document.createElement('button');
  const host = document.createElement('div');
  document.body.append(opener, host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<Panels {...props} />));
    opener.focus();
    await act(async () => { window.dispatchEvent(new CustomEvent('orrery:open-info')); });
    const link = host.querySelector<HTMLAnchorElement>('[role="dialog"] a[href]')!;
    link.focus();
    await act(async () => root.render(<Panels {...props} moon={{ name: 'New Moon', ill: 1 }} />));
    expect(document.activeElement).toBe(link);
    await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(document.activeElement).toBe(opener);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    opener.remove();
  }
});
