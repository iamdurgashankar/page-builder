import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server;
let store;
let deriveQuickStart;
let finishQuickStart;
let parseContent;
let buildRows;
let documentPathIndex;
let textIndex;
let htmlForPaste;
let defaultRegions;
let validateState;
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
  ({ deriveQuickStart, finishQuickStart } = await server.ssrLoadModule('/src/services/quickStart.js'));
  ({ parseContent } = await server.ssrLoadModule('/src/services/contentParser.js'));
  ({ buildRows } = await server.ssrLoadModule('/src/services/templateMapper.js'));
  const { TEMPLATE_COLUMNS, H, normalizeHeader } = await server.ssrLoadModule('/src/constants/templateColumns.js');
  documentPathIndex = TEMPLATE_COLUMNS.findIndex((column) => normalizeHeader(column) === normalizeHeader(H.DOCUMENT_PATH));
  textIndex = TEMPLATE_COLUMNS.findIndex((column) => normalizeHeader(column) === normalizeHeader(H.TEXT));
  ({ htmlForPaste } = await server.ssrLoadModule('/src/utils/textToHtml.js'));
  ({ validateState } = await server.ssrLoadModule('/src/services/validator.js'));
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

test('wizard details and pasted content create one page with the chosen layout and region', () => {
  store.setState(initial);
  chooseRegions('emea');
  store.getState().setPage({ title: 'Existing page' });
  const form = { supplier: 'Acme', pageName: 'Sensors', category: 'sc', preset: 'simple' };
  const items = parseContent('# Overview\n\nUseful sensors.');
  assert.equal(finishQuickStart(store, form, items), true);
  const state = store.getState();
  assert.equal(state.page.title, 'Acme Sensors');
  assert.match(state.page.documentPath, /\/farnell-emea\/common\/pages\/sc\/acme\/sensors$/);
  assert.deepEqual(state.components.map((component) => component.type), ['simple-header', 'rich-text', 'rich-text', 'rich-text']);
  assert.equal(state.components[3].data.title, 'Overview');
  assert.match(state.components[3].data.richText, /Useful sensors/);
  assert.equal(state.archive[0].snapshot.page.title, 'Existing page');
  const persisted = JSON.parse(globalThis.localStorage.getItem('npi-page-builder-v3')).state;
  assert.equal(persisted.components[3].data.title, 'Overview');
});

test('pasting without wizard details adds to the current page without archiving it', () => {
  store.setState(initial);
  store.getState().setPage({ title: 'Current page' });
  const form = { supplier: ' ', pageName: '', category: 'sc', preset: 'supplier' };
  assert.equal(finishQuickStart(store, form, parseContent('# Details')), false);
  const state = store.getState();
  assert.equal(state.page.title, 'Current page');
  assert.equal(state.components[0].data.title, 'Details');
  assert.equal(state.archive.length, 0);
});

test('converted rich text is retained in state and exported to the Text column', () => {
  store.setState(initial);
  for (const type of ['rich-text', 'rich-text-with-optional-image']) {
    store.getState().addComponent(type);
    const id = store.getState().selectedId;
    store.getState().updateComponentData(id, { richText: htmlForPaste('Line one\nLine two', '', 0, 0) });
  }
  const state = store.getState();
  assert.deepEqual(state.components.map((component) => component.data.richText),
    ['<p>Line one<br/>Line two</p>', '<p>Line one<br/>Line two</p>']);
  assert.deepEqual(buildRows(state).slice(2).map((row) => row[textIndex]),
    ['<p>Line one<br/>Line two</p>', '<p>Line one<br/>Line two</p>']);
});

test('unfinished rich-text drafts survive autosave and prevent XLSX export', () => {
  store.setState(initial);
  store.getState().setPage({ title: 'Page' });
  for (const type of ['rich-text', 'rich-text-with-optional-image']) {
    store.getState().addComponent(type);
    const id = store.getState().selectedId;
    store.getState().updateComponentData(id, { richTextDraft: { html: '<p>Draft</p>' } });
  }
  const persisted = JSON.parse(globalThis.localStorage.getItem('npi-page-builder-v3')).state;
  assert.ok(persisted.components.every((component) => component.data.richTextDraft.html === '<p>Draft</p>'));
  assert.equal(validateState(store.getState()).filter((issue) => issue.message.includes('rich text draft')).length, 2);
  for (const component of store.getState().components) {
    store.getState().updateComponentData(component.id, { richText: component.data.richTextDraft.html, richTextDraft: null });
  }
  assert.equal(validateState(store.getState()).filter((issue) => issue.message.includes('rich text draft')).length, 0);
  assert.deepEqual(buildRows(store.getState()).slice(2).map((row) => row[textIndex]), ['<p>Draft</p>', '<p>Draft</p>']);
});
