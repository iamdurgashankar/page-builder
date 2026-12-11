import React from 'react';
import { Alert, Snackbar } from '@mui/material';
import { useUiStore } from '../store/useUiStore';

export default function Toaster() {
  const toast = useUiStore((s) => s.toast);
  const closeToast = useUiStore((s) => s.closeToast);
  return (
    <Snackbar open={toast.open} autoHideDuration={4000} onClose={closeToast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
      <Alert severity={toast.severity} variant="filled" onClose={closeToast}>{toast.message}</Alert>
    </Snackbar>
  );
}
