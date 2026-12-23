import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { useForm } from 'react-hook-form';
import { createServer } from 'vite';

let server;
let dom;
let root;
let FormField;
let FormEditor;
let useUiStore;
let useBuilderStore;
let validateState;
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
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  ({ FormField } = await server.ssrLoadModule('/src/components/FormField.jsx'));
  ({ default: FormEditor } = await server.ssrLoadModule('/src/forms/index.jsx'));
  ({ useUiStore } = await server.ssrLoadModule('/src/store/useUiStore.js'));
  ({ useBuilderStore } = await server.ssrLoadModule('/src/store/useBuilderStore.js'));
  ({ validateState } = await server.ssrLoadModule('/src/services/validator.js'));
  root = createRoot(document.getElementById('root'));
});

test('visual draft is autosaved across component switches and blocks export until conversion', async () => {
  await act(async () => {
    useBuilderStore.getState().addComponent('rich-text-with-optional-image');
    root.render(React.createElement(CacheProvider, { value: cache }, React.createElement(FormEditor)));
  });
  const id = useBuilderStore.getState().selectedId;
  const event = new window.Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', {
    value: { getData: (type) => type === 'text/html' ? '<p><a href="https://example.test/">Saved link</a></p>' : 'Saved link', files: [] },
  });
  await act(async () => document.querySelector('[contenteditable="true"]').dispatchEvent(event));
  const saved = JSON.parse(localStorage.getItem('npi-page-builder-v3')).state;
  assert.match(saved.components.find((component) => component.id === id).data.richTextDraft.html, /Saved link/);
  assert.ok(validateState(useBuilderStore.getState()).some((issue) => issue.targetId === id && issue.message.includes('rich text draft')));
  await act(async () => useBuilderStore.getState().select('page'));
  await act(async () => useBuilderStore.getState().select(id));
  assert.match(document.querySelector('[contenteditable="true"]').innerHTML, /Saved link/);
  await act(async () => [...document.querySelectorAll('button')].find((button) => button.textContent === 'Convert to HTML').click());
  const component = useBuilderStore.getState().components.find((item) => item.id === id);
  assert.match(component.data.richText, /href="https:\/\/example.test\/"/);
  assert.equal(component.data.richTextDraft, null);
  assert.ok(!validateState(useBuilderStore.getState()).some((issue) => issue.targetId === id && issue.message.includes('rich text draft')));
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

test('multiple pastes are saved as a draft until converted, including links and HTML snippets', async () => {
  let form;
  let defaults = { richText: '' };
  function Harness() {
    form = useForm({ defaultValues: defaults });
    return React.createElement(FormField, { control: form.control, name: 'richText', label: 'Rich Text HTML', multiline: true, convertPastedText: true });
  }
  const render = () => root.render(React.createElement(CacheProvider, { value: cache }, React.createElement(Harness)));
  const click = async (label) => {
    const button = [...document.querySelectorAll('button')].find((item) => item.textContent === label);
    assert.ok(button, `Missing button ${label}`);
    await act(async () => button.click());
  };
  const paste = async (html, text) => {
    const event = new window.Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', {
      value: { getData: (type) => type === 'text/html' ? html : text, files: [] },
    });
    await act(async () => document.querySelector('[contenteditable="true"]').dispatchEvent(event));
    assert.equal(event.defaultPrevented, true);
  };

  await act(async () => render());
  await paste('<p><strong>Hello</strong></p><img src="file:///secret.png">', 'Hello');
  assert.match(useUiStore.getState().toast.message, /images could not be imported/i);
  await paste('<p><a href="https://example.test/">Visit</a></p>', 'Visit');
  assert.equal(form.getValues('richText'), '');
  assert.match(form.getValues('richTextDraft').html, /<strong>Hello<\/strong>/);
  assert.match(form.getValues('richTextDraft').html, /href="https:\/\/example.test\/"/);

  defaults = form.getValues();
  await act(async () => root.render(null));
  await act(async () => render());
  assert.match(document.querySelector('[contenteditable="true"]').innerHTML, /Hello/);
  assert.match(document.querySelector('[contenteditable="true"]').innerHTML, /Visit/);

  await click('Insert HTML');
  const source = document.querySelector('textarea');
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set.call(source, '<p><em>Snippet</em></p><script>bad()</script>');
    source.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await click('Insert');
  await click('Convert to HTML');
  const result = form.getValues('richText');
  assert.match(result, /<strong>Hello<\/strong>/);
  assert.match(result, /<a href="https:\/\/example.test\/">Visit<\/a>/);
  assert.match(result, /<em>Snippet<\/em>/);
  assert.doesNotMatch(result, /script|file:/);
  assert.equal(form.getValues('richTextDraft'), null);
  assert.equal(document.querySelector('textarea').value, result);

  await click('Edit content visually');
  assert.match(document.querySelector('[contenteditable="true"]').innerHTML, /Snippet/);
  await paste('', 'More text');
  await click('Convert to HTML');
  assert.match(form.getValues('richText'), /More text/);
});
