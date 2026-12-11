import React from 'react';
import { Box, Button, Checkbox, Divider, FormControlLabel, MenuItem, TextField, Typography } from '@mui/material';
import { useBuilderStore } from '../store/useBuilderStore';
import { COMPONENT_TYPES, OPTION_DEFS, pageRoot, siteRoot } from '../constants/componentTypes';

const Section = ({ children }) => (
  <Typography variant="overline" color="text.secondary" component="div" sx={{ mt: 1 }}>
    {children}
  </Typography>
);

const KNOWN_PREFIX = /^(\/cms)?\/content\/path\/content\/documents\/[^/]+\/common\/(pages\/)?/;

// The root up to /common/ (documents) or /common/pages/ (pages) is fixed; only the rest is typed.
function PathField({ value, onChange, kind, helperText, error }) {
  const site = useBuilderStore((s) => s.site);
  const prefix = `${kind === 'page' ? pageRoot(site) : siteRoot(site)}/`;
  const suffix = (value || '').startsWith(prefix) ? value.slice(prefix.length) : (value || '').replace(KNOWN_PREFIX, '');
  return (
    <Box sx={{ display: 'grid', gap: 0.5 }}>
      <Typography variant="caption" color="text.secondary">Fixed root</Typography>
      <Typography variant="caption" sx={{ wordBreak: 'break-all', fontFamily: 'monospace', p: 0.75, borderRadius: 1, bgcolor: 'action.hover' }}>
        {prefix}
      </Typography>
      <TextField
        label={kind === 'page' ? 'Page path (after /pages/)' : 'Document path (after /common/)'}
        required
        multiline
        value={suffix}
        error={error || !suffix.trim()}
        helperText={helperText}
        onChange={(e) => onChange(prefix + e.target.value.replace(KNOWN_PREFIX, '').replace(/^\/+/, ''))}
      />
    </Box>
  );
}

// Read-only list of the final path in every ticked region, so you can confirm what will be exported.
function RegionPaths({ path }) {
  const regions = useBuilderStore((s) => s.regions);
  const site = useBuilderStore((s) => s.site);
  const active = regions.filter((r) => r.enabled && r.site.trim());
  if (!path || !active.length) return null;
  return (
    <>
      <Section>Paths per region ({active.length})</Section>
      {active.map((r) => (
        <Box key={r.id} sx={{ p: 1, borderRadius: 1, border: 1, borderColor: 'divider' }}>
          <Typography variant="caption" fontWeight={600} color="primary">{r.label} · {r.site}</Typography>
          <Typography variant="caption" component="div" sx={{ wordBreak: 'break-all', fontFamily: 'monospace' }}>
            {path.split(`/documents/${site}/`).join(`/documents/${r.site.trim()}/`)}
          </Typography>
        </Box>
      ))}
    </>
  );
}

export default function PropertiesPanel() {
  const selectedId = useBuilderStore((s) => s.selectedId);
  const page = useBuilderStore((s) => s.page);
  const pageMeta = useBuilderStore((s) => s.pageMeta);
  const comp = useBuilderStore((s) => s.components.find((c) => c.id === s.selectedId));
  const { setPage, setPageMeta, updateComponent, setComponentOption, autoNameComponent } = useBuilderStore.getState();

  if (selectedId === 'page' || selectedId === 'meta') {
    const isPage = selectedId === 'page';
    const doc = isPage ? page : pageMeta;
    return (
      <Box sx={{ p: 2, display: 'grid', gap: 1.5 }}>
        <Typography variant="subtitle1" fontWeight={600}>Properties</Typography>
        <Section>Document</Section>
        <PathField
          kind={isPage ? 'page' : 'doc'}
          value={doc.documentPath}
          onChange={(documentPath) => (isPage ? setPage : setPageMeta)({ documentPath })}
          helperText={isPage ? 'Derived from the Page Meta path (edit there, or here to re-base everything)' : 'Anchor: the page path and all component paths follow this one'}
        />
        <RegionPaths path={doc.documentPath} />
        <Typography variant="caption" color="text.secondary">
          {COMPONENT_TYPES[isPage ? 'page-standard' : 'page-standard-meta'].element}
        </Typography>
      </Box>
    );
  }
  if (!comp) return <Box sx={{ p: 2 }}><Typography color="text.secondary">Nothing selected</Typography></Box>;

  const names = COMPONENT_TYPES[comp.type].options || [];
  return (
    <Box sx={{ p: 2, display: 'grid', gap: 1.5 }}>
      <Typography variant="subtitle1" fontWeight={600}>Properties</Typography>
      <Section>Document</Section>
      <TextField label="Display label" value={comp.label} placeholder={COMPONENT_TYPES[comp.type].label}
        onChange={(e) => updateComponent(comp.id, { label: e.target.value })} />
      <PathField kind="doc" value={comp.documentPath}
        helperText={comp.pathCustom ? 'Custom path' : 'Auto: Page Meta path + type + title'}
        onChange={(documentPath) => updateComponent(comp.id, { documentPath, pathCustom: true })} />
      {comp.pathCustom && (
        <Button size="small" onClick={() => autoNameComponent(comp.id)}>Reset to auto name</Button>
      )}
      <RegionPaths path={comp.documentPath} />
      <FormControlLabel
        label="Reference document only"
        control={<Checkbox checked={!!comp.referenceOnly} onChange={(e) => updateComponent(comp.id, { referenceOnly: e.target.checked })} />}
      />
      <Typography variant="caption" color="text.secondary" sx={{ mt: -1 }}>
        Links an existing document to the page without creating or updating it.
      </Typography>
      {!!names.length && <Divider />}
      {!!names.length && <Section>Component options</Section>}
      {names.map((name) =>
        OPTION_DEFS[name].type === 'bool' ? (
          <FormControlLabel key={name} label={name}
            control={<Checkbox checked={comp.options[name] === true}
              onChange={(e) => setComponentOption(comp.id, name, e.target.checked)} />} />
        ) : OPTION_DEFS[name].type === 'select' ? (
          <TextField select key={name} label={name} value={comp.options[name] ?? ''}
            onChange={(e) => setComponentOption(comp.id, name, e.target.value)}>
            {OPTION_DEFS[name].choices.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
          </TextField>
        ) : (
          <TextField key={name} label={name} value={comp.options[name] ?? ''}
            onChange={(e) => setComponentOption(comp.id, name, e.target.value)} />
        )
      )}
    </Box>
  );
}
