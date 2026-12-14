import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server;
let store;
let deriveQuickStart;
let buildRows;
let documentPathIndex;
let defaultRegions;
let initial;

before(async () => {
  const saved = new Map();
  globalThis.localStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
    removeItem: (key) => saved.delete(key),
  };
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  ({ useBuilderStore: store } = await server.ssrLoadModule('/src/store/useBuilderStore.js'));
  ({ deriveQuickStart } = await server.ssrLoadModule('/src/services/quickStart.js'));
  ({ buildRows } = await server.ssrLoadModule('/src/services/templateMapper.js'));
  const { TEMPLATE_COLUMNS, H, normalizeHeader } = await server.ssrLoadModule('/src/constants/templateColumns.js');
  documentPathIndex = TEMPLATE_COLUMNS.findIndex((column) => normalizeHeader(column) === normalizeHeader(H.DOCUMENT_PATH));
  initial = store.getState();
  defaultRegions = initial.regions;
});

after(async () => {
  if (server) await server.close();
  delete globalThis.localStorage;
});

function chooseRegions(...ids) {
  store.getState().setRegions(defaultRegions.map((region) => ({ ...region, enabled: ids.includes(region.id) })));
}

for (const [region, site] of [['emea', 'farnell-emea'], ['apac', 'element14-apac']]) {
  test(`new pages and Quick Start retain the ${region} authoring site`, () => {
    store.setState(initial);
    chooseRegions(region);
    store.getState().setPage({ title: 'Previous page' });
    store.getState().reset();
    let state = store.getState();
    assert.equal(state.site, site);
    assert.match(state.page.documentPath, new RegExp(`/documents/${site}/common/pages/`));
    assert.match(state.pageMeta.documentPath, new RegExp(`/documents/${site}/common/`));
    assert.equal(state.archive[0].snapshot.page.title, 'Previous page');
    state.addComponent('rich-text');
    assert.match(store.getState().components[0].documentPath, new RegExp(`/documents/${site}/common/`));
    const derived = deriveQuickStart({ site: state.site, supplier: 'Example', pageName: 'Campaign' });
    store.getState().applyQuickStart(derived, ['rich-text']);
    state = store.getState();
    assert.equal(state.site, site);
    for (const row of buildRows(state)) {
      assert.match(row[documentPathIndex], new RegExp(`/documents/${site}/common/`));
    }
  });
}

test('new page uses first enabled region and exports all selected regions', () => {
  store.setState(initial);
  chooseRegions('emea', 'apac');
  store.getState().reset();
  const state = store.getState();
  assert.equal(state.site, 'farnell-emea');
  assert.match(state.page.documentPath, /\/documents\/farnell-emea\/common\/pages\//);
  const paths = buildRows(state).map((row) => row[documentPathIndex]);
  assert.equal(paths.length, 4);
  assert.ok(paths.slice(0, 2).every((path) => path.includes('/documents/farnell-emea/')));
  assert.ok(paths.slice(2).every((path) => path.includes('/documents/element14-apac/')));
});

test('resetting the current page discards it without changing archived pages or regions', () => {
  store.setState(initial);
  chooseRegions('apac');
  store.getState().setPage({ title: 'Archived page' });
  store.getState().reset();
  store.getState().setPage({ title: 'Current page' });
  store.getState().addComponent('rich-text');
  const before = store.getState();
  const archive = structuredClone(before.archive);
  const regions = structuredClone(before.regions);

  before.discardCurrentPage();

  const after = store.getState();
  assert.equal(after.page.title, '');
  assert.equal(after.components.length, 0);
  assert.equal(after.selectedId, 'page');
  assert.deepEqual(after.archive, archive);
  assert.deepEqual(after.regions, regions);
  assert.equal(after.site, 'element14-apac');
  assert.match(after.page.documentPath, /\/documents\/element14-apac\/common\/pages\//);
  const persisted = JSON.parse(globalThis.localStorage.getItem('npi-page-builder-v3')).state;
  assert.deepEqual(persisted.archive, archive);
  assert.equal(persisted.page.title, '');
  assert.deepEqual(persisted.components, []);
});
