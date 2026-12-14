export const DEFINITION_STORAGE_KEY = 'page-builder-component-definitions-v1';

export function readDefinitions(storage) {
  const raw = storage.getItem(DEFINITION_STORAGE_KEY);
  if (raw === null) return [];
  const definitions = JSON.parse(raw);
  if (!Array.isArray(definitions) || !definitions.every((item) =>
    item && typeof item.id === 'string' && typeof item.name === 'string' &&
    typeof item.documentType === 'string' && typeof item.nodeType === 'string' &&
    typeof item.catalogPath === 'string' && Array.isArray(item.fields) &&
    item.fields.every((field) => field && typeof field.id === 'string' &&
      typeof field.name === 'string' && typeof field.path === 'string' &&
      typeof field.type === 'string' && typeof field.column === 'string' &&
      typeof field.required === 'boolean' && typeof field.multiple === 'boolean'))) {
    throw new Error('Saved component definitions have an invalid format.');
  }
  return definitions;
}

export function writeDefinitions(storage, definitions) {
  storage.setItem(DEFINITION_STORAGE_KEY, JSON.stringify(definitions));
}

export function definitionError(definition, definitions) {
  if (!definition.name.trim() || !definition.documentType.trim()) {
    return 'Component name and document type are required.';
  }
  if (definitions.some((item) => item.id !== definition.id &&
    item.documentType.trim().toLowerCase() === definition.documentType.trim().toLowerCase())) {
    return 'A definition with this document type already exists.';
  }
  if (definition.fields.some((field) => !field.name.trim())) return 'Each field needs a name.';
  return '';
}
