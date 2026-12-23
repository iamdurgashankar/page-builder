import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { convertClipboard } from './clipboardHtml.js';

const window = new JSDOM('', { url: 'https://example.test/' }).window;
const convert = (options) => convertClipboard({
  text: '', html: '', currentValue: '', start: 0, end: 0, hasImageFile: false, ...options,
}, window);

test('preserves common rich formatting, links, lists and tables while removing unsafe markup', () => {
  const result = convert({
    text: 'Heading\nBold\nOne',
    html: '<h2>Heading</h2><p><strong onclick="bad()">Bold</strong> <span style="font-style: italic; background-image: url(javascript:bad)">text</span> <a href="javascript:bad()">link</a></p><ul><li>One</li></ul><table><tr><td>Cell</td></tr></table><script>bad()</script>',
  });
  assert.match(result.html, /<h2>Heading<\/h2>/);
  assert.match(result.html, /<strong>Bold<\/strong>/);
  assert.match(result.html, /font-style: italic/);
  assert.match(result.html, /<ul><li>One<\/li><\/ul>/);
  assert.match(result.html, /<td>Cell<\/td>/);
  assert.doesNotMatch(result.html, /onclick|javascript|<script|background-image/i);
  assert.equal(result.missingImages, false);
});

test('preserves URL images and flags local, embedded and clipboard-only images', () => {
  const result = convert({
    html: '<p>Images</p><img src="https://example.test/image.png" alt="Example"><img src="file:///C:/image.png"><img src="data:image/png;base64,AAAA">',
  });
  assert.match(result.html, /src="https:\/\/example.test\/image.png"/);
  assert.doesNotMatch(result.html, /file:|data:image/);
  assert.equal(result.missingImages, true);
  assert.deepEqual(convert({ hasImageFile: true }), { html: null, missingImages: true });
});

test('converts plain text and sanitizes pasted HTML source, but leaves partial edits alone', () => {
  assert.equal(convert({ text: 'One\n\n- Two' }).html, '<p>One</p>\n<ul><li>Two</li></ul>');
  assert.equal(convert({ text: '<p onclick="bad()">Hello</p>', html: '<span>ignored</span>' }).html, '<p>Hello</p>');
  assert.equal(convert({ text: 'insert', currentValue: '<p>Existing</p>', start: 3, end: 3 }), null);
});
