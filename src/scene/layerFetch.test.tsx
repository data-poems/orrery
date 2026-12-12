// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { RealAsteroidBelt } from './Asteroids';
import { CometField } from './Comets';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('layer data loading', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fetches once while a layer stays visible, although Scene passes a new onLoad each render', async () => {
    // Never resolves, so no layer reaches its three.js output in this DOM test.
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal('fetch', fetchMock);
    const root = createRoot(document.createElement('div'));
    for (let i = 0; i < 5; i++) {
      await act(async () => {
        root.render(
          <>
            <RealAsteroidBelt jd={2461330 + i} visible onLoad={() => {}} />
            <CometField jd={2461330 + i} visible selComet={null} setSelComet={() => {}} onLoad={() => {}} />
          </>,
        );
      });
    }
    // One request per layer: asteroid belt, comets.
    expect(fetchMock).toHaveBeenCalledTimes(2);
    act(() => root.unmount());
  });

  it('populates a replacement belt mesh even when the clock is paused', async () => {
    const belt = [{ a: 2.5, e: 0, i: 0, om: 0, w: 0, ma: 0, epoch: 2451545, H: 12 }];
    vi.stubGlobal('fetch', vi.fn(async () => ({ json: async () => belt })));
    const root = createRoot(document.createElement('div'));
    const setMatrixAt = vi.fn();
    const create = document.createElement.bind(document);
    const elements = vi.spyOn(document, 'createElement').mockImplementation(tag => {
      if (tag === 'instancedMesh') return Object.assign(create('div'), { setMatrixAt, instanceMatrix: {} });
      return create(tag);
    });
    try {
      const render = (visible: boolean) => act(async () => {
        root.render(<RealAsteroidBelt jd={2451545} visible={visible} />);
      });
      await render(true);
      expect(setMatrixAt).toHaveBeenCalledTimes(1);
      await render(false);
      await render(true);
      expect(setMatrixAt).toHaveBeenCalledTimes(2);
      expect(setMatrixAt.mock.contexts[1]).not.toBe(setMatrixAt.mock.contexts[0]);
    } finally {
      act(() => root.unmount());
      elements.mockRestore();
    }
  });

  it('keeps re-reporting readiness, so a loading reset after context loss recovers', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    const onLoad = vi.fn();
    const root = createRoot(document.createElement('div'));
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        root.render(<RealAsteroidBelt jd={2461330} visible={false} onLoad={() => onLoad()} />);
      });
    }
    expect(onLoad).toHaveBeenCalledTimes(3);
    act(() => root.unmount());
  });
});
