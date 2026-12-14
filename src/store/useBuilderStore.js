import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { arrayMove } from '@dnd-kit/sortable';
import { COMPONENT_TYPES, DEFAULT_REGIONS, DEFAULT_SITE, SHORT_NAMES, defaultPagePath } from '../constants/componentTypes';
import { clone, uid } from '../utils/helpers';

// /root/pages/category/slug -> /root/category/slug/slug ; component documents are `${base}-<name>`.
export const baseOf = (pagePath) => {
  const m = (pagePath || '').match(/^(.*)\/pages\/(.+)\/([^/]+)$/);
  return m ? `${m[1].replace(/^\/cms(?=\/content\/)/, '')}/${m[2]}/${m[3]}/${m[3]}` : `${pagePath || ''}/page`;
};

const MAX_SLUG = 24;
export const slugify = (text) => {
  const words = String(text || '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .split('-').filter(Boolean);
  let out = '';
  for (const w of words) {
    const next = out ? `${out}-${w}` : w;
    if (next.length > MAX_SLUG) return out || w.slice(0, MAX_SLUG);
    out = next;
  }
  return out;
};

// Page Meta path is the anchor: <root>/common/<cat>/<slug>/<slug>-page-meta
const baseFromMeta = (metaPath) => (metaPath || '').replace(/-page-meta$/, '');
const pagePathFromMeta = (metaPath) => {
  const m = (metaPath || '').match(/^(.*?\/common)\/(.+)\/([^/]+)\/[^/]+$/);
  return m ? `/cms${m[1].replace(/^\/cms(?=\/content\/)/, '')}/pages/${m[2]}/${m[3]}` : null;
};

// Re-points every path in the state from one site folder to another (rich text HTML is left alone).
const swapSite = (value, from, to) => {
  if (typeof value === 'string') return value.split(`/documents/${from}/`).join(`/documents/${to}/`);
  if (Array.isArray(value)) return value.map((v) => swapSite(v, from, to));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === 'richText' ? v : swapSite(v, from, to)]));
  }
  return value;
};

// Renames every auto-named component from its type and title; manually edited paths are kept.
const resync = (s) => {
  const base = baseFromMeta(s.pageMeta.documentPath);
  const taken = new Set([s.page.documentPath, s.pageMeta.documentPath]);
  s.components.forEach((c) => c.pathCustom && taken.add(c.documentPath));
  const components = s.components.map((c) => {
    if (c.pathCustom) return c;
    const stem = [`${base}-${SHORT_NAMES[c.type] || c.type}`, slugify(c.data?.title)].filter(Boolean).join('-');
    let path = stem;
    for (let n = 2; taken.has(path); n++) path = `${stem}-${n}`;
    taken.add(path);
    return path === c.documentPath ? c : { ...c, documentPath: path };
  });
  return { ...s, components };
};

const hasContent = (s) =>
  s.components.length > 0 || !!(s.page.title || s.pageMeta.pageTitle || s.pageMeta.metaDescription);

const archiveEntry = (s) => ({
  id: uid(),
  name: s.page.title || s.pageMeta.pageTitle || s.page.documentPath.split('/').pop() || 'Untitled page',
  archivedAt: new Date().toISOString(),
  snapshot: clone(selectSnapshot(s)),
});

const initialState = (site = DEFAULT_SITE) => {
  const base = baseOf(defaultPagePath(site));
  return {
    site,
    regions: clone(DEFAULT_REGIONS),
    page: { documentPath: defaultPagePath(site), ...clone(COMPONENT_TYPES['page-standard'].defaults) },
    pageMeta: { documentPath: `${base}-page-meta`, ...clone(COMPONENT_TYPES['page-standard-meta'].defaults) },
    components: [],
    archive: [],
    selectedId: 'page',
    dirty: false,
  };
};

const freshPage = (s, archive = s.archive) => {
  const site = s.regions.find((r) => r.enabled && r.site.trim())?.site.trim() || s.site;
  return { ...initialState(site), regions: s.regions, archive };
};

