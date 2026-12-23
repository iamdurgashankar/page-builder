const INITIALIZE = '    void initialize(Session session) {';
const SWITCH_DEFAULT = '            default:\n                log.info("Unsupported document type';
const SAVE_HELPER = '    /**\n     * Saves a ContentNode as a document:';
const JCR_NAME = /^[A-Za-z_][\w.-]*(?::[A-Za-z_][\w.-]*)?$/;
const DOCUMENT_TYPE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const quote = (value) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\t/g, '\\t')}'`;
const one = (text, marker) => text.split(marker).length === 2;

export function generateImportScript(template, definitions) {
  const errors = [];
  const source = template.replace(/\r\n/g, '\n');
  if (![INITIALIZE, SWITCH_DEFAULT, SAVE_HELPER].every((marker) => one(source, marker))) {
    return { script: null, errors: ['The importer template has changed or is incomplete; generation is disabled.'] };
  }
  const reserved = new Set([...source.matchAll(/case\s+"([^"]+)"\s*:/g)].map((match) => match[1].toLowerCase()));
  reserved.add('page-standard');
  reserved.add('page-standard-meta');
  const types = new Set();
  for (const definition of definitions) {
    const label = definition.name.trim() || 'Unnamed definition';
    const type = definition.documentType.trim().toLowerCase();
    const add = (message) => errors.push(`${label}: ${message}`);
    if (!definition.name.trim() || /[\x00-\x1f\x7f]/.test(definition.name)) add('Enter a valid component name.');
    if (!DOCUMENT_TYPE.test(type)) add('Document type must contain lowercase letters, numbers and hyphens.');
    if (reserved.has(type)) add('Document type is already handled by the importer.');
    if (types.has(type)) add('Document type is duplicated.');
    types.add(type);
    if (!JCR_NAME.test(definition.nodeType.trim())) add('Enter a valid CMS node type.');
    if (!JCR_NAME.test(definition.catalogPath.trim())) add('Enter the catalog component node name, not a path.');
    if (!definition.fields.length) add('Add at least one field.');
    const properties = new Set();
    definition.fields.forEach((field, index) => {
      const property = field.path.trim();
      const column = field.column.trim();
      const prefix = `Field ${index + 1}`;
      if (!field.name.trim()) add(`${prefix}: name is required.`);
      if (!JCR_NAME.test(property) || property === 'jcr:path') add(`${prefix}: enter a flat CMS property name.`);
      if (properties.has(property)) add(`${prefix}: CMS property is duplicated.`);
      properties.add(property);
      if (field.type.trim().toLowerCase() !== 'string' || field.multiple) {
        add(`${prefix}: only single-value String fields are supported.`);
      }
      if (!column || /[\x00-\x1f\x7f]/.test(column)) add(`${prefix}: enter a valid CSV column name.`);
    });
  }
  if (errors.length) return { script: null, errors };
  if (!definitions.length) return { script: template, errors };

  const headers = [];
  const mappings = [];
  const cases = [];
  const configs = [];
  definitions.forEach((definition, index) => {
    const type = definition.documentType.trim().toLowerCase();
    const fields = definition.fields.map((field, fieldIndex) => {
      const key = `GENERATED_${index + 1}_${fieldIndex + 1}`;
      headers.push(`            ${key}: ${quote(field.column.trim())}`);
      return `[property: ${quote(field.path.trim())}, header: ${quote(key)}, required: ${field.required}]`;
    });
    mappings.push(`            ${quote(type)}: [name: ${quote(definition.catalogPath.trim())}, optionsMap: [:]]`);
    configs.push(`            ${quote(type)}: [nodeType: ${quote(definition.nodeType.trim())}, label: ${quote(definition.name.trim())}, fields: [${fields.join(', ')}]]`);
    cases.push(`            case ${quote(type)}:\n                if (!createGeneratedDocument(documentPath, record, generatedDocuments[documentType])) return null\n                break\n`);
  });
  const initialization = `${INITIALIZE}
        CSVHeader.putAll([
${headers.join(',\n')}
        ])
        COMPONENT_MAPPING.putAll([
${mappings.join(',\n')}
        ])
        generatedDocuments = [
${configs.join(',\n')}
        ]`;
  const helper = `    private boolean createGeneratedDocument(String docPath, CSVRecord csvRecord, Map definition) {
        def docName = docPath.substring(docPath.lastIndexOf("/") + 1)
        def values = [:]
        for (field in definition.fields) {
            def header = CSVHeader[field.header]
            if (!csvRecord.isMapped(header)) {
                logError("Missing CSV column '{}' for {}", header, definition.label)
                return false
            }
            def value = csvRecord.get(header) ?: ""
            if (field.required && !value.trim()) {
                logError("Missing required value in '{}' for {}", header, definition.label)
                return false
            }
            values[field.property] = value
        }
        def contentNode = new ContentNode(docName, definition.nodeType)
        contentNode.setProperty(JCR_PATH, docPath)
        values.each { property, value -> contentNode.setProperty(property, value) }
        return saveDocument(contentNode, definition.nodeType, docPath, docName, definition.label) != null
    }

`;
  const script = source
    .replace(INITIALIZE, `    def generatedDocuments = [:]\n\n${initialization}`)
    .replace(SWITCH_DEFAULT, `${cases.join('')}${SWITCH_DEFAULT}`)
    .replace(SAVE_HELPER, `${helper}${SAVE_HELPER}`);
  return { script, errors };
}
