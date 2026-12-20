// Génère public/version.json (id de build = sha git + date) avant le build.
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

let sha = 'dev';
try {
  sha = execSync('git rev-parse --short HEAD').toString().trim();
} catch {}
const version = { id: `${sha}-${new Date().toISOString()}`, builtAt: new Date().toISOString() };
writeFileSync('public/version.json', JSON.stringify(version, null, 1));
console.log('version.json:', version.id);
