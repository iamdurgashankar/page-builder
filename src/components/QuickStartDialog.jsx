import React, { useMemo, useState } from 'react';
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, List, ListItem, ListItemText, MenuItem,
  Stack, Tab, Tabs, TextField, Typography,
} from '@mui/material';
import { useBuilderStore } from '../store/useBuilderStore';
import { useUiStore } from '../store/useUiStore';
import { COMPONENT_TYPES } from '../constants/componentTypes';
import { PRESETS, deriveQuickStart, finishQuickStart } from '../services/quickStart';
import { parseContent } from '../services/contentParser';

function Wizard({ onClose, onDone, f, setF, hasPasteError, pastedCount }) {
  const site = useBuilderStore((s) => s.site);
  const set = (k) => (e) => setF((current) => ({ ...current, [k]: e.target.value }));
  const d = useMemo(() => deriveQuickStart({ site, ...f }), [site, f]);
  const hasContent = useBuilderStore((s) => s.components.length > 0 || !!(s.page.title || s.pageMeta.pageTitle || s.pageMeta.metaDescription));

  return (
    <>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Stack direction="row" spacing={2}>
            <TextField label="Supplier / Manufacturer" value={f.supplier} onChange={set('supplier')} fullWidth autoFocus placeholder="NXP" />
            <TextField label="Page name" value={f.pageName} onChange={set('pageName')} fullWidth placeholder="Factory Automation" />
          </Stack>
          <Stack direction="row" spacing={2}>
            <TextField label="Folder category" value={f.category} onChange={set('category')} sx={{ width: 180 }} helperText="e.g. sc (supplier campaigns)" />
            <TextField select label="Starter layout" value={f.preset} onChange={set('preset')} fullWidth>
              {Object.entries(PRESETS).map(([k, p]) => <MenuItem key={k} value={k}>{p.label}</MenuItem>)}
            </TextField>
          </Stack>
          <Alert severity="info" icon={false} sx={{ '& code': { wordBreak: 'break-all' } }}>
            <Typography variant="caption" component="div"><b>Page title:</b> {d.pageTitle || '—'}</Typography>
            <Typography variant="caption" component="div"><b>Page Meta:</b> <code>{d.metaPath}</code></Typography>
            <Typography variant="caption" component="div"><b>Page:</b> <code>{d.pagePath}</code></Typography>
            <Typography variant="caption" component="div">Components get names like <code>{d.metaPath.replace(/-page-meta$/, '')}-rich-text-…</code></Typography>
          </Alert>
          {hasContent && <Alert severity="warning">The current page will be moved to Archived.</Alert>}
          {pastedCount > 0 && <Alert severity="info">{pastedCount} pasted component(s) will be added to the new page.</Alert>}
          {hasPasteError && <Alert severity="error">{hasPasteError} Check the Paste content tab before creating the page.</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={(!f.supplier.trim() && !f.pageName.trim()) || !!hasPasteError} onClick={onDone}>Create page</Button>
      </DialogActions>
    </>
  );
}

function Paste({ onClose, onDone, text, setText, items, error, createPage }) {
  const hasContent = useBuilderStore((s) => s.components.length > 0 || !!(s.page.title || s.pageMeta.pageTitle || s.pageMeta.metaDescription));
  return (
    <>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Paste copy from Word, email, a web page (copy as HTML) or Markdown. Each heading starts a new Rich Text
          component; images (<code>![alt](url)</code> or &lt;img&gt;) turn it into Rich Text + Image. Everything stays editable.
        </Typography>
        <TextField multiline minRows={8} maxRows={14} fullWidth value={text} onChange={(e) => setText(e.target.value)}
          placeholder={'Key differentiators\n\nSafe, secure and connected...\n\nMotor drives\n\n- Efficient\n- Compact'} />
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        {createPage && (
          <Alert severity={hasContent ? 'warning' : 'info'} sx={{ mt: 2 }}>
            The wizard page will be created before adding this content.
            {hasContent && ' The current page will be moved to Archived.'}
          </Alert>
        )}
        {items.length > 0 && (
          <>
            <Typography variant="subtitle2" sx={{ mt: 2 }}>Preview – {items.length} component(s)</Typography>
            <List dense sx={{ maxHeight: 200, overflow: 'auto' }}>
              {items.map((it, i) => (
                <ListItem key={i} disableGutters>
                  <ListItemText primary={`${COMPONENT_TYPES[it.type].label}: ${it.data.title || '(no title)'}`}
                    secondary={(it.data.richText || '').replace(/<[^>]+>/g, ' ').slice(0, 90)} />
                </ListItem>
              ))}
            </List>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={!items.length || !!error} onClick={onDone}>Add to page</Button>
      </DialogActions>
    </>
  );
}

export default function QuickStartDialog({ open, onClose, initialTab = 0 }) {
  const [tab, setTab] = useState(initialTab);
  const [form, setForm] = useState({ supplier: '', pageName: '', category: 'sc', preset: 'supplier' });
  const [text, setText] = useState('');
  const { items, error } = useMemo(() => {
    if (!text.trim()) return { items: [], error: '' };
    try {
      const parsed = parseContent(text);
      return { items: parsed, error: parsed.length ? '' : 'No content could be extracted from the pasted text.' };
    } catch (e) {
      return { items: [], error: `Unable to parse pasted content: ${e.message}` };
    }
  }, [text]);
  React.useEffect(() => { if (open) setTab(initialTab); }, [open, initialTab]);
  const close = () => {
    setForm({ supplier: '', pageName: '', category: 'sc', preset: 'supplier' });
    setText('');
    onClose();
  };
  const finish = () => {
    const created = finishQuickStart(useBuilderStore, form, items);
    const message = created
      ? `New page created${items.length ? ` with ${items.length} pasted component(s)` : '. Fill in the highlighted content'}`
      : `Added ${items.length} component(s)`;
    useUiStore.getState().notify(message, 'success');
    close();
  };
  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="md">
      <DialogTitle sx={{ pb: 0 }}>Quick start</DialogTitle>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2 }}>
        <Tab label="New page wizard" />
        <Tab label="Paste content" />
      </Tabs>
      {tab === 0
        ? <Wizard onDone={finish} onClose={close} f={form} setF={setForm} hasPasteError={error} pastedCount={items.length} />
        : <Paste onClose={close} onDone={finish} text={text} setText={setText} items={items} error={error}
          createPage={!!(form.supplier.trim() || form.pageName.trim())} />}
    </Dialog>
  );
}
