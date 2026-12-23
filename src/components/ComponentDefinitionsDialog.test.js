import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { importerFixture } from '../utils/importScript.fixture.js';

let server;
let dom;
let root;
let Dialog;
let CacheProvider;
let cache;

before(async () => {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/', pretendToBeVisual: true });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.DocumentFragment = dom.window.DocumentFragment;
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
    resolve: { alias: [
      { find: '@mui/icons-material/Add', replacement: '\0test-icon' },
      { find: '@mui/icons-material/DeleteOutline', replacement: '\0test-icon' },
    ] },
    plugins: [{
      name: 'test-icons',
      resolveId: (id) => id === '\0test-icon' ? id : null,
      load: (id) => id === '\0test-icon' ? 'export default function Icon() { return null; }' : null,
    }],
  });
  ({ default: Dialog } = await server.ssrLoadModule('/src/components/ComponentDefinitionsDialog.jsx'));
  root = createRoot(document.getElementById('root'));
});

after(async () => {
  if (root) await act(async () => root.unmount());
  if (server) await server.close();
  if (dom) dom.window.close();
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.DocumentFragment;
  delete globalThis.localStorage;
  delete globalThis.requestAnimationFrame;
  delete globalThis.cancelAnimationFrame;
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

test('shows a live full-script preview and blocks downloads on configuration errors', async () => {
  localStorage.setItem('page-builder-component-definitions-v1', JSON.stringify([{
    id: 'one', name: 'Custom header', documentType: 'custom-header', nodeType: 'example:header',
    catalogPath: 'customheader',
    fields: [{ id: 'f', name: 'Title', path: 'example:title', type: 'String', column: 'Title', required: true, multiple: false }],
  }]));
  await act(async () => root.render(React.createElement(CacheProvider, { value: cache },
    React.createElement(Dialog, { open: true, onClose: () => {} }))));
  const preview = document.querySelector('[aria-label="Import script preview"]');
  const download = [...document.querySelectorAll('button')].find((button) => button.textContent === 'Download');
  assert.equal(preview.textContent, '');
  assert.equal(download.disabled, true);
  const fileInput = document.querySelector('[aria-label="Select local importer file"]');
  Object.defineProperty(fileInput, 'files', { configurable: true, value: [{ text: async () => importerFixture }] });
  await act(async () => fileInput.dispatchEvent(new window.Event('change', { bubbles: true })));
  assert.match(preview.textContent, /case 'custom-header':/);
  assert.match(document.body.textContent, /0 configuration errors/);
  assert.equal(download.disabled, false);
  await act(async () => [...document.querySelectorAll('[role="button"]')].find((button) => button.textContent.includes('Custom header')).click());
  const input = [...document.querySelectorAll('input')].find((item) => item.value === 'example:title');
  const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  await act(async () => {
    setValue.call(input, 'nested/path');
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.match(document.body.textContent, /flat CMS property/);
  assert.equal(download.disabled, true);
  assert.doesNotMatch(preview.textContent, /case 'custom-header':/);
  await act(async () => {
    setValue.call(input, 'example:updated');
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(download.disabled, false);
  assert.match(preview.textContent, /property: 'example:updated'/);
  assert.match(document.body.textContent, /Groovy syntax.*not verified/);
  await act(async () => root.render(React.createElement(CacheProvider, { value: cache },
    React.createElement(Dialog, { open: false, onClose: () => {} }))));
  await act(async () => root.render(React.createElement(CacheProvider, { value: cache },
    React.createElement(Dialog, { open: true, onClose: () => {} }))));
  assert.equal(document.querySelector('[aria-label="Import script preview"]').textContent, '');
  assert.equal([...document.querySelectorAll('button')].find((button) => button.textContent === 'Download').disabled, true);
});
