import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = dirname(fileURLToPath(import.meta.url));
const distEntry = resolve(rootDir, 'dist/src/server.js');

if (existsSync(distEntry)) {
    await import(pathToFileURL(distEntry).href);
} else {
    const { register } = await import('tsx/esm/api');
    register();
    await import(pathToFileURL(resolve(rootDir, 'src/server.ts')).href);
}
