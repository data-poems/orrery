/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { OBSERVATORY_TOUR_STOPS } from '../lib/observatoryTour';

const root = resolve(__dirname, '../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf-8');

describe('what the app says about itself', () => {
  const readme = read('README.md');

  it('does not credit the constellation figures to the IAU', () => {
    expect(readme).not.toMatch(/IAU stick figures/);
    expect(read('src/ui/Panels.tsx')).not.toMatch(/IAU \/ d3-celestial/);
  });

  it('does not list a Milky Way outline it does not draw', () => {
    expect(readme).not.toMatch(/Milky Way outline/);
  });

  it('says Uranus and Neptune have no 4K texture, while that is so', () => {
    const has4k = ['uranus', 'neptune'].every(p =>
      existsSync(resolve(root, `public/textures/${p}_4k.jpg`)));
    if (!has4k) expect(readme).toMatch(/4K on desktop.*Uranus and Neptune/);
  });

  it('names the JPL table the planet elements come from', () => {
    expect(readme).toMatch(/approx_pos\.html/);
  });

  it('does not promise a story the constellation card does not show', () => {
    expect(OBSERVATORY_TOUR_STOPS.map(s => s.line).join(' ')).not.toMatch(/story/);
  });

  it('says the near-Earth object request waits for the layer', () => {
    expect(read('src/Orrery.tsx')).toMatch(/if \(!showNeo\) return;/);
    expect(read('fastlane/metadata/android/en-US/full_description.txt'))
      .not.toMatch(/At launch[^\n]*NASA/);
  });
});
