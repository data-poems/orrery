/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

interface Shower {
  code: string;
  solarLonPeak: number;
  solarLonStart: number;
  solarLonEnd: number;
  parent: string;
  windowEstimated?: boolean;
}

const showers: Shower[] = JSON.parse(
  readFileSync(resolve(__dirname, '../../public/data/meteor-showers.json'), 'utf-8'),
);
const byCode = (code: string) => showers.find(s => s.code === code)!;

function contains(s: Shower, lon: number): boolean {
  return s.solarLonStart <= s.solarLonEnd
    ? lon >= s.solarLonStart && lon <= s.solarLonEnd
    : lon >= s.solarLonStart || lon <= s.solarLonEnd;
}

describe('meteor shower activity windows', () => {
  it('keeps all 113 showers', () => {
    expect(showers).toHaveLength(113);
  });

  it('marks every peak ± 5° window as an estimate', () => {
    // gamma-Ursae Minorids are left out: the IAU list itself gives 294–304°.
    const invented = showers.filter(s => s.code !== 'GUM'
      && Math.abs(s.solarLonStart - (s.solarLonPeak - 5)) < 1e-6
      && Math.abs(s.solarLonEnd - (s.solarLonPeak + 5)) < 1e-6);
    expect(invented.filter(s => !s.windowEstimated).map(s => s.code)).toEqual([]);
    expect(showers.filter(s => s.windowEstimated).map(s => s.code)).toEqual(['DRA']);
  });

  it('gives every shower a window with some width that contains its peak', () => {
    // The IAU list's own windows for these two do not hold their peaks.
    const asPublished = ['PHO', 'EVI'];
    for (const s of showers) {
      expect(s.solarLonStart, s.code).not.toBe(s.solarLonEnd);
      if (!asPublished.includes(s.code)) {
        expect(contains(s, s.solarLonPeak), s.code).toBe(true);
      }
    }
  });

  // Windows as published in the IAU Meteor Data Center list of established
  // showers (file of 2026-12-23): the first solution whose window holds the peak.
  it.each([
    ['GEM', 244, 267],
    ['PER', 134, 142],
    ['LYR', 31.4, 33.4],
    ['ETA', 35, 59],
    ['ORI', 198, 221],
    ['QUA', 279, 285],
    ['URS', 257, 282.7],
    ['STA', 172, 218],
    ['NTA', 207, 235],
  ])('%s is active from %f° to %f°', (code, start, end) => {
    expect(byCode(code).solarLonStart).toBe(start);
    expect(byCode(code).solarLonEnd).toBe(end);
  });

  it.each([
    ['GEM', 'Phaethon'],
    ['LYR', 'Thatcher'],
    ['URS', '8P/Tuttle'],
    ['DRA', '21P/Giacobini-Zinner'],
  ])('%s names its parent body', (code, parent) => {
    expect(byCode(code).parent).toContain(parent);
  });
});
