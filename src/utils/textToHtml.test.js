import assert from 'node:assert/strict';
import test from 'node:test';
import { htmlForPaste, textToHtml } from './textToHtml.js';

test('converts plain paragraphs, line breaks and mixed lists without losing text', () => {
  const input = 'Hello & welcome\r\nSecond line\r\n\r\n- First <item>\r\n- Second\r\n\r\n1. One\r\n2. Two\r\n\r\nLast paragraph.';
  assert.equal(textToHtml(input), '<p>Hello &amp; welcome<br/>Second line</p>\n<ul><li>First &lt;item&gt;</li><li>Second</li></ul>\n<ol><li>One</li><li>Two</li></ol>\n<p>Last paragraph.</p>');
});

test('converts only empty or completely selected fields and leaves HTML pastes untouched', () => {
  assert.equal(htmlForPaste('Hello', '', 0, 0), '<p>Hello</p>');
  assert.equal(htmlForPaste('Replacement', '<p>Old</p>', 0, 10), '<p>Replacement</p>');
  assert.equal(htmlForPaste('insert', '<p>Old</p>', 3, 3), null);
  assert.equal(htmlForPaste('<p>Already HTML</p>', '', 0, 0), null);
  assert.equal(htmlForPaste('  ', '', 0, 0), null);
});
