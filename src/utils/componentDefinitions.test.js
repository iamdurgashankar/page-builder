import assert from 'node:assert/strict';
import test from 'node:test';
import { definitionError, readDefinitions, writeDefinitions } from './componentDefinitions.js';

function storage() {
  let value = null;
  return { getItem: () => value, setItem: (_, next) => { value = next; } };
}

const definition = {
  id: 'one', name: 'Page header', documentType: 'page-header',
  nodeType: 'premierfarnellbrxm:pageheader', catalogPath: '',
  fields: [{ id: 'field', name: 'Title', path: 'premierfarnellbrxm:title', type: 'String', column: 'Title', required: true, multiple: false }],
};

test('definitions survive saving, loading, editing and deletion', () => {
  const local = storage();
  assert.deepEqual(readDefinitions(local), []);
  writeDefinitions(local, [definition]);
  const [loaded] = readDefinitions(local);
  assert.deepEqual(loaded, definition);
  writeDefinitions(local, [{ ...loaded, name: 'Updated header', fields: [] }]);
  assert.equal(readDefinitions(local)[0].name, 'Updated header');
  assert.deepEqual(readDefinitions(local)[0].fields, []);
  writeDefinitions(local, []);
  assert.deepEqual(readDefinitions(local), []);
});

test('draft validation prevents missing names and duplicate document types', () => {
  assert.match(definitionError({ ...definition, name: ' ' }, []), /required/);
  assert.match(definitionError({ ...definition, id: 'two', documentType: ' PAGE-HEADER ' }, [definition]), /already exists/);
  assert.match(definitionError({ ...definition, fields: [{ ...definition.fields[0], name: '' }] }, []), /field needs a name/i);
  assert.equal(definitionError(definition, [definition]), '');
});

test('corrupt saved data and storage failures are reported', () => {
  assert.throws(() => readDefinitions({ getItem: () => '{"bad":true}' }), /invalid format/);
  assert.throws(() => writeDefinitions({ setItem: () => { throw new Error('Storage full'); } }, [definition]), /Storage full/);
});
