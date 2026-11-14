const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('videoexpress-manager.user.js', 'utf8');
function load(config, folders) {
  const match = src.match(/async function prepareBatchFolder\(\) \{[\s\S]*?\n  \}/);
  assert.ok(match, 'batch preparation exists');
  let created = 0;
  const s = { config, state: { folders }, ensureRunSession: async () => { created++; return { folder: { id: 'new' } }; }, selectFolder: id => { s.selected = id; }, persistGenSettings() {}, renderBatchPicker() {} };
  vm.createContext(s);
  vm.runInContext(match[0], s);
  return { s, count: () => created };
}
it('new batch creates once, then subsequent starts reuse its folder', async () => {
  const { s, count } = load({ autoSession: true, batchFolderId: '' }, [{ id: 'new' }]);
  await s.prepareBatchFolder();
  await s.prepareBatchFolder();
  assert.equal(count(), 1);
  assert.equal(s.selected, 'new');
  assert.equal(s.config.autoSession, false);
});
it('existing batch uses the chosen folder without creating one', async () => {
  const { s, count } = load({ autoSession: false, batchFolderId: '42' }, [{ id: '42' }]);
  await s.prepareBatchFolder();
  assert.equal(count(), 0);
  assert.equal(s.selected, '42');
});
it('missing existing batch fails without creating a replacement', async () => {
  const { s, count } = load({ autoSession: false, batchFolderId: 'deleted' }, []);
  await assert.rejects(s.prepareBatchFolder(), /Choose an existing batch/);
  assert.equal(count(), 0);
});
