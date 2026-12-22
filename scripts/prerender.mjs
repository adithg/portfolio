// Puts the rendered page into dist/index.html so link previews, crawlers and no-JS visitors get real content.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { render } from '../dist-ssr/entry-server.js';

const slot = '<div id="root"></div>';
const html = readFileSync('dist/index.html', 'utf8');
if (!html.includes(slot)) throw new Error('prerender: root slot not found in dist/index.html');
writeFileSync('dist/index.html', html.replace(slot, () => `<div id="root">${render()}</div>`));
rmSync('dist-ssr', { recursive: true });
console.log('prerendered dist/index.html');
