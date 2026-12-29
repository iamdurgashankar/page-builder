import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

let server;
let dom;
let root;
let FormEditor;
let store;
let mapComponentToRow;
let CacheProvider;
let cache;

before(async () => {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/', pretendToBeVisual: true });
  dom.window.HTMLElement.prototype.getBoundingClientRect = () => ({
    x: 0, y: 0, top: 0, left: 0, bottom: 20, right: 200, width: 200, height: 20,
  });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.DocumentFragment = dom.window.DocumentFragment;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.Element = dom.window.Element;
  globalThis.localStorage = dom.window.localStorage;
  globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
  globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const require = createRequire(import.meta.url);
  ({ CacheProvider } = require('@emotion/react'));
  cache = require('@emotion/cache').default({ key: 'test' });
  const { createRoot } = await import('react-dom/client');
  server = await createServer({
    server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent',
    resolve: { alias: ['ExpandMore', 'Delete', 'Add'].map((name) => ({
      find: `@mui/icons-material/${name}`, replacement: '\0test-icon',
    })) },
    plugins: [{
      name: 'test-icons',
      resolveId: (id) => id === '\0test-icon' ? id : null,
      load: (id) => id === '\0test-icon' ? 'export default function Icon() { return null; }' : null,
    }],
  });
  ({ default: FormEditor } = await server.ssrLoadModule('/src/forms/index.jsx'));
  ({ useBuilderStore: store } = await server.ssrLoadModule('/src/store/useBuilderStore.js'));
  ({ mapComponentToRow } = await server.ssrLoadModule('/src/services/templateMapper.js'));
  root = createRoot(document.getElementById('root'));
});

after(async () => {
  if (root) await act(async () => root.unmount());
  if (server) await server.close();
  if (dom) dom.window.close();
  for (const key of ['window', 'document', 'DocumentFragment', 'HTMLElement', 'Element', 'localStorage',
    'requestAnimationFrame', 'cancelAnimationFrame', 'IS_REACT_ACT_ENVIRONMENT']) delete globalThis[key];
});

const inputs = () => [...document.querySelectorAll('input[role="combobox"]')];
const component = (id) => store.getState().components.find((item) => item.id === id);
const add = (type) => {
  store.getState().addComponent(type);
  return store.getState().selectedId;
};
const openOptions = async (input) => {
  await act(async () => {
    input.focus();
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  });
  return [...document.querySelectorAll('[role="option"]')];
};
const typePath = async (input, value) => {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  await act(async () => {
    setter.call(input, value);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
};

test('collections suggest only their own banner type and add placeholders up to their limits', async () => {
  const product = add('product-banner');
  const standard = add('banner-standard');
  add('collection-product-banner');
  const unrelated = add('manufacturer-storefront-header');
  const bannerCollection = add('collection-banners');
  await act(async () => root.render(React.createElement(CacheProvider, { value: cache }, React.createElement(FormEditor))));

  let choices = await openOptions(inputs()[0]);
  assert.deepEqual(choices.map((option) => option.textContent), [component(standard).documentPath]);
  await act(async () => choices[0].click());
  assert.equal(inputs().length, 2);
  assert.equal(component(bannerCollection).data.banners[0].path, component(standard).documentPath);
  assert.equal(component(bannerCollection).data.banners[1].path, '');
  for (let i = 1; i < 4; i++) await typePath(inputs()[i], `/external/banner-${i}`);
  assert.equal(inputs().length, 4);
  assert.equal(component(bannerCollection).data.banners.length, 4);
  assert.equal(mapComponentToRow(component(bannerCollection)).Banner4, '/external/banner-3');
  await act(async () => document.querySelector('[aria-label="Remove banner 2"]').click());
  assert.equal(inputs().length, 4);
  assert.equal(component(bannerCollection).data.banners[3].path, '');
  assert.equal(component(bannerCollection).data.banners[1].path, '/external/banner-2');

  const products = store.getState().components.find((item) => item.type === 'collection-product-banner').id;
  await act(async () => store.getState().select(products));
  choices = await openOptions(inputs()[0]);
  assert.deepEqual(choices.map((option) => option.textContent), [component(product).documentPath]);
  assert.ok(!choices.some((option) => option.textContent === component(unrelated).documentPath));
  await act(async () => choices[0].click());
  assert.equal(inputs().length, 2);
  assert.equal(component(products).data.links[0].path, component(product).documentPath);
  for (let i = 1; i < 15; i++) await typePath(inputs()[i], `/external/product-${i}`);
  assert.equal(inputs().length, 15);
  assert.equal(component(products).data.links.length, 15);
  assert.equal(mapComponentToRow(component(products))['Product Banners_Link15'], '/external/product-14');
  const saved = JSON.parse(localStorage.getItem('npi-page-builder-v3')).state;
  assert.equal(saved.components.find((item) => item.id === products).data.links[14].path, '/external/product-14');
  await act(async () => store.getState().select(bannerCollection));
  assert.equal(component(bannerCollection).data.banners[0].path, component(standard).documentPath);
  await act(async () => store.getState().select(products));
  assert.equal(inputs().length, 15);
});
