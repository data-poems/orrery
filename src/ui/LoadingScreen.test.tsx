// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import LoadingScreen from './LoadingScreen';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('offers a page reload, the only thing that fetches again, once loading stalls', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const host = document.createElement('div');
  const root = createRoot(host);
  await act(async () => root.render(<LoadingScreen ready={false} loadingTasks={{ stars: false }} />));
  expect(host.querySelector('button')).toBeNull();
  await act(async () => { vi.advanceTimersByTime(15_001); });
  expect(host.querySelector('button')!.textContent).toBe('Reload page');
  await act(async () => root.unmount());
});
