// Mirrors the document types and component options supported by the CMS importer.
import PICKLISTS from './picklists.json';
import { IMAGE_ROOTS } from '../utils/imagePaths';
export { PICKLISTS };

// Paths are authored against one site and rewritten per region on export.
export const DEFAULT_SITE = 'newark-na';
export const DEFAULT_REGIONS = [
  { id: 'na', label: 'North America', site: 'newark-na', enabled: true },
  { id: 'emea', label: 'EMEA (EU)', site: 'farnell-emea', enabled: false },
  { id: 'apac', label: 'APAC', site: 'element14-apac', enabled: false },
];
export const siteRoot = (site) => `/content/path/content/documents/${site}/common`;
// Page documents live under /cms/..., all other documents under /content/path/...
export const pageRoot = (site) => `/cms${siteRoot(site)}/pages`;
export const defaultPagePath = (site) => `${pageRoot(site)}/new-products/new-page`;

export const TARGETS = ['', '_self', '_blank'];

const t = (name, label, extra = {}) => ({ name, label, type: 'text', ...extra });
const area = (name, label, rows = 3, extra = {}) =>
  t(name, label, { multiline: true, rows, full: true, ...extra });
const sel = (name, label, options, extra = {}) => t(name, label, { type: 'select', options, ...extra });
const chk = (name, label) => ({ name, label, type: 'checkbox' });

export const OPT_TITLE_FIELDS = [
  t('title', 'Title'),
  t('subtitle', 'Subtitle'),
  area('introText', 'Intro Text', 2),
];

export const CTA_FIELDS = [
  t('ctaText', 'CTA Text'),
  t('ctaExternal', 'CTA URL (External)'),
  t('ctaInternal', 'CTA URL (Internal document path)', { full: true }),
  t('ctaAnchor', 'CTA Anchor ID'),
  t('ctaIcid', 'CTA ICID Tracking Code'),
  sel('ctaTarget', 'CTA Target', TARGETS),
  chk('ctaNoFollow', 'CTA NoFollow'),
  chk('ctaLegacy', 'CTA Has Legacy URL Params'),
];

const OPT_TITLE_DEFAULTS = { title: '', subtitle: '', introText: '' };
const CTA_DEFAULTS = {
  ctaText: '', ctaExternal: '', ctaInternal: '', ctaAnchor: '', ctaIcid: '', ctaTarget: '', ctaNoFollow: false, ctaLegacy: false,
};
const IMAGE_DEFAULTS = { imagePath: '', commerceImage: '', altText: '' };
const imageFields = (root) => [
  t('imagePath', 'Image Path (internal)', { full: true, imageRoot: root }),
  t('commerceImage', 'Commerce Image', { full: true }),
  t('altText', 'Alt Text', { full: true }),
];

// Component Options: display names accepted by the importer (per document type).
export const OPTION_DEFS = {
  Theme: { type: 'text' },
  'Anchor ID': { type: 'text' },
  'Border Colour': { type: 'text' },
  'Top Section Spacing': { type: 'bool' },
  'Bottom Section Spacing': { type: 'bool' },
  'Column Layout': { type: 'select', choices: ['1 Column Layout', '2 Column Layout'] },
  'Fixed Column Width': { type: 'bool' },
  'Image Format (standard banners only)': { type: 'text' },
  'Narrow width layout': { type: 'bool' },
  'With Line/Border': { type: 'bool' },
  'Original size image': { type: 'bool' },
  'Image last layout': { type: 'bool' },
  'Video/Playlist last layout': { type: 'bool' },
  '2 Column Layout': { type: 'bool' },
  'Show more': { type: 'bool' },
};

const SPACING = ['Top Section Spacing', 'Bottom Section Spacing'];

