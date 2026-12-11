import {
  TEMPLATE_COLUMNS, H, H2, MAX_VIDEOS, MAX_PRODUCT_LINKS, MAX_BANNERS, MAX_TITLED_LISTS, listLinkCapacity, normalizeHeader,
  videoColumns, bannerColumn, productLinkColumn, listIconNameColumn, listIconLabelColumn, listLinkColumn,
  LIST_LINK_FIELDS,
} from '../constants/templateColumns';
import { COMPONENT_TYPES, DEFAULT_SITE, OPTION_DEFS } from '../constants/componentTypes';

// Data key -> template column, per field group.
const OPT_TITLE = { title: H.OPT_TITLE, subtitle: H.OPT_SUBTITLE, introText: H.OPT_INTRO_TEXT };
const PLAIN_TITLE = { title: H.TITLE, subtitle: H.SUBTITLE };
const IMAGE = { imagePath: H.IMAGE, commerceImage: H.COMMERCE_IMAGE, altText: H.IMAGE_ALT_TEXT };
const CTA = {
  ctaText: H.CTA_LINK_TEXT, ctaExternal: H.CTA_EXTERNAL, ctaInternal: H.CTA_INTERNAL, ctaAnchor: H.CTA_ANCHOR,
  ctaIcid: H.CTA_ICID, ctaTarget: H.CTA_TARGET, ctaNoFollow: H.CTA_NOFOLLOW, ctaLegacy: H.CTA_LEGACY_PARAMS,
};
const LINK_TARGET = {
  targetExternal: H2.LINK_TARGET_EXTERNAL, targetInternal: H2.LINK_TARGET_INTERNAL, targetAnchor: H2.LINK_TARGET_ANCHOR,
  targetIcid: H2.LINK_TARGET_ICID, targetTarget: H2.LINK_TARGET_TARGET, targetNoFollow: H2.LINK_TARGET_NOFOLLOW,
  targetLegacy: H2.LINK_TARGET_LEGACY,
};

const TYPE_COLUMNS = {
  'page-standard': [{ seoMetaLink: H.SEO_META_LINK }],
  'page-standard-meta': [{
    pageTitle: H.PAGE_TITLE, metaDescription: H.META_DESC, canonicalUrl: H.CANONICAL_URL, noIndex: H.NO_INDEX,
    noFollow: H.NO_FOLLOW, contentType: H.CONTENT_TYPE, technology: H.TECHNOLOGY, applications: H.APPLICATIONS,
    keywords: H.KEYWORDS, cardTitle: H.CARD_TITLE, cardText: H.CARD_TEXT, cardImage: H.CARD_IMAGE,
    cardCommerceImage: H.CARD_COMMERCE, cardAltText: H.CARD_ALT_TEXT,
  }],
  'manufacturer-storefront-header': [{
    manufacturerLogo: H.MANUFACTURER_LOGO, backgroundImage: H.BG_IMAGE, backgroundCommerceImage: H.BG_COMMERCE_IMAGE,
    backgroundAlt: H.BG_ALT_TEXT,
  }],
  'simple-header': [PLAIN_TITLE],
  'rich-text': [OPT_TITLE, { richText: H.TEXT }],
  'rich-text-with-optional-image': [OPT_TITLE, IMAGE, { richText: H.TEXT }, CTA],
  'brightcove-video-with-optional-richtext': [
    OPT_TITLE, { videoId: H.BRIGHTCOVE_VIDEO, playlistId: H.BRIGHTCOVE_PLAYLIST }, CTA,
  ],
  'collection-brightcove-videos': [OPT_TITLE],
  'product-banner': [PLAIN_TITLE, IMAGE, { manufacturerLogo: H.MANUFACTURER_LOGO }, LINK_TARGET],
  'banner-standard': [
    PLAIN_TITLE, IMAGE, { flashStyle: H2.FLASH_STYLE, flashText: H2.FLASH_TEXT, manufacturer: H2.MANUFACTURER }, CTA,
  ],
  'collection-product-banner': [OPT_TITLE],
  'collection-title-list': [OPT_TITLE],
  'collection-banners': [OPT_TITLE, CTA],
};

// Booleans the importer reads as "Y"; Page Meta No Index / No Follow treat anything but "N" as true.
const YN_FIELDS = new Set(['noIndex', 'noFollow']);

const str = (v) => (v === undefined || v === null ? '' : String(v));

