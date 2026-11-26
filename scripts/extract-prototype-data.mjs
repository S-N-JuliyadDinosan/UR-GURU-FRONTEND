import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import vm from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const sourcePath = resolve(root, '..', 'PROTOTYPE', 'MergedScreens2.html');
const source = await readFile(sourcePath, 'utf8');
const start = source.indexOf('const DATA=');
const end = source.indexOf('const $=', start);
if (start < 0 || end < 0) throw new Error('Could not locate prototype screen metadata.');

const context = { DATA: undefined };
const metadataCode = source.slice(start, end).replace(/^const DATA=/, 'DATA=');
vm.runInNewContext(metadataCode, context, { timeout: 5000 });
if (!context.DATA) throw new Error('Prototype metadata did not evaluate.');

// The admin app defines modules that the merged shell's DATA never lists (e.g. Roles & Permissions).
// Add them so every page of the admin prototype is reachable from the Angular explorer.
const adminPayload = source.match(/<script type="application\/octet-stream" id="admin-html">([\s\S]*?)<\/script>/)?.[1]?.trim();
if (adminPayload) {
  const adminSource = Buffer.from(adminPayload, 'base64').toString('utf8');
  const admin = context.DATA.admin;
  for (const [json] of adminSource.matchAll(/\{"id":"[a-z-]+","name":"[^"]+","group":"[^"]+","icon":"[^"]*","desc":"[^"]*"[^{}]*\}/g)) {
    const module = JSON.parse(json);
    if (admin.screens.some((screen) => screen.id === module.id)) continue;
    let journey = admin.journeys.find((j) => j.name === module.group);
    if (!journey) {
      journey = { id: `AD-${String(admin.journeys.length + 1).padStart(2, '0')}`, name: module.group, steps: [] };
      admin.journeys.push(journey);
    }
    journey.steps.push({ id: module.id, action: module.name, screens: [module.id], behavior: module.desc });
    admin.screens.push({ id: module.id, name: module.name, desc: module.desc, module: module.group, journeys: [journey.id] });
    console.log(`Added admin module missing from the shell metadata: ${module.id} (${module.name})`);
  }
}

// The Angular app is the admin workspace only.
const output = JSON.stringify({ admin: context.DATA.admin });
// Served by both apps (see the assets entry in angular.json).
const outputPath = resolve(root, 'libs', 'shared-ui', 'src', 'prototype', 'generated', 'prototype-data.json');
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, output, 'utf8');

console.log(`Generated Angular prototype data (admin: ${context.DATA.admin.screens.length} screens).`);
