// @vitest-environment jsdom
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { CometDef } from '../data/comets';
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

// Periods from JPL's small-body database: 33, 64 and 134 years. Under 200 is periodic.
it.each(['C/2025 A3', 'C/2013 C2', 'C/2012 Q1'])('%s is not called long-period', (name) => {
  const comets = JSON.parse(readFileSync('public/data/comets.json', 'utf8')) as CometDef[];
  const comet = comets.find(c => c.name.startsWith(name))!;
  const html = renderToStaticMarkup(<Panels {...props} selComet={comet} />);
  expect(html).toContain('Periodic comet');
  expect(html).not.toContain('Long-period');
});

it('still calls a near-parabolic comet long-period', () => {
  const comets = JSON.parse(readFileSync('public/data/comets.json', 'utf8')) as CometDef[];
  const comet = comets.find(c => c.name.startsWith('C/2019 L3'))!;
  expect(renderToStaticMarkup(<Panels {...props} selComet={comet} />)).toContain('Long-period comet');
});

it('the Sun card gives the nominal IAU temperature and the current mass', () => {
  const html = renderToStaticMarkup(<Panels {...props} selSun />);
  expect(html).toContain('5,772 K');      // IAU 2015 Resolution B3; NASA Sun fact sheet
  expect(html).toContain('1.988e30 kg');  // JPL GM of the Sun divided by G
});

it('says the near-Earth object layer is loading until the feed answers', () => {
  const loading = renderToStaticMarkup(<Panels {...props} showNeo neoStatus="loading" />);
  expect(loading).toContain('Loading near-Earth objects');
  expect(renderToStaticMarkup(<Panels {...props} showNeo neoStatus="loaded" />)).not.toContain('near-Earth object');
  expect(renderToStaticMarkup(<Panels {...props} neoStatus="loading" />)).not.toContain('Loading near-Earth objects');
});
