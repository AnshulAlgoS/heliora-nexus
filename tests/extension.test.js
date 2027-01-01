import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {analyze} from '../shared/engine.js';
import {describe,isWebUrl} from '../extension/popup-view.js';

const read=p=>readFileSync(p,'utf8');

test('popup view: strongest reason first, with the engine wording', () => {
  const r=analyze({url:'https://paypal-secure.test/verify',text:'Your account is suspended. Verify immediately.',forms:[{hasPassword:true,action:'https://collector.test/x'}]});
  const v=describe(r,{forms:[{}]});
  assert.equal(v.tone,'critical');
  assert.equal(v.reasons.length,r.evidence.length);
  assert.deepEqual(v.reasons.map(x=>x.points),v.reasons.map(x=>x.points).toSorted((a,b)=>b-a));
  assert.match(v.checked,/1 form,/);
  assert.equal(v.partial,false);
});
test('popup view: a clear result never says the page is safe, and address-only checks say so', () => {
  const v=describe(analyze({url:'https://example.com/'}));
  assert.equal(v.tone,'clear');
  assert.equal(v.reasons.length,0);
  assert.match(v.advice,/not proof/);
  assert.doesNotMatch(v.title,/\bsafe\b/i);
  assert.equal(v.partial,true);
  assert.equal(v.checked,'Checked: web address.');
});
test('popup view: only http and https tabs are checked', () => {
  assert.ok(isWebUrl('https://a.test/'));
  for(const u of ['chrome://extensions','about:blank','file:///tmp/x',undefined]) assert.ok(!isWebUrl(u),String(u));
});
test('build: every file the manifest and popup reference ships in dist/extension', () => {
  execFileSync(process.execPath,['scripts/build.js']);
  const m=JSON.parse(read('dist/extension/manifest.json'));
  const files=[m.background.service_worker,m.action.default_popup,...Object.values(m.icons),
    ...m.content_scripts.flatMap(c=>[...(c.js||[]),...(c.css||[])]),
    ...m.declarative_net_request.rule_resources.map(r=>r.path),
    ...m.web_accessible_resources.flatMap(w=>w.resources)];
  for(const f of ['popup.js','popup.css','worker.js']) for(const [,dep] of read('dist/extension/'+f).matchAll(/from\s*'\.\/([^']+)'/g)) files.push(dep);
  for(const f of files) assert.ok(existsSync('dist/extension/'+f),f+' missing from the build');
});
test('extension needs no server to judge a page, and asks for no extra permissions', () => {
  const m=JSON.parse(read('extension/manifest.json'));
  assert.deepEqual(m.permissions.toSorted(),['activeTab','alarms','declarativeNetRequest','storage','webNavigation']);
  for(const f of ['extension/popup.js','extension/popup-view.js','shared/engine.js']) assert.doesNotMatch(read(f),/127\.0\.0\.1|\bfetch\(/,f);
});
