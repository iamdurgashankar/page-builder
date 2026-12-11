import React, { useMemo, useState } from 'react';
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Switch, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material';
import { TEMPLATE_COLUMNS } from '../constants/templateColumns';
import { buildRows } from '../services/templateMapper';

export default function PreviewDialog({ open, state, onClose }) {
  const [all, setAll] = useState(false);
  const rows = useMemo(() => (open ? buildRows(state) : []), [open, state]);
  const columns = useMemo(() => {
    const idx = TEMPLATE_COLUMNS.map((_, i) => i);
    return all ? idx : idx.filter((i) => rows.some((r) => r[i] !== ''));
  }, [rows, all]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xl">
      <DialogTitle>Excel preview — “Page Import” ({rows.length} rows, {TEMPLATE_COLUMNS.length} columns)</DialogTitle>
      <DialogContent dividers>
        <FormControlLabel label="Show all template columns" control={<Switch checked={all} onChange={(e) => setAll(e.target.checked)} />} />
        <TableContainer sx={{ maxHeight: '65vh' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                {columns.map((i) => (
                  <TableCell key={i} sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}>{TEMPLATE_COLUMNS[i]}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r, n) => (
                <TableRow key={n} hover>
                  <TableCell>{n + 2}</TableCell>
                  {columns.map((i) => (
                    <TableCell key={i} sx={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r[i]}>
                      {r[i]}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Typography variant="caption" color="text.secondary">Row numbers match the exported worksheet (row 1 is the header).</Typography>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}