export const useBuilderStore = create(
  persist(
    (set) => ({
      ...initialState(),

      select: (selectedId) => set({ selectedId }),
      setPage: (patch) =>
        set((s) => {
          const next = { ...s.page, ...patch };
          if (patch.documentPath === undefined || patch.documentPath === s.page.documentPath) return { page: next, dirty: true };
          const pageMeta = { ...s.pageMeta, documentPath: `${baseOf(patch.documentPath)}-page-meta` };
          return { ...resync({ ...s, page: next, pageMeta }), dirty: true };
        }),
      setPageMeta: (patch) =>
        set((s) => {
          const pageMeta = { ...s.pageMeta, ...patch };
          if (patch.documentPath === undefined || patch.documentPath === s.pageMeta.documentPath) return { pageMeta, dirty: true };
          const pagePath = pagePathFromMeta(patch.documentPath);
          const page = pagePath ? { ...s.page, documentPath: pagePath } : s.page;
          return { ...resync({ ...s, page, pageMeta }), dirty: true };
        }),
      // The authoring paths follow the first ticked region; export still emits one block per ticked region.
      setRegions: (regions) =>
        set((s) => {
          const first = regions.find((r) => r.enabled && r.site.trim());
          const to = first?.site.trim();
          if (!to || to === s.site) return { regions, dirty: true };
          const { page, pageMeta, components } = swapSite({ page: s.page, pageMeta: s.pageMeta, components: s.components }, s.site, to);
          return { regions, site: to, page, pageMeta, components, dirty: true };
        }),

      addComponent: (type) =>
        set((s) => {
          const comp = {
            id: uid(),
            type,
            label: '',
            documentPath: '',
            pathCustom: false,
            referenceOnly: false,
            options: clone(COMPONENT_TYPES[type].defaultOptions || {}),
            data: clone(COMPONENT_TYPES[type].defaults),
          };
          return { ...resync({ ...s, components: [...s.components, comp] }), selectedId: comp.id, dirty: true };
        }),

      // Appends parsed blueprints [{type, data}] as editable components.
      addBlueprints: (items) =>
        set((s) => {
          const added = items
            .filter((b) => COMPONENT_TYPES[b.type])
            .map((b) => ({
              id: uid(),
              type: b.type,
              label: '',
              documentPath: '',
              pathCustom: false,
              referenceOnly: false,
              options: clone(COMPONENT_TYPES[b.type].defaultOptions || {}),
              data: { ...clone(COMPONENT_TYPES[b.type].defaults), ...b.data },
            }));
          if (!added.length) return s;
          return { ...resync({ ...s, components: [...s.components, ...added] }), selectedId: added[0].id, dirty: true };
        }),

      // Starts a fresh page (current one is archived) with paths, meta and layout prefilled.
      applyQuickStart: ({ pageTitle, pagePath, metaPath, metaDescription, keywords, logoPath }, types) => {
        useBuilderStore.getState().reset();
        set((s) => {
          const comps = types.map((type) => ({
            id: uid(),
            type,
            label: '',
            documentPath: '',
            pathCustom: false,
            referenceOnly: false,
            options: clone(COMPONENT_TYPES[type].defaultOptions || {}),
            data: {
              ...clone(COMPONENT_TYPES[type].defaults),
              ...(type === 'manufacturer-storefront-header' ? { manufacturerLogo: logoPath } : {}),
            },
          }));
          const next = {
            ...s,
            page: { ...s.page, documentPath: pagePath, title: pageTitle },
            pageMeta: { ...s.pageMeta, documentPath: metaPath, pageTitle, metaDescription, keywords },
            components: comps,
          };
          return { ...resync(next), selectedId: 'page', dirty: true };
        });
      },

      removeComponent: (id) =>
        set((s) => ({
          ...resync({ ...s, components: s.components.filter((c) => c.id !== id) }),
          selectedId: s.selectedId === id ? 'page' : s.selectedId,
          dirty: true,
        })),

      duplicateComponent: (id) =>
        set((s) => {
          const idx = s.components.findIndex((c) => c.id === id);
          if (idx < 0) return s;
          const copy = { ...clone(s.components[idx]), id: uid(), documentPath: '', pathCustom: false };
          const components = [...s.components];
          components.splice(idx + 1, 0, copy);
          return { ...resync({ ...s, components }), selectedId: copy.id, dirty: true };
        }),

      moveComponent: (fromId, toId) =>
        set((s) => {
          const from = s.components.findIndex((c) => c.id === fromId);
          const to = s.components.findIndex((c) => c.id === toId);
          if (from < 0 || to < 0 || from === to) return s;
          return { ...resync({ ...s, components: arrayMove(s.components, from, to) }), dirty: true };
        }),

      updateComponent: (id, patch) =>
        set((s) => ({ components: s.components.map((c) => (c.id === id ? { ...c, ...patch } : c)), dirty: true })),

      updateComponentData: (id, dataPatch) =>
        set((s) => ({
          ...resync({
            ...s,
            components: s.components.map((c) => (c.id === id ? { ...c, data: { ...c.data, ...dataPatch } } : c)),
          }),
          dirty: true,
        })),

      // Back to the generated <base>-<type>-<title> name.
      autoNameComponent: (id) =>
        set((s) => ({
          ...resync({ ...s, components: s.components.map((c) => (c.id === id ? { ...c, pathCustom: false } : c)) }),
          dirty: true,
        })),

      setComponentOption: (id, name, value) =>
        set((s) => ({
          components: s.components.map((c) => (c.id === id ? { ...c, options: { ...c.options, [name]: value } } : c)),
          dirty: true,
        })),

      loadState: ({ site, regions, page, pageMeta, components }) => {
        const base = initialState();
        set({
          site: site || base.site,
          regions: regions || base.regions,
          page: { ...base.page, ...page },
          pageMeta: { ...base.pageMeta, ...pageMeta },
          components: (components || [])
            .filter((c) => COMPONENT_TYPES[c.type] && !COMPONENT_TYPES[c.type].fixed)
            .map((c) => ({
              referenceOnly: false,
              label: '',
              ...c,
              id: c.id || uid(),
              options: c.options || {},
              data: { ...clone(COMPONENT_TYPES[c.type].defaults), ...c.data },
            })),
          selectedId: 'page',
          dirty: false,
        });
      },

      // New page: the current one (if it has content) is saved to the archive first.
      reset: () =>
        set((s) => {
          const archive = hasContent(s) ? [archiveEntry(s), ...s.archive] : s.archive;
          return freshPage(s, archive);
        }),
      discardCurrentPage: () => set((s) => freshPage(s)),
      markSaved: () => set({ dirty: false }),

      // Loads an archived page into the editor (archiving the current one) and removes it from the archive.
      restoreArchived: (id) => {
        const s = useBuilderStore.getState();
        const entry = s.archive.find((a) => a.id === id);
        if (!entry) return;
        const archive = s.archive.filter((a) => a.id !== id);
        s.loadState(entry.snapshot);
        useBuilderStore.setState({ archive: hasContent(s) ? [archiveEntry(s), ...archive] : archive });
      },
      deleteArchived: (id) => set((s) => ({ archive: s.archive.filter((a) => a.id !== id) })),
      clearArchive: () => set({ archive: [] }),
    }),
    {
      name: 'npi-page-builder-v3',
      partialize: ({ site, regions, page, pageMeta, components, selectedId, dirty, archive }) => ({
        site, regions, page, pageMeta, components, selectedId, dirty, archive,
      }),
    }
  )
);

export const selectSnapshot = (s) => ({
  site: s.site, regions: s.regions, page: s.page, pageMeta: s.pageMeta, components: s.components,
});
