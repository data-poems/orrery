/**
 * Post-build: keep the iOS bundle self-contained by removing remote font
 * hints/stylesheet requests from the Capacitor copy of index.html. Also used by
 * build:android. Both app builds drop the website's GoatCounter block too: the
 * apps count nothing.
 */
import { readFile, writeFile } from 'node:fs/promises';

const INDEX = 'dist/index.html';

let html = await readFile(INDEX, 'utf-8');
html = html
  .replace(/\n\s*<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/g, '')
  .replace(/\n\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>/g, '')
  .replace(/\n\s*<link href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]+" rel="stylesheet">/g, '')
  .replace(/\n\s*<!-- GoatCounter:[\s\S]*?<!-- \/GoatCounter -->/g, '');

if (/goatcounter|stats\.dr\.eamer\.dev/i.test(html)) {
  throw new Error('postbuild-ios-html: the app copy of index.html still loads the page-view counter');
}

await writeFile(INDEX, html);
console.log('  app index.html stripped of remote font requests and the page-view counter');
