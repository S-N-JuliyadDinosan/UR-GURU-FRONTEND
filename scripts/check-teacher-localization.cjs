const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,'');
let errors=[];const fail=m=>errors.push(m);
function keys(value,prefix=''){return Object.entries(value).flatMap(([k,v])=>v&&typeof v==='object'&&!Array.isArray(v)?keys(v,prefix+k+'.'):[prefix+k]);}
const json={};
for(const lang of ['en','ta','si']){
 const file='apps/web/public/i18n/'+lang+'.json',source=read(file),ast=ts.parseJsonText(file,source);
 if(ast.parseDiagnostics.length)fail(file+': invalid JSON');
 function scan(n){if(ts.isObjectLiteralExpression(n)){const seen=new Set();for(const p of n.properties){const key=p.name?.text;if(seen.has(key))fail(file+': duplicate '+key);seen.add(key);}}ts.forEachChild(n,scan);}scan(ast);
 try{json[lang]=JSON.parse(source);}catch{fail(file+': invalid JSON');continue;}
 for(const k of keys(json[lang].tutor)){const value=k.split('.').reduce((a,key)=>a?.[key],json[lang].tutor);if(typeof value!=='string'||!value.trim())fail(lang+': empty tutor.'+k);}
}
const baseline=keys(json.en?.tutor??{}).sort().join('\n');for(const lang of ['ta','si'])if(keys(json[lang]?.tutor??{}).sort().join('\n')!==baseline)fail(lang+': Teacher JSON key mismatch');
const previous=require.extensions['.ts'];require.extensions['.ts']=(m,file)=>m._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
const dict=require(path.join(root,'apps/web/src/app/features/teacher/tutor-translations.ts')).tutorTranslations;
const placeholders=s=>[...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map(m=>m[1]).sort().join(',');
for(const [key,values]of Object.entries(dict)){if(values.length!==2||values.some(v=>typeof v!=='string'||!v.trim()))fail('Empty/incomplete translation: '+key);for(const v of values)if(placeholders(key)!==placeholders(v))fail('Placeholder mismatch: '+key);}
const files=[];function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=path.join(d,e.name);if(e.isDirectory())walk(f);else files.push(f);}}walk(path.join(root,'apps/web/src/app/features/teacher'));
for(const file of files){if(!/\.(html|ts)$/.test(file)||file.endsWith('.spec.ts'))continue;const source=fs.readFileSync(file,'utf8');for(const m of source.matchAll(/'([^'\r\n]+)'\s*\|\s*tutorText/g)){// Concatenated fragments are handled by parameterized or legacy formatters, not standalone keys.
 if(source.slice(Math.max(0,m.index-3),m.index).includes('+'))continue;
 if(!dict[m[1].trim()])fail(path.relative(root,file)+': missing literal '+m[1]);
 }
 if(file.endsWith('translations.ts')){const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);function duplicate(n){if(ts.isObjectLiteralExpression(n)){const seen=new Set();for(const p of n.properties){if(!p.name||!ts.isStringLiteral(p.name))continue;const key=p.name.text;if(seen.has(key))fail(path.relative(root,file)+': duplicate '+key);seen.add(key);}}ts.forEachChild(n,duplicate);}duplicate(ast);}
}
require.extensions['.ts']=previous;
if(errors.length){console.error([...new Set(errors)].join('\n'));process.exitCode=1;}else console.log('Teacher localization PASS: JSON parity/duplicate keys, '+Object.keys(dict).length+' bilingual UI entries, placeholder parity, static template keys. Native-language review remains required.');
