import { COMPONENT_TYPES } from '../constants/componentTypes';
import { MAX_BANNERS, MAX_PRODUCT_LINKS, MAX_TITLED_LISTS, MAX_VIDEOS, listLinkCapacity } from '../constants/templateColumns';
import { SCHEMAS } from '../utils/schemas';

const blank = (v) => !v || !String(v).trim();

// [image keys, alt key, alt label]
const IMAGE_ALT_RULES = [
  [['imagePath', 'commerceImage'], 'altText', 'Alt Text'],
  [['backgroundImage', 'backgroundCommerceImage'], 'backgroundAlt', 'Background Alt Text'],
];

/** Returns [{ severity: 'error'|'warning', targetId, where, message }]. */
export function validateState({ page, pageMeta, components, regions }) {
  const issues = [];
  const add = (severity, targetId, where, message) => issues.push({ severity, targetId, where, message });

  if (blank(page.documentPath)) add('error', 'page', 'Page', 'Document path is required');
  else if (!page.documentPath.includes('/pages/')) {
    add('error', 'page', 'Page', 'Document path must contain "/pages/" (the importer derives the content root from it)');
  }
  if (blank(page.title) && blank(pageMeta.pageTitle)) add('error', 'page', 'Page', 'Page title is required');
  if (blank(pageMeta.documentPath) && blank(page.seoMetaLink)) add('error', 'meta', 'Page Meta', 'Document path is required');
  if (blank(pageMeta.metaDescription)) add('warning', 'meta', 'Page Meta', 'Meta description is empty');

  const owners = new Map();
  const track = (path, id, where) => {
    if (blank(path)) return;
    const key = path.trim();
    if (owners.has(key)) add('error', id, where, `Duplicate document path "${key}" (also used by ${owners.get(key)})`);
    else owners.set(key, where);
  };
  track(page.documentPath, 'page', 'Page');
  if (blank(page.seoMetaLink)) track(pageMeta.documentPath, 'meta', 'Page Meta');

  const cardHasImage = !blank(pageMeta.cardImage) || !blank(pageMeta.cardCommerceImage);
  if (cardHasImage && blank(pageMeta.cardAltText)) add('error', 'meta', 'Page Meta', 'Missing Alt Text for card image');

  components.forEach((c, i) => {
    const def = COMPONENT_TYPES[c.type];
    const where = `#${i + 1} ${c.label || def.label}`;
    const d = c.data;
    if (blank(c.documentPath)) add('error', c.id, where, 'Document path is required');
    else track(c.documentPath, c.id, where);
    if (c.referenceOnly) return;

    if (d.richTextDraft != null) {
      add('error', c.id, where, 'Convert the rich text draft to HTML before exporting');
    }

    def.fields
      ?.filter((f) => f.required)
      .forEach((f) => blank(d[f.name]) && add('error', c.id, where, `${f.label} is required`));

    for (const [imageKeys, altKey, altLabel] of IMAGE_ALT_RULES) {
      if (imageKeys.some((k) => !blank(d[k])) && blank(d[altKey])) add('error', c.id, where, `Missing ${altLabel} for image`);
    }
    if (!blank(d.imagePath) && !blank(d.commerceImage)) {
      add('warning', c.id, where, 'Both Image Path and Commerce Image set; the importer uses the Commerce Image');
    }

    if (def.schema) {
      try {
        SCHEMAS[def.schema].validateSync(d, { abortEarly: false });
      } catch (e) {
        e.errors.forEach((m) => add('error', c.id, where, m));
      }
    }
    if (c.type === 'brightcove-video-with-optional-richtext' && blank(d.videoId) && blank(d.playlistId)) {
      add('error', c.id, where, 'Missing Video ID (or Playlist ID)');
    }
    if (c.type === 'banner-standard' && blank(d.flashStyle) !== blank(d.flashText)) {
      add('warning', c.id, where, 'Flash Style and Flash Text must both be set (the importer skips/warns otherwise)');
    }
    if (c.type === 'collection-brightcove-videos') {
      const videos = d.videos || [];
      if (!videos.length) add('error', c.id, where, 'At least one video is required');
      videos.forEach((v, k) => blank(v.videoId) && add('error', c.id, where, `Video ${k + 1}: missing Video ID`));
    }
    if (c.type === 'collection-title-list') {
      (d.lists || []).forEach((l, k) => {
        if (blank(l.iconName)) add('warning', c.id, where, `List ${k + 1}: icon name is empty`);
        if (blank(l.iconLabel)) add('warning', c.id, where, `List ${k + 1}: icon label is empty`);
        if (!(l.links || []).some((x) => !blank(x.text) || !blank(x.internalUrl) || !blank(x.externalUrl))) {
          add('warning', c.id, where, `List ${k + 1}: no links`);
        }
      });
    }
    if (c.type === 'collection-product-banner' && !(d.links || []).some((l) => !blank(l.path))) {
      add('warning', c.id, where, 'No product banner links selected');
    }
    if (c.type === 'collection-banners' && !(d.banners || []).some((b) => !blank(b.path))) {
      add('warning', c.id, where, 'No banners selected');
    }

    limit(c, where, d.videos, MAX_VIDEOS, 'videos', add);
    limit(c, where, d.links, MAX_PRODUCT_LINKS, 'product banner links', add);
    limit(c, where, d.banners, MAX_BANNERS, 'banners', add);
    limit(c, where, d.lists, MAX_TITLED_LISTS, 'titled lists', add);
    (d.lists || []).forEach((l, k) => limit(c, where, l.links, listLinkCapacity(k + 1), `links in list ${k + 1}`, add));
  });

  if (regions && !regions.some((r) => r.enabled && r.site.trim())) {
    add('error', 'page', 'Regions', 'Enable at least one region to export');
  }

  return issues;
}

function limit(c, where, arr, max, label, add) {
  if (arr && arr.length > max) add('error', c.id, where, `At most ${max} ${label} are supported`);
}