// Field definitions drive the generic form renderer; collection types use custom forms.
export const COMPONENT_TYPES = {
  'page-standard': {
    label: 'Page',
    element: 'Page',
    fixed: true,
    defaults: { title: '', seoMetaLink: '' },
    fields: [
      t('title', 'Page Title', { required: true, full: true, helperText: 'Written to the Page Title column of the Page Meta row' }),
      t('seoMetaLink', 'SEO Meta Link (optional)', { full: true, helperText: 'Reuse an existing metadata document instead of creating one' }),
    ],
  },
  'page-standard-meta': {
    label: 'Page Meta',
    element: 'Page Meta',
    fixed: true,
    defaults: {
      pageTitle: '', metaDescription: '', canonicalUrl: '', noIndex: false, noFollow: false,
      contentType: '', technology: '', applications: '', keywords: '',
      cardTitle: '', cardText: '', cardImage: '', cardCommerceImage: '', cardAltText: '',
    },
    fields: [
      t('pageTitle', 'Page Title', { full: true, helperText: 'Defaults to the page title when empty' }),
      area('metaDescription', 'Meta Description', 3),
      t('canonicalUrl', 'Canonical URL', { full: true }),
      chk('noIndex', 'No Index'),
      chk('noFollow', 'No Follow'),
      t('contentType', 'Content Type', { type: 'multiselect', options: PICKLISTS.contentTypes, full: true }),
      t('technology', 'Technology', { type: 'multiselect', options: PICKLISTS.technologies, full: true }),
      t('applications', 'Applications', { type: 'multiselect', options: PICKLISTS.applications, full: true }),
      t('keywords', 'Keywords'),
      t('cardTitle', 'Card Title'),
      t('cardText', 'Card Text'),
      t('cardImage', 'Card Image Path (internal)', { full: true }),
      t('cardCommerceImage', 'Card Commerce Image', { full: true }),
      t('cardAltText', 'Card Image Alt Text', { full: true }),
    ],
  },
  'manufacturer-storefront-header': {
    label: 'Storefront Header',
    element: 'Manufacturer Storefront Header',
    defaults: { manufacturerLogo: '', backgroundImage: '', backgroundCommerceImage: '', backgroundAlt: '' },
    options: ['Theme', 'Border Colour', 'Anchor ID'],
    fields: [
      t('manufacturerLogo', 'Manufacturer Logo (document path)', { full: true, required: true }),
      t('backgroundImage', 'Background Image Path (internal)', { full: true, imageRoot: IMAGE_ROOTS.storefront }),
      t('backgroundCommerceImage', 'Background Commerce Image', { full: true }),
      t('backgroundAlt', 'Background Alt Text', { full: true }),
    ],
  },
  'simple-header': {
    label: 'Simple Header',
    element: 'Simple Header',
    defaults: { title: '', subtitle: '' },
    options: ['Narrow width layout', 'With Line/Border', 'Theme', 'Anchor ID'],
    fields: [t('title', 'Title', { required: true }), t('subtitle', 'Subtitle')],
  },
  'rich-text': {
    label: 'Rich Text',
    element: 'Rich Text',
    defaults: { ...OPT_TITLE_DEFAULTS, richText: '' },
    options: ['Show more', 'Narrow width layout', 'Fixed Column Width', ...SPACING, 'Theme', 'Anchor ID'],
    fields: [...OPT_TITLE_FIELDS, area('richText', 'Rich Text HTML', 12, { mono: true, convertPastedText: true })],
  },
  'rich-text-with-optional-image': {
    label: 'Rich Text + Image',
    element: 'Rich Text With Optional Image',
    defaults: { ...OPT_TITLE_DEFAULTS, ...IMAGE_DEFAULTS, richText: '', ...CTA_DEFAULTS },
    options: [
      'Narrow width layout', 'Column Layout', 'Fixed Column Width', ...SPACING, 'Original size image',
      'Image last layout', 'Theme', 'Anchor ID',
    ],
    fields: [
      ...OPT_TITLE_FIELDS,
      ...imageFields(IMAGE_ROOTS.richText),
      area('richText', 'Rich Text HTML', 10, { mono: true, convertPastedText: true }),
      ...CTA_FIELDS,
    ],
  },
  'brightcove-video-with-optional-richtext': {
    label: 'Brightcove Video',
    element: 'Brightcove Video With Optional Rich Text',
    defaults: { videoId: '', playlistId: '', ...OPT_TITLE_DEFAULTS, ...CTA_DEFAULTS },
    options: [
      'Narrow width layout', 'Fixed Column Width', ...SPACING, 'Video/Playlist last layout', '2 Column Layout',
      'Theme', 'Anchor ID',
    ],
    schema: 'brightcove',
    fields: [
      t('videoId', 'Video ID', { helperText: 'Provide Video ID or Playlist ID, not both' }),
      t('playlistId', 'Playlist ID'),
      ...OPT_TITLE_FIELDS,
      ...CTA_FIELDS,
    ],
  },
  'collection-brightcove-videos': {
    label: 'Video Collection',
    element: 'Collection Brightcove Videos',
    defaults: { ...OPT_TITLE_DEFAULTS, videos: [{ videoId: '', title: '', summary: '' }] },
    options: [...SPACING, 'Theme', 'Anchor ID'],
    custom: true,
  },
  'product-banner': {
    label: 'Product Banner',
    element: 'Product Banner',
    defaults: {
      title: '', subtitle: '', manufacturerLogo: '', ...IMAGE_DEFAULTS,
      targetExternal: '', targetInternal: '', targetAnchor: '', targetIcid: '', targetTarget: '',
      targetNoFollow: false, targetLegacy: false,
    },
    options: [],
    fields: [
      t('title', 'Title', { required: true }),
      t('subtitle', 'Subtitle'),
      t('manufacturerLogo', 'Manufacturer Logo (document path)', { full: true }),
      ...imageFields(IMAGE_ROOTS.productBanner),
      t('targetExternal', 'Target URL (External)', { full: true }),
      t('targetInternal', 'Target URL (Internal document path)', { full: true }),
      t('targetAnchor', 'Target Anchor ID'),
      t('targetIcid', 'Target ICID Tracking Code'),
      sel('targetTarget', 'Target', TARGETS),
      chk('targetNoFollow', 'Target NoFollow'),
      chk('targetLegacy', 'Target Has Legacy URL Params'),
    ],
  },
  'banner-standard': {
    label: 'Banner (Standard)',
    element: 'Banner Standard',
    defaults: {
      title: '', subtitle: '', ...IMAGE_DEFAULTS, flashStyle: '', flashText: '', manufacturer: '', ...CTA_DEFAULTS,
    },
    options: [],
    fields: [
      t('title', 'Title', { required: true }),
      t('subtitle', 'Subtitle'),
      ...imageFields(IMAGE_ROOTS.standardBanner),
      t('flashStyle', 'Flash Style', { type: 'combo', options: PICKLISTS.flashStyles, helperText: 'Set together with Flash Text' }),
      t('flashText', 'Flash Text'),
      t('manufacturer', 'Manufacturer (document path)', { full: true }),
      ...CTA_FIELDS,
    ],
  },
  'collection-product-banner': {
    label: 'Product Banner Collection',
    element: 'Collection Product Banner',
    defaults: { ...OPT_TITLE_DEFAULTS, links: [{ path: '' }] },
    options: [...SPACING, 'Image Format (standard banners only)', 'Theme', 'Anchor ID'],
    custom: true,
  },
  'collection-title-list': {
    label: 'Title List',
    element: 'Collection Title List',
    defaults: {
      ...OPT_TITLE_DEFAULTS,
      lists: [{
        iconName: '', iconLabel: '',
        links: [{ text: '', internalUrl: '', externalUrl: '', anchorId: '', trackingCode: '', target: '', noFollow: false, legacy: false }],
      }],
    },
    options: [...SPACING, 'Theme', 'Anchor ID'],
    custom: true,
  },
  'collection-banners': {
    label: 'Banner Collection',
    element: 'Collection Banners',
    defaults: { ...OPT_TITLE_DEFAULTS, banners: [{ path: '' }], ...CTA_DEFAULTS },
    options: [...SPACING, 'Image Format (standard banners only)', 'Theme', 'Anchor ID'],
    custom: true,
  },
};

