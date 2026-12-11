import { downloadBlob, pageFilename } from '../utils/download';

export function exportJson(state) {
  const payload = { version: 1, exportedAt: new Date().toISOString(), ...state };
  const filename = pageFilename(state, 'json');
  downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), filename);
  return filename;
}

export async function readJsonFile(file) {
  const data = JSON.parse(await file.text());
  if (!data || typeof data !== 'object' || !data.page || !data.pageMeta || !Array.isArray(data.components)) {
    throw new Error('File is not a valid Page Builder export');
  }
  return { site: data.site, regions: data.regions, page: data.page, pageMeta: data.pageMeta, components: data.components };
}
