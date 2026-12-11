export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const timestamp = () =>
  new Date().toISOString().replace(/\.\d+Z$/, '').replace(/[-:T]/g, '');

export function pageFilename(state, extension, time = timestamp()) {
  const title = state.page?.title?.trim() || state.pageMeta?.pageTitle?.trim() || 'untitled-page';
  let name = Array.from(title.replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')).slice(0, 100).join('').replace(/[. ]+$/g, '').trim();
  if (!name) name = 'untitled-page';
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(name)) name = `_${name}`;
  return `${name}-${time}.${extension}`;
}
