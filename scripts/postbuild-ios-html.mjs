/**
 * Post-build: keep the app bundles self-contained by swapping the remote font
 * stylesheet in the Capacitor copy of index.html for the copy in app-fonts/.
 * Used by build:ios and build:android. Both app builds drop the website's GoatCounter block too: the
 * apps count nothing.
 */
import { cp, readFile, writeFile } from 'node:fs/promises';

const INDEX = 'dist/index.html';

let html = await readFile(INDEX, 'utf-8');
html = html
  .replace(/\n\s*<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/g, '')
  .replace(/\n\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>/g, '')
  .replace(/\n\s*<link href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]+" rel="stylesheet">/g,
    '\n    <link href="./fonts/fonts.css" rel="stylesheet">')
  .replace(/\n\s*<!-- GoatCounter:[\s\S]*?<!-- \/GoatCounter -->/g, '');

if (/goatcounter|stats\.dr\.eamer\.dev/i.test(html)) {
  throw new Error('postbuild-ios-html: the app copy of index.html still loads the page-view counter');
}

if (html.includes('fonts.googleapis.com') || !html.includes('./fonts/fonts.css')) {
  throw new Error('postbuild-ios-html: the app copy of index.html does not use the bundled font');
}

await cp('app-fonts', 'dist/fonts', { recursive: true });
await writeFile(INDEX, html);
console.log('  app index.html uses the bundled font and has no page-view counter');
