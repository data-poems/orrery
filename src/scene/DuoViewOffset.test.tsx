// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { DuoLayout } from '../lib/duoFold';
import DuoViewOffset from './DuoViewOffset';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const store = vi.hoisted(() => ({ state: null as unknown }));
vi.mock('@react-three/fiber', () => ({
  useThree: (select: (s: unknown) => unknown) => select(store.state),
}));

const OPEN = { width: 951, height: 669 };
const CLOSED = { width: 466, height: 678 };
const BOOK: DuoLayout = { kind: 'book', foldLeft: 455.5, foldRight: 495.5, width: 951 };

function setUp() {
  const camera = new THREE.PerspectiveCamera(55, OPEN.width / OPEN.height) as THREE.PerspectiveCamera & { manual?: boolean };
  const state = { camera, size: OPEN, invalidate: () => {}, get: () => store.state };
  const resize = (size: { width: number; height: number }) => {
    store.state = { ...state, size };
    // What the canvas does on a resize: it leaves a manual camera alone.
    if (!camera.manual) camera.aspect = size.width / size.height;
  };
  store.state = state;
  const root = createRoot(document.createElement('div'));
  const render = (layout: DuoLayout) => act(() => root.render(<DuoViewOffset layout={layout} />));
  return { camera, resize, render };
}

describe('DuoViewOffset', () => {
  it('centers the scene on the left page in the book pose', () => {
    const { camera, render } = setUp();
    render(BOOK);
    expect(camera.manual).toBe(true);
    expect(camera.view?.enabled).toBe(true);
  });

  // The pose and the canvas size can change in either order, or together.
  for (const order of ['together', 'size first', 'pose first'] as const) {
    it(`gives the camera the outer screen's shape when folded shut (${order})`, () => {
      const { camera, resize, render } = setUp();
      render(BOOK);
      if (order === 'pose first') render(null);
      resize(CLOSED);
      if (order === 'size first') render(BOOK);
      render(null);
      expect(camera.manual).toBe(false);
      expect(camera.view?.enabled).toBe(false);
      expect(camera.aspect).toBeCloseTo(CLOSED.width / CLOSED.height, 9);
    });
  }
});
