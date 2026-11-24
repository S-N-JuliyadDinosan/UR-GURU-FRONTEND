import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const workspace=read('angular.json'); const pkg=read('package.json');
assert.deepEqual(Object.keys(workspace.projects).sort(),['admin','web']);
for(const [name,p] of Object.entries(workspace.projects)){
 const o=p.architect.build.options;
 for(const file of [o.index,o.browser,o.tsConfig,...o.styles,...o.assets.map(a=>a.input)]) assert.ok(existsSync(file),`${name}: missing ${file}`);
 for(const fr of p.architect.build.configurations.production.fileReplacements) {assert.ok(existsSync(fr.replace));assert.ok(existsSync(fr.with)); assert.match(readFileSync(fr.with,'utf8'),/previewEnabled: false/);}
 assert.ok(pkg.scripts[`start:${name}`]);
}
console.log('Workspace structure and production preview settings OK');
