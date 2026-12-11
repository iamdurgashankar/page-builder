import React from 'react';
import {
  Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, TextField, Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import { useBuilderStore } from '../store/useBuilderStore';
import { uid } from '../utils/helpers';

export default function RegionsDialog({ open, onClose }) {
  const regions = useBuilderStore((s) => s.regions);
  const setRegions = useBuilderStore((s) => s.setRegions);
  const update = (id, patch) => setRegions(regions.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Regions</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Author the page once. Each ticked region gets its own Page / Page Meta / component rows in the same XLSX.
          Documents use <code>/content/path/content/documents/&lt;site&gt;/common/…</code> and pages use
          <code> /cms/content/path/content/documents/&lt;site&gt;/common/pages/…</code>; the site folder is swapped per region.
        </Typography>
        <Stack spacing={1.5}>
          {regions.map((r) => (
            <Stack key={r.id} direction="row" spacing={1} alignItems="center">
              <Checkbox checked={r.enabled} onChange={(e) => update(r.id, { enabled: e.target.checked })} />
              <TextField size="small" label="Region" value={r.label} onChange={(e) => update(r.id, { label: e.target.value })} />
              <TextField size="small" label="Site folder" value={r.site} onChange={(e) => update(r.id, { site: e.target.value })}
                helperText={r.site ? `/documents/${r.site}/common/…` : ' '} />
              <IconButton color="error" onClick={() => setRegions(regions.filter((x) => x.id !== r.id))}>
                <DeleteIcon />
              </IconButton>
            </Stack>
          ))}
        </Stack>
        <Button startIcon={<AddIcon />} sx={{ mt: 2 }}
          onClick={() => setRegions([...regions, { id: uid(), label: 'New region', site: '', enabled: false }])}>
          Add region
        </Button>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Done</Button></DialogActions>
    </Dialog>
  );
}
