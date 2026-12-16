import { siteRoot, pageRoot } from '../constants/componentTypes';

export const PRESETS = {
  supplier: {
    label: 'Supplier campaign (header, intro, 2 text blocks, banners)',
    types: ['manufacturer-storefront-header', 'rich-text-with-optional-image', 'rich-text', 'rich-text', 'collection-banners'],
  },
  simple: { label: 'Simple article (header + text blocks)', types: ['simple-header', 'rich-text', 'rich-text'] },
  video: { label: 'Video landing (header, intro, video collection)', types: ['simple-header', 'rich-text', 'collection-brightcove-videos'] },
  empty: { label: 'Empty page', types: [] },
};

export const fullSlug = (text) =>
  String(text || '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Everything derived from the supplier and page name, following the importer's folder layout.
export function deriveQuickStart({ site, supplier, pageName, category = 'sc' }) {
  const supplierSlug = fullSlug(supplier);
  const slug = fullSlug(pageName || supplier) || 'new-page';
  const cat = [category, supplierSlug].filter(Boolean).join('/');
  const root = siteRoot(site);
  const pages = pageRoot(site);
  const title = [supplier, pageName].filter(Boolean).join(' ');
  return {
    pageTitle: title,
    pagePath: `${pages}/${cat}/${slug}`,
    metaPath: `${root}/${cat}/${slug}/${slug}-page-meta`,
    metaDescription: title ? `Explore ${title} products, resources and videos at our store.` : '',
    keywords: [supplier, pageName].filter(Boolean).join(', '),
    logoPath: supplierSlug ? `${root}/${cat}/${supplierSlug}-logo` : '',
    supplierSlug,
  };
}

export function finishQuickStart(store, form, items) {
  const supplier = form.supplier.trim();
  const pageName = form.pageName.trim();
  const createPage = !!(supplier || pageName);
  if (createPage) {
    const derived = deriveQuickStart({ ...form, supplier, pageName, site: store.getState().site });
    store.getState().applyQuickStart(derived, PRESETS[form.preset].types);
  }
  if (items.length) store.getState().addBlueprints(items);
  return createPage;
}