// Predefined Component Options per type, taken from Page-Import-Template-V2. Editable per component.
const LIGHT = { Theme: 'Light', 'Anchor ID': '' };
const NO_SPACING = { 'Top Section Spacing': false, 'Bottom Section Spacing': false };
const DEFAULT_OPTIONS = {
  'manufacturer-storefront-header': { 'Border Colour': '#000000', ...LIGHT },
  'simple-header': { 'With Line/Border': false, 'Anchor ID': '' },
  'rich-text': {
    'Show more': false, 'Narrow width layout': false, 'Fixed Column Width': false, ...NO_SPACING, ...LIGHT,
  },
  'rich-text-with-optional-image': {
    'Narrow width layout': false, 'Column Layout': '2 Column Layout', 'Fixed Column Width': false,
    'Top Section Spacing': true, 'Bottom Section Spacing': true, 'Original size image': true,
    'Image last layout': false, ...LIGHT,
  },
  'brightcove-video-with-optional-richtext': {
    'Narrow width layout': false, 'Fixed Column Width': false, ...NO_SPACING,
    'Video/Playlist last layout': false, '2 Column Layout': false, ...LIGHT,
  },
  'collection-brightcove-videos': { ...NO_SPACING, ...LIGHT },
  'collection-product-banner': { ...NO_SPACING, 'Image Format (standard banners only)': 'Large', ...LIGHT },
  'collection-title-list': { ...NO_SPACING, ...LIGHT },
  'collection-banners': {
    'Top Section Spacing': true, 'Bottom Section Spacing': true, 'Image Format (standard banners only)': 'Large', ...LIGHT,
  },
};
Object.entries(DEFAULT_OPTIONS).forEach(([type, opts]) => {
  COMPONENT_TYPES[type].defaultOptions = opts;
});

// Short names used in generated document names: <base>-<short>-<title-slug>.
export const SHORT_NAMES = {
  'manufacturer-storefront-header': 'storefront',
  'simple-header': 'header',
  'rich-text': 'text',
  'rich-text-with-optional-image': 'text-img',
  'brightcove-video-with-optional-richtext': 'video',
  'collection-brightcove-videos': 'videos',
  'product-banner': 'pbanner',
  'collection-product-banner': 'pbanners',
  'collection-title-list': 'titlelist',
  'collection-banners': 'banners',
  'banner-standard': 'banner',
};

export const ADDABLE_TYPES = Object.keys(COMPONENT_TYPES).filter((k) => !COMPONENT_TYPES[k].fixed);

