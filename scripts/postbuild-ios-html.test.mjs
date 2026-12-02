import { describe, it, expect } from 'vitest';

const FONT_PRECONNECT = /\n\s*<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/g;
const FONT_STYLESHEET = /\n\s*<link href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]+" rel="stylesheet">/g;

const PAGEVIEW_COUNTER = /\n\s*<!-- GoatCounter:[\s\S]*?<!-- \/GoatCounter -->/g;

function stripFonts(html) {
  return html
    .replace(FONT_PRECONNECT, '')
    .replace(/\n\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>/g, '')
    .replace(FONT_STYLESHEET, '')
    .replace(PAGEVIEW_COUNTER, '');
}

describe('postbuild-ios-html font strip', () => {
  it('removes Google Fonts links from sample HTML', () => {
    const sample = `<html><head>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond" rel="stylesheet">
</head></html>`;
    const out = stripFonts(sample);
    expect(out).not.toMatch(/fonts\.googleapis/);
    expect(out).not.toMatch(/fonts\.gstatic/);
  });
});

describe('postbuild-ios-html page-view counter strip', () => {
  it('removes the website GoatCounter block from the app copy of index.html', async () => {
    const { readFile } = await import('node:fs/promises');
    const source = await readFile(new URL('../index.html', import.meta.url), 'utf-8');
    expect(source).toMatch(/stats\.dr\.eamer\.dev\/count\.js/);
    const out = stripFonts(source);
    expect(out).not.toMatch(/goatcounter|stats\.dr\.eamer\.dev/i);
    expect(out).toMatch(/<script type="module" src="\/src\/main\.tsx"><\/script>\n  <\/body>/);
  });
});
