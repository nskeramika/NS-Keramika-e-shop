import { cp, rm } from 'node:fs/promises';
import path from 'node:path';

// Astro Cloudflare adapter vytvoří worker v dist/_worker.js a statické soubory v dist/.
// Pro Cloudflare Workers Builds přesuneme worker mimo statické assety, aby se
// zdrojový kód serveru nedával veřejně k dispozici jako statický soubor.
const root = process.cwd();
const source = path.join(root, 'dist', '_worker.js');
const target = path.join(root, 'worker');

await rm(target, { recursive: true, force: true });
await cp(source, target, { recursive: true });
await rm(source, { recursive: true, force: true });

console.log('Worker připraven v worker/ (statické assety zůstávají v dist/).');
