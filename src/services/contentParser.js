// Turns pasted text / HTML / Markdown into component blueprints: [{ type, data }].

const looksLikeHtml = (s) => /<\/?(h[1-6]|p|ul|ol|li|div|img|a|br|table|strong|em)\b/i.test(s);
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Plain text / Markdown -> [{ kind: 'heading'|'html'|'image', ... }]
function blocksFromText(text) {
  const blocks = [];
  const paras = text.replace(/\r/g, '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  for (const p of paras) {
    const lines = p.split('\n').map((l) => l.trim()).filter(Boolean);
    const md = lines[0].match(/^#{1,6}\s+(.*)$/);
    const img = lines[0].match(/^!\[(.*?)\]\((.*?)\)$/);
    if (img) {
      blocks.push({ kind: 'image', alt: img[1], src: img[2] });
      continue;
    }
    if (md) {
      blocks.push({ kind: 'heading', text: md[1] });
      lines.shift();
    } else if (lines.length === 1 && lines[0].length <= 80 && !/[.!?:;,]$/.test(lines[0])) {
      blocks.push({ kind: 'heading', text: lines[0] });
      continue;
    }
    if (!lines.length) continue;
    if (lines.every((l) => /^[-*•]\s+/.test(l))) {
      blocks.push({ kind: 'html', html: `<ul>${lines.map((l) => `<li>${escapeHtml(l.replace(/^[-*•]\s+/, ''))}</li>`).join('')}</ul>` });
    } else {
      blocks.push({ kind: 'html', html: `<p>${lines.map(escapeHtml).join('<br/>')}</p>` });
    }
  }
  return blocks;
}

function blocksFromHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,noscript').forEach((n) => n.remove());
  const blocks = [];
  const walk = (node) => {
    for (const el of Array.from(node.children)) {
      const tag = el.tagName.toLowerCase();
      if (/^h[1-6]$/.test(tag)) blocks.push({ kind: 'heading', text: el.textContent.trim() });
      else if (tag === 'img') blocks.push({ kind: 'image', alt: el.getAttribute('alt') || '', src: el.getAttribute('src') || '' });
      else if (['p', 'ul', 'ol', 'table', 'blockquote'].includes(tag)) {
        el.querySelectorAll('img').forEach((im) => blocks.push({ kind: 'image', alt: im.getAttribute('alt') || '', src: im.getAttribute('src') || '' }));
        if (el.textContent.trim()) blocks.push({ kind: 'html', html: el.outerHTML.replace(/<img[^>]*>/gi, '') });
      } else walk(el);
    }
  };
  walk(doc.body);
  return blocks;
}

export function parseContent(input) {
  const text = (input || '').trim();
  if (!text) return [];
  const blocks = looksLikeHtml(text) ? blocksFromHtml(text) : blocksFromText(text);

  // Group: a heading opens a section; following html joins its body; an image attaches to the section.
  const sections = [];
  let cur = null;
  const open = (title) => (cur = { title, html: [], image: null }, sections.push(cur));
  for (const b of blocks) {
    if (b.kind === 'heading') open(b.text);
    else {
      if (!cur) open('');
      if (b.kind === 'image') cur.image = cur.image || b;
      else cur.html.push(b.html);
    }
  }

  return sections
    .filter((s) => s.title || s.html.length || s.image)
    .map((s) => {
      const richText = s.html.join('\n');
      if (s.image) {
        const external = /^https?:\/\//i.test(s.image.src);
        return {
          type: 'rich-text-with-optional-image',
          data: {
            title: s.title,
            richText,
            commerceImage: external ? s.image.src : '',
            imagePath: external ? '' : s.image.src,
            altText: s.image.alt || s.title,
          },
        };
      }
      return { type: 'rich-text', data: { title: s.title, richText } };
    });
}
