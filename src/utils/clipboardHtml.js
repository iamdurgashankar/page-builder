import createDOMPurify from 'dompurify';
import { htmlForPaste } from './textToHtml.js';

const HTML_TAG = /<\/?[a-z][\w:-]*(?:\s[^<>]*?)?\s*\/?>|<!doctype\s+html\b|<!--/i;
const SAFE_IMAGE = /^(?:https?:\/\/|\/(?!\/)|\/\/)/i;

function cleanStyles(element) {
  const style = element.style;
  const weight = style.fontWeight;
  const italic = style.fontStyle;
  const decoration = style.textDecorationLine || style.textDecoration;
  const align = style.textAlign;
  element.removeAttribute('style');
  if (/^(bold|bolder|[6-9]00)$/i.test(weight)) style.fontWeight = 'bold';
  if (/^(italic|oblique)$/i.test(italic)) style.fontStyle = 'italic';
  const decorations = ['underline', 'line-through'].filter((item) => decoration.toLowerCase().split(/\s+/).includes(item));
  if (decorations.length) style.textDecoration = decorations.join(' ');
  if (/^(left|right|center|justify)$/i.test(align)) style.textAlign = align;
}

export function convertClipboard({ text, html, currentValue, start, end, hasImageFile }, win) {
  if (currentValue.trim() && (start !== 0 || end !== currentValue.length)) return null;
  const markup = HTML_TAG.test(text) ? text : html;
  if (!markup.trim()) {
    const converted = htmlForPaste(text, currentValue, start, end);
    if (converted === null && !hasImageFile) return null;
    return { html: converted, missingImages: hasImageFile };
  }

  const purifier = createDOMPurify(win);
  const fragment = purifier.sanitize(markup, {
    RETURN_DOM_FRAGMENT: true,
    FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'form', 'svg', 'math'],
    FORBID_ATTR: ['srcset'],
  });
  const container = win.document.createElement('div');
  container.appendChild(fragment);
  let missingImages = false;
  for (const element of container.querySelectorAll('*')) {
    if (element.hasAttribute('style')) cleanStyles(element);
    if (element.tagName === 'IMG' && !SAFE_IMAGE.test(element.getAttribute('src') || '')) {
      element.remove();
      missingImages = true;
    }
  }
  const safeHtml = container.innerHTML;
  if (hasImageFile && !container.querySelector('img')) missingImages = true;
  return { html: safeHtml || null, missingImages };
}
