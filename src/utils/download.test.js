import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { pageFilename } from './download.js';

test('exports use the page title and keep the timestamp', () => {
  const state = { page: { title: 'NXP Factory Automation' }, pageMeta: { pageTitle: 'Other title' } };
  assert.equal(pageFilename(state, 'xlsx', '20261210'), 'NXP Factory Automation-20261210.xlsx');
  assert.equal(pageFilename(state, 'json', '20261210'), 'NXP Factory Automation-20261210.json');
});

test('uses the meta title or untitled page for drafts without a page title', () => {
  assert.equal(pageFilename({ page: { title: ' ' }, pageMeta: { pageTitle: 'Meta title' } }, 'xlsx', '123'), 'Meta title-123.xlsx');
  assert.equal(pageFilename({ page: {}, pageMeta: {} }, 'json', '123'), 'untitled-page-123.json');
});

test('makes filenames safe for Windows without losing international characters', () => {
  assert.equal(pageFilename({ page: { title: 'Café / motors: 2026?' } }, 'xlsx', '123'), 'Café - motors- 2026--123.xlsx');
  assert.equal(pageFilename({ page: { title: 'CON.txt' } }, 'json', '123'), '_CON.txt-123.json');
  assert.equal(pageFilename({ page: { title: '...' } }, 'json', '123'), 'untitled-page-123.json');
});
