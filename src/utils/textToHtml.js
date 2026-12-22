export const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const HTML_TAG = /<\/?[a-z][\w:-]*(?:\s[^<>]*?)?\s*\/?>|<!doctype\s+html\b|<!--/i;
const BULLET = /^\s*[-*•]\s+(.+)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.+)$/;

export function textToHtml(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let kind = '';
  let content = [];
  const flush = () => {
    if (!content.length) return;
    if (kind === 'paragraph') blocks.push(`<p>${content.map(escapeHtml).join('<br/>')}</p>`);
    else blocks.push(`<${kind}>${content.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</${kind}>`);
    content = [];
  };
  for (const line of lines) {
    if (!line.trim()) {
      flush();
      kind = '';
      continue;
    }
    const bullet = line.match(BULLET);
    const numbered = line.match(NUMBERED);
    const nextKind = bullet ? 'ul' : numbered ? 'ol' : 'paragraph';
    if (kind !== nextKind) flush();
    kind = nextKind;
    content.push(bullet ? bullet[1] : numbered ? numbered[1] : line);
  }
  flush();
  return blocks.join('\n');
}

export function htmlForPaste(text, currentValue, start, end) {
  if (!text.trim() || HTML_TAG.test(text)) return null;
  if (currentValue.trim() && (start !== 0 || end !== currentValue.length)) return null;
  return textToHtml(text);
}