function mapCollections(type, data, row) {
  if (type === 'collection-brightcove-videos') {
    (data.videos || []).slice(0, MAX_VIDEOS).forEach((v, k) => {
      const c = videoColumns(k + 1);
      row[c.videoId] = str(v.videoId);
      row[c.title] = str(v.title);
      row[c.summary] = str(v.summary);
    });
  }
  if (type === 'collection-product-banner') {
    (data.links || []).slice(0, MAX_PRODUCT_LINKS).forEach((l, k) => {
      row[productLinkColumn(k + 1)] = str(l.path);
    });
  }
  if (type === 'collection-banners') {
    (data.banners || []).slice(0, MAX_BANNERS).forEach((b, k) => {
      row[bannerColumn(k + 1)] = str(b.path);
    });
  }
  if (type === 'collection-title-list') {
    (data.lists || []).slice(0, MAX_TITLED_LISTS).forEach((list, i) => {
      row[listIconNameColumn(i + 1)] = str(list.iconName);
      row[listIconLabelColumn(i + 1)] = str(list.iconLabel);
      (list.links || []).slice(0, listLinkCapacity(i + 1)).forEach((link, j) => {
        for (const field of Object.keys(LIST_LINK_FIELDS)) {
          const v = link[field];
          row[listLinkColumn(i + 1, j + 1, field)] = typeof v === 'boolean' ? (v ? 'Y' : '') : str(v);
        }
      });
    });
  }
}

/** "Theme: Light; Narrow width layout: false" for the options valid for the component type. */
export function buildComponentOptions(type, options = {}) {
  return (COMPONENT_TYPES[type].options || [])
    .filter((name) => (OPTION_DEFS[name].type === 'bool' ? typeof options[name] === 'boolean' : !!str(options[name]).trim()))
    .map((name) => `${name}: ${OPTION_DEFS[name].type === 'bool' ? String(options[name]) : str(options[name]).trim()}`)
    .join('; ');
}

/** Component -> { column: value } map. */
export function mapComponentToRow({ type, documentPath, data, options, referenceOnly, label }) {
  const def = COMPONENT_TYPES[type];
  const row = {
    [H.DESCRIPTION]: def.fixed ? def.element : label || def.label,
    [H.DOCUMENT_TYPE]: type,
    [H.DOCUMENT_PATH]: str(documentPath),
  };
  if (!def.fixed) {
    row[H.COMPONENT_OPTIONS] = buildComponentOptions(type, options);
    row[H.REFERENCE_DOC_ONLY] = referenceOnly ? 'Y' : '';
  }
  for (const group of TYPE_COLUMNS[type] || []) {
    for (const [key, column] of Object.entries(group)) {
      if (!(key in data)) continue;
      const v = data[key];
      row[column] = typeof v === 'boolean' ? (v ? 'Y' : YN_FIELDS.has(key) ? 'N' : '') : str(v);
    }
  }
  mapCollections(type, data, row);
  return row;
}

const NOT_REWRITTEN = new Set([H.TEXT]);

/** Re-points document paths from the authoring site to another site (rich text HTML is left alone). */
function retarget(obj, fromSite, toSite) {
  if (fromSite === toSite) return obj;
  const from = `/documents/${fromSite}/`;
  const to = `/documents/${toSite}/`;
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k, typeof v === 'string' && !NOT_REWRITTEN.has(k) ? v.split(from).join(to) : v])
  );
}

/** Rows for one site: page, page meta, then components, as column->value objects. */
export function buildRowObjects({ page, pageMeta, components }) {
  const { documentPath: pagePath, ...pageData } = page;
  const { documentPath: metaPath, ...metaData } = pageMeta;
  const meta = mapComponentToRow({ type: 'page-standard-meta', documentPath: metaPath, data: metaData });
  // The importer reads the page title from the Page Meta row.
  if (!meta[H.PAGE_TITLE]) meta[H.PAGE_TITLE] = str(page.title);
  return [
    mapComponentToRow({ type: 'page-standard', documentPath: pagePath, data: pageData }),
    meta,
    ...components.map(mapComponentToRow),
  ];
}

/** One block of rows per enabled region; the importer starts a new region at every Page row. */
export function buildRows(state) {
  const { regions } = state;
  const site = state.page.documentPath?.match(/\/documents\/([^/]+)\//)?.[1] || state.site || DEFAULT_SITE;
  const targets = (regions || []).filter((r) => r.enabled && r.site.trim());
  const sites = targets.length ? targets.map((r) => r.site.trim()) : [site];
  const index = new Map(TEMPLATE_COLUMNS.map((c, i) => [normalizeHeader(c), i]));
  return sites.flatMap((target) =>
    buildRowObjects(state).map((obj) => {
      const row = new Array(TEMPLATE_COLUMNS.length).fill('');
      for (const [col, v] of Object.entries(retarget(obj, site, target))) {
        const i = index.get(normalizeHeader(col));
        if (i !== undefined) row[i] = v;
      }
      return row;
    })
  );
}
