/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ASTERISMS } from './asterisms';

const DEG = Math.PI / 180;
const sep = (a: number[], b: number[]) => Math.acos(Math.min(1,
  Math.sin(a[1] * DEG) * Math.sin(b[1] * DEG)
  + Math.cos(a[1] * DEG) * Math.cos(b[1] * DEG) * Math.cos((a[0] - b[0]) * DEG))) / DEG;

const catalog = (JSON.parse(readFileSync('public/data/stars.mobile.json', 'utf8')) as {
  features: { geometry: { coordinates: [number, number] }; properties: { mag: number } }[];
}).features;

describe('asterism vertices', () => {
  it.each(ASTERISMS.map(a => [a.name, a] as const))('%s: every vertex sits on a naked-eye star', (_, asterism) => {
    for (const vertex of asterism.stars) {
      const nearest = Math.min(...catalog.map(s => sep(s.geometry.coordinates, vertex)));
      expect(nearest, `[${vertex}]`).toBeLessThan(0.05);
    }
  });

  // J2000 positions from the Yale Bright Star Catalogue, for the stars that
  // were furthest from their labels.
  it.each([
    ['Winter Hexagon', 1, 68.98, 16.51],   // Aldebaran
    ['False Cross', 3, 140.53, -55.01],    // κ Vel
    ['Keystone', 0, 258.76, 36.81],        // π Her
    ['Northern Cross', 2, 296.24, 45.13],  // δ Cyg
    ['Great Square', 1, 345.94, 28.08],    // Scheat
    ['W of Cassiopeia', 0, 2.29, 59.15],   // Caph
  ] as const)('%s vertex %i is the named star', (name, index, ra, dec) => {
    const vertex = ASTERISMS.find(a => a.name === name)!.stars[index];
    expect(sep(vertex, [ra, dec])).toBeLessThan(0.05);
  });

  it('the Great Square is drawn round its four sides, not across a diagonal', () => {
    const s = ASTERISMS.find(a => a.name === 'Great Square')!.stars;
    for (let i = 0; i < 4; i++) expect(sep(s[i], s[i + 1])).toBeLessThan(18);
  });

  it('the counts shown to people match the list', () => {
    const count = `${ASTERISMS.length} asterisms`;
    expect(readFileSync('src/ui/LoadingScreen.tsx', 'utf8')).toContain(`'${count}'`);
    expect(readFileSync('scripts/postbuild-observatory-html.mjs', 'utf8').match(/\d+ asterisms/g))
      .toEqual([count, count, count]);
  });
});
