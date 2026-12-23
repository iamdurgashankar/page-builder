import assert from 'node:assert/strict';
import test from 'node:test';
import { generateImportScript } from './importScript.js';
import { importerFixture as template } from './importScript.fixture.js';

const sample = {
  id: 'one', name: "Supplier's header", documentType: 'supplier-header',
  nodeType: 'example:header', catalogPath: 'supplierheader',
  fields: [
    { id: '1', name: 'Title', path: 'example:title', type: 'String', column: 'Supplier Title', required: true, multiple: false },
    { id: '2', name: 'Notes', path: 'example:notes', type: 'string', column: "Notes 'quoted'", required: false, multiple: false },
  ],
};

test('generates a complete importer with header, mapping, dispatch and required-field checks', () => {
  assert.equal(generateImportScript(template, []).script, template);
  const { script, errors } = generateImportScript(template, [sample]);
  assert.deepEqual(errors, []);
  assert.ok(script.startsWith('package scripts'));
  assert.match(script, /GENERATED_1_1: 'Supplier Title'/);
  assert.match(script, /GENERATED_1_2: 'Notes \\'quoted\\''/);
  assert.match(script, /'supplier-header': \[name: 'supplierheader', optionsMap: \[:\]\]/);
  assert.match(script, /nodeType: 'example:header', label: 'Supplier\\'s header'/);
  assert.match(script, /case 'supplier-header':\s+if \(!createGeneratedDocument\(documentPath, record, generatedDocuments\[documentType\]\)\) return null/);
  assert.match(script, /csvRecord\.isMapped\(header\)/);
  assert.match(script, /field\.required && !value\.trim\(\)/);
  assert.match(script, /contentNode\.setProperty\(property, value\)/);
  assert.match(script, /return saveDocument\(contentNode, definition\.nodeType, docPath, docName, definition\.label\) != null/);
  assert.match(script, /case "rich-text":/);
});

test('rejects invalid and unsupported configurations without returning a generated script', () => {
  const invalid = {
    ...sample, documentType: 'rich-text', catalogPath: '/full/path',
    fields: [{ ...sample.fields[0], path: 'compound/property', type: 'Boolean', multiple: true, column: '' }],
  };
  const { script, errors } = generateImportScript(template, [invalid]);
  assert.equal(script, null);
  assert.ok(errors.some((error) => error.includes('already handled')));
  assert.ok(errors.some((error) => error.includes('catalog component node')));
  assert.ok(errors.some((error) => error.includes('flat CMS property')));
  assert.ok(errors.some((error) => error.includes('single-value String')));
  assert.ok(errors.some((error) => error.includes('CSV column')));
  assert.ok(generateImportScript(template, [sample, { ...sample, id: 'two' }]).errors.some((error) => error.includes('duplicated')));
  assert.equal(generateImportScript('not the importer', [sample]).script, null);
});

test('quotes generated values as Groovy single-quoted strings', () => {
  const { script, errors } = generateImportScript(template, [{
    ...sample, name: "A $value\\test's", fields: [{ ...sample.fields[0], column: "A $column\\path's" }],
  }]);
  assert.deepEqual(errors, []);
  assert.ok(script.includes("label: 'A $value\\\\test\\'s'"));
  assert.ok(script.includes("GENERATED_1_1: 'A $column\\\\path\\'s'"));
});
