import React, { useMemo, useState } from 'react';
import { Box, Button, CssBaseline, Dialog, DialogActions, DialogContent, DialogTitle, TextField, ThemeProvider, Typography } from '@mui/material';
import BuilderPage from './pages/BuilderPage';
import Toaster from './components/Toaster';
import { useUiStore } from './store/useUiStore';
import { useBuilderStore } from './store/useBuilderStore';
import { createAppTheme } from './utils/theme';

export default function App() {
  const mode = useUiStore((s) => s.mode);
  const theme = useMemo(() => createAppTheme(mode), [mode]);
  const [welcomeOpen, setWelcomeOpen] = useState(() => {
    try {
      return window.localStorage.getItem('npi-page-builder-v3') === null;
    } catch (error) {
      console.warn('Unable to check saved pages in local storage:', error);
      return false;
    }
  });
  const [pageName, setPageName] = useState('');
  const promptForNewPage = () => {
    setPageName('');
    setWelcomeOpen(true);
  };
  const start = (event) => {
    event.preventDefault();
    const title = pageName.trim();
    if (!title) return;
    useBuilderStore.getState().setPage({ title });
    setWelcomeOpen(false);
  };
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BuilderPage onNewPage={promptForNewPage} />
      <Toaster />
      <Dialog open={welcomeOpen} onClose={() => setWelcomeOpen(false)} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={start}>
          <DialogTitle>Welcome to Page Builder</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Give your page a name to get started. You can change it later.
            </Typography>
            <TextField autoFocus fullWidth required label="Page name" placeholder="e.g. Factory Automation"
              value={pageName} onChange={(event) => setPageName(event.target.value)} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setWelcomeOpen(false)}>Skip</Button>
            <Button type="submit" variant="contained" disabled={!pageName.trim()}>Start building</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </ThemeProvider>
  );
}
