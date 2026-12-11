// Import template columns, taken from the CMS importer (ImportNPIPages.groovy CSVHeader).
// The importer reads most of these with record.get(), so every column must exist in the sheet.

export const MAX_VIDEOS = 6;
export const MAX_PRODUCT_LINKS = 15;
export const MAX_BANNERS = 4;
export const MAX_TITLED_LISTS = 10;
export const MAX_LIST_LINKS = 10;

export const SHEET_NAME = 'Page Import';

export const H = {
  DESCRIPTION: 'Description_ Page Element',
  COMPONENT_OPTIONS: 'Component Options',
  DOCUMENT_TYPE: 'Document Type',
  REFERENCE_DOC_ONLY: 'Reference Document Only',
  DOCUMENT_PATH: 'Document Path',
  SEO_META_LINK: 'SEO Meta Link',
  PAGE_TITLE: 'Page Title',
  META_DESC: 'Meta Description',
  CANONICAL_URL: 'Canonical URL',
  NO_INDEX: 'No Index',
  NO_FOLLOW: 'No Follow',
  CONTENT_TYPE: 'Content Type (Content type)',
  TECHNOLOGY: 'Technology (Technology)',
  APPLICATIONS: 'Applications (Applications)',
  KEYWORDS: 'Keywords',
  CARD_TITLE: 'Card content_Card Title',
  CARD_IMAGE: 'Card content_Card Image_Image',
  CARD_COMMERCE: 'Card content_Card Image_Commerce Image',
  CARD_ALT_TEXT: 'Card content_Card Image_Alt Text ',
  CARD_TEXT: 'Card content_Card Text ',
  MANUFACTURER_LOGO: 'Manufacturer Logo',
  BG_IMAGE: 'Background Image_Image',
  BG_COMMERCE_IMAGE: 'Background Image_Commerce Image',
  BG_ALT_TEXT: 'Background Image_Alt Text',
  TITLE: 'Title',
  SUBTITLE: 'Subtitle',
  OPT_TITLE: 'Title/Subtitle/Intro Options_Title',
  OPT_SUBTITLE: 'Title/Subtitle/Intro Options_Subtitle',
  OPT_INTRO_TEXT: 'Title/Subtitle/Intro Options_Intro Text',
  IMAGE: 'Image_Image',
  COMMERCE_IMAGE: 'Image_Commerce Image',
  IMAGE_ALT_TEXT: 'Image_Alt Text',
  TEXT: 'Text',
  CTA_LINK_TEXT: 'CTA Link_Link Text',
  CTA_INTERNAL: 'CTA Link_URL Link (Internal)',
  CTA_EXTERNAL: 'CTA Link_URL Link (External)',
  CTA_ANCHOR: 'CTA Link_Anchor ID',
  CTA_ICID: 'CTA Link_ICID Tracking Code',
  CTA_TARGET: 'CTA Link_Target',
  CTA_NOFOLLOW: 'CTA Link_NoFollow',
  CTA_LEGACY_PARAMS: 'CTA Link_Has Legacy URL Params',
  BRIGHTCOVE_VIDEO: 'Brightcove Video ID',
  BRIGHTCOVE_PLAYLIST: 'Brightcove Playlist ID',
};

export const H2 = {
  FLASH_STYLE: 'Flash Text_Product Flash Style',
  FLASH_TEXT: 'Flash Text_Product Flash Text',
  MANUFACTURER: 'Manufacturer',
  LINK_TARGET_INTERNAL: 'Link Target_URL Link (Internal)',
  LINK_TARGET_EXTERNAL: 'Link Target_URL Link (External)',
  LINK_TARGET_ANCHOR: 'Link Target_Anchor ID',
  LINK_TARGET_ICID: 'Link Target_ICID Tracking Code',
  LINK_TARGET_TARGET: 'Link Target_Target',
  LINK_TARGET_NOFOLLOW: 'Link Target_NoFollow',
  LINK_TARGET_LEGACY: 'Link Target_Has Legacy URL Params',
};

const range = (n) => Array.from({ length: n }, (_, k) => k + 1);

export const videoColumns = (i) => ({
  videoId: `Videos${i}_Video ID`,
  title: `Videos${i}_Video Title`,
  summary: `Videos${i}_Video Summary Text`,
});

export const bannerColumn = (i) => `Banner${i}`;
export const productLinkColumn = (i) => `Product Banners_Link${i}`;

// Titled lists are discovered by the importer from header names, in order, until a header is missing.
export const LIST_LINK_FIELDS = {
  text: 'Link Text',
  internalUrl: 'URL Link (Internal)',
  externalUrl: 'URL Link (External)',
  anchorId: 'Anchor ID',
  trackingCode: 'ICID Tracking Code',
  target: 'Target',
  noFollow: 'NoFollow',
  legacy: 'Has Legacy URL Params',
};

export const listIconNameColumn = (n) => `Titled List${n}_Icon_Icon Name`;
export const listIconLabelColumn = (n) => `Titled List${n}_Icon Label`;
export const listLinkColumn = (n, m, field) => `Titled List${n}_List${m}_${LIST_LINK_FIELDS[field]}`;

import templateHeaders from './templateHeaders.json';

// Exact header row of Page-Import-Template-V2 (column order and spelling).
export const TEMPLATE_COLUMNS = templateHeaders;

export const normalizeHeader = (s) => s.replace(/\s+/g, '');

// The template has a different number of link slots per titled list.
const LIST_CAPACITY = {};
TEMPLATE_COLUMNS.forEach((h) => {
  const m = h.match(/^Titled List(\d+)_List(\d+)_Link Text/);
  if (m) LIST_CAPACITY[m[1]] = Math.max(LIST_CAPACITY[m[1]] || 0, +m[2]);
});
export const listLinkCapacity = (n) => LIST_CAPACITY[n] || 0;
