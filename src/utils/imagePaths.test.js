import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { IMAGE_ROOTS, imagePathFromInput } from './imagePaths.js';

test('image paths use the configured root without duplicating pasted paths', () => {
  for (const root of Object.values(IMAGE_ROOTS)) {
    assert.equal(imagePathFromInput('supplier/image.jpg', root), `${root}supplier/image.jpg`);
    assert.equal(imagePathFromInput('/supplier/image.jpg', root), `${root}supplier/image.jpg`);
    assert.equal(imagePathFromInput(`${root}supplier/image.jpg`, root), `${root}supplier/image.jpg`);
  }
});

test('empty image paths stay empty and existing full paths are preserved', () => {
  const root = IMAGE_ROOTS.richText;
  assert.equal(imagePathFromInput('', root), '');
  assert.equal(imagePathFromInput(root, root), '');
  assert.equal(imagePathFromInput('/', root), '');
  assert.equal(imagePathFromInput('/cms/content/path/content/gallery/other.jpg', root), '/cms/content/path/content/gallery/other.jpg');
  assert.equal(imagePathFromInput('image ', root), `${root}image `);
});
