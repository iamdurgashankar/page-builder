import React from 'react';
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, List, ListItemButton, ListItemText, Chip,
} from '@mui/material';
import { useBuilderStore } from '../store/useBuilderStore';

export default function ValidationDialog({ open, issues, onClose }) {
  const select = useBuilderStore((s) => s.select);
  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.length - errors;
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Validation report</DialogTitle>
      <DialogContent dividers>
        {!issues.length ? (
          <Alert severity="success">No issues found. Ready to export.</Alert>
        ) : (
          <>
            <Alert severity={errors ? 'error' : 'warning'} sx={{ mb: 1 }}>
              {errors} error(s), {warnings} warning(s){errors ? ' — export is blocked until errors are fixed.' : '.'}
            </Alert>
            <List dense>
              {issues.map((i, k) => (
                <ListItemButton key={k} onClick={() => { select(i.targetId); onClose(); }}>
                  <Chip size="small" label={i.severity} color={i.severity === 'error' ? 'error' : 'warning'} sx={{ mr: 1.5 }} />
                  <ListItemText primary={i.message} secondary={i.where} />
                </ListItemButton>
              ))}
            </List>
          </>
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}
