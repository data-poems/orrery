/**
 * Parse the IAU Meteor Data Center list of established showers into JSON.
 *
 * Format: pipe-delimited with quoted fields. A shower has several records, one
 * per published solution.
 *
 * The radiant, peak and speed come from the primary record (AdNo "000"), or the
 * first record when there is none. The primary record often has no activity
 * window, so the window is the first published one that contains the peak. A
 * shower with no such window gets peak ± 5° and `windowEstimated: true`, so the
 * app can say the window is a guess. A blank parent body is filled from the
 * first record that names one without a question mark.
 *
 * Usage: tsx scripts/prebake-meteors.ts [path to the MDC file] [output path]
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const INPUT = process.argv[2]
  ?? resolve(process.env.HOME!, 'data/celestial/meteors/established_showers.txt');
const OUTPUT = process.argv[3]
  ?? resolve(import.meta.dirname, '..', 'public/data/meteor-showers.json');

interface MeteorShower {
  iauNo: number;
  code: string;
  name: string;
  ra: number;       // right ascension of radiant (deg)
  dec: number;      // declination of radiant (deg)
  solarLonPeak: number;  // solar longitude at peak (deg, J2000)
  solarLonStart: number; // solar longitude at start (deg, J2000)
  solarLonEnd: number;   // solar longitude at end (deg, J2000)
  vg: number;       // geocentric velocity (km/s)
  parent: string;   // parent body
  windowEstimated?: boolean; // true when no published window contains the peak
}

interface Solution {
  adNo: string;
  start: number;
  end: number;
  parent: string;
}

function parseField(s: string): string {
  return s.replace(/^"|"$/g, '').trim();
}

function parseNum(s: string): number {
  const cleaned = parseField(s);
  const val = parseFloat(cleaned);
  return isNaN(val) ? 0 : val;
}

const raw = readFileSync(INPUT, 'latin1');
const lines = raw.split('\n');

// Find data lines (start with a quote)
const dataLines = lines.filter(l => l.startsWith('"'));

console.log(`Found ${dataLines.length} data lines`);

/** True when `lon` lies in the window, which may wrap through 360°. */
function contains(start: number, end: number, lon: number): boolean {
  return start <= end ? lon >= start && lon <= end : lon >= start || lon <= end;
}

// Group by IAU number, keep primary record (AdNo = "000" or first)
const showerMap = new Map<number, MeteorShower>();
const solutions = new Map<number, Solution[]>();

for (const line of dataLines) {
  const fields = line.split('|');
  if (fields.length < 20) continue;

  const iauNo = parseInt(parseField(fields[1]));
  const adNo = parseField(fields[2]);
  const code = parseField(fields[3]);
  const name = parseField(fields[6]);
  const solarLonStart = parseNum(fields[8]);
  const solarLonEnd = parseNum(fields[9]);
  const solarLonPeak = parseNum(fields[10]);
  const ra = parseNum(fields[11]);
  const dec = parseNum(fields[12]);
  const vg = parseNum(fields[15]);
  const parent = fields.length > 31 ? parseField(fields[31]) : '';

  if (isNaN(iauNo) || iauNo === 0) continue;

  if (!solutions.has(iauNo)) solutions.set(iauNo, []);
  solutions.get(iauNo)!.push({ adNo, start: solarLonStart, end: solarLonEnd, parent });

  if (ra === 0 && dec === 0) continue; // Skip entries without radiant data

  const shower: MeteorShower = {
    iauNo,
    code,
    name: name.replace(/\s+/g, ' ').trim(),
    ra,
    dec,
    solarLonPeak,
    solarLonStart,
    solarLonEnd,
    vg,
    parent,
  };

  const existing = showerMap.get(iauNo);
  if (!existing) {
    showerMap.set(iauNo, shower);
  } else if (adNo === '000') {
    // Primary record overrides
    showerMap.set(iauNo, shower);
  }
}

for (const shower of showerMap.values()) {
  const others = (solutions.get(shower.iauNo) ?? [])
    .slice()
    .sort((a, b) => a.adNo.localeCompare(b.adNo));

  const hasWindow = shower.solarLonStart > 0 && shower.solarLonEnd > 0
    && shower.solarLonStart !== shower.solarLonEnd;
  if (!hasWindow) {
    const published = others.find(o =>
      o.start > 0 && o.end > 0 && o.start !== o.end
      && contains(o.start, o.end, shower.solarLonPeak));
    if (published) {
      shower.solarLonStart = published.start;
      shower.solarLonEnd = published.end;
    } else {
      shower.solarLonStart = shower.solarLonPeak - 5;
      shower.solarLonEnd = shower.solarLonPeak + 5;
      shower.windowEstimated = true;
    }
  }

  if (!shower.parent) {
    shower.parent = others.find(o => o.parent && !o.parent.includes('?'))?.parent ?? '';
  }
}

const result = Array.from(showerMap.values())
  .filter(s => s.solarLonPeak > 0) // Must have valid peak
  .sort((a, b) => a.solarLonPeak - b.solarLonPeak);

console.log(`Extracted ${result.length} unique meteor showers`);
console.log(`${result.filter(s => s.windowEstimated).length} have an estimated window`);

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, JSON.stringify(result, null, 2));
console.log(`Wrote ${OUTPUT}`);
