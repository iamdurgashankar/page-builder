import React, { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel,
  IconButton, List, ListItemButton, ListItemText, Stack, TextField, Tooltip, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import { uid } from '../utils/helpers';
import { definitionError, readDefinitions, writeDefinitions } from '../utils/componentDefinitions';

const newDefinition = () => ({ id: uid(), name: '', documentType: '', nodeType: '', catalogPath: '', fields: [] });
const newField = () => ({ id: uid(), name: '', path: '', type: '', column: '', required: false, multiple: false });

export default function ComponentDefinitionsDialog({ open, onClose }) {
  const [definitions, setDefinitions] = useState([]);
  const [draft, setDraft] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft(null);
    setDirty(false);
    setStorageReady(false);
    try {
      setDefinitions(readDefinitions(window.localStorage));
      setError('');
      setStorageReady(true);
    } catch (e) {
      setError(`Unable to load component definitions: ${e.message}`);
    }
  }, [open]);

  const canLeave = () => !dirty || window.confirm('Discard unsaved changes to this definition?');
  const close = () => { if (canLeave()) onClose(); };
  const select = (item) => {
    if (!canLeave()) return;
    setDraft(item);
    setDirty(false);
    setError('');
  };
  const update = (patch) => {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
    setError('');
  };
  const updateField = (id, patch) => update({
    fields: draft.fields.map((field) => field.id === id ? { ...field, ...patch } : field),
  });
  const save = () => {
    const problem = definitionError(draft, definitions);
    if (problem) { setError(problem); return; }
    const saved = { ...draft, name: draft.name.trim(), documentType: draft.documentType.trim() };
    const next = definitions.some((item) => item.id === saved.id)
      ? definitions.map((item) => item.id === saved.id ? saved : item)
      : [...definitions, saved];
    try {
      writeDefinitions(window.localStorage, next);
      setDefinitions(next);
      setDraft(saved);
      setDirty(false);
      setError('');
    } catch (e) {
      setError(`Unable to save component definitions: ${e.message}`);
    }
  };
  const remove = () => {
    const saved = definitions.some((item) => item.id === draft.id);
    if (!window.confirm(saved ? `Delete the "${draft.name}" definition?` : 'Discard this new definition?')) return;
    if (saved) {
      const next = definitions.filter((item) => item.id !== draft.id);
      try {
        writeDefinitions(window.localStorage, next);
        setDefinitions(next);
      } catch (e) {
        setError(`Unable to delete component definition: ${e.message}`);
        return;
      }
    }
    setDraft(null);
    setDirty(false);
    setError('');
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="lg">
      <DialogTitle>Generate import Groovy script</DialogTitle>
      <DialogContent dividers>
        <Alert severity="info" sx={{ mb: 2 }}>
          These are local drafts for future configuration. They do not create CMS types, appear in Add, change XLSX exports,
          or generate Groovy scripts. They are saved in this browser and are not included in page JSON exports.
        </Alert>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '230px minmax(0, 1fr)' }, gap: 2 }}>
          <Box>
            <Button fullWidth variant="outlined" startIcon={<AddIcon />} disabled={!storageReady}
              onClick={() => select(newDefinition())}>New definition</Button>
            <List dense>
              {definitions.map((item) => (
                <ListItemButton key={item.id} selected={draft?.id === item.id} onClick={() => select(item)}>
                  <ListItemText primary={item.name} secondary={item.documentType} />
                </ListItemButton>
              ))}
            </List>
            {!definitions.length && <Typography variant="caption" color="text.secondary">No saved definitions yet.</Typography>}
          </Box>
          {draft ? (
            <Stack spacing={2}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="subtitle1" fontWeight={600}>{draft.name || 'New definition'}{dirty ? ' *' : ''}</Typography>
                <Tooltip title="Delete definition">
                  <IconButton aria-label="Delete definition" color="error" onClick={remove}><DeleteIcon /></IconButton>
                </Tooltip>
              </Stack>
              <TextField required label="Component name" value={draft.name} onChange={(e) => update({ name: e.target.value })} />
              <TextField required label="Document type" value={draft.documentType} onChange={(e) => update({ documentType: e.target.value })}
                helperText="Importer document type, for example page-header" />
              <TextField label="CMS node type" value={draft.nodeType} onChange={(e) => update({ nodeType: e.target.value })}
                placeholder="premierfarnellbrxm:pageheader" />
              <TextField label="Component catalog path" value={draft.catalogPath} onChange={(e) => update({ catalogPath: e.target.value })} />
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="subtitle2">Fields ({draft.fields.length})</Typography>
                <Button startIcon={<AddIcon />} onClick={() => update({ fields: [...draft.fields, newField()] })}>Add field</Button>
              </Stack>
              {draft.fields.map((field, index) => (
                <Box key={field.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2 }}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                    <Typography variant="subtitle2">Field {index + 1}</Typography>
                    <IconButton aria-label={`Remove field ${index + 1}`} color="error" size="small"
                      onClick={() => update({ fields: draft.fields.filter((item) => item.id !== field.id) })}><DeleteIcon /></IconButton>
                  </Stack>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
                    <TextField required label="Field name" value={field.name} onChange={(e) => updateField(field.id, { name: e.target.value })} />
                    <TextField label="CMS property / path" value={field.path} onChange={(e) => updateField(field.id, { path: e.target.value })} />
                    <TextField label="CMS field type" value={field.type} onChange={(e) => updateField(field.id, { type: e.target.value })} />
                    <TextField label="CSV column" value={field.column} onChange={(e) => updateField(field.id, { column: e.target.value })} />
                  </Box>
                  <FormControlLabel label="Required" control={<Checkbox checked={field.required} onChange={(e) => updateField(field.id, { required: e.target.checked })} />} />
                  <FormControlLabel label="Multiple values" control={<Checkbox checked={field.multiple} onChange={(e) => updateField(field.id, { multiple: e.target.checked })} />} />
                </Box>
              ))}
              <Box><Button variant="contained" onClick={save} disabled={!storageReady}>Save definition</Button></Box>
            </Stack>
          ) : (
            <Typography color="text.secondary">Create or select a definition to edit its document type and fields.</Typography>
          )}
        </Box>
      </DialogContent>
      <DialogActions><Button onClick={close}>Close</Button></DialogActions>
    </Dialog>
  );
}
