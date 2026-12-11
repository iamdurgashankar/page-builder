import React, { useCallback, useState } from 'react';
import { Box, Paper } from '@mui/material';
import AppHeader from '../components/AppHeader';

const panelSx = { overflowY: 'auto', borderRadius: 0, minHeight: 0 };
const KEY = 'npi-properties-width';
const MIN = 300;
const MAX = 720;

export default function DashboardLayout({ left, center, right, onNewPage }) {
  const [width, setWidth] = useState(() => Number(localStorage.getItem(KEY)) || 420);

  // Drag the handle to resize the Properties panel; the width is remembered.
  const startResize = useCallback((e) => {
    e.preventDefault();
    const onMove = (ev) => {
      const w = Math.min(MAX, Math.max(MIN, window.innerWidth - ev.clientX));
      setWidth(w);
      localStorage.setItem(KEY, String(w));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, []);

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppHeader onNewPage={onNewPage} />
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: `280px minmax(0, 1fr) ${width}px` },
          gridAutoRows: { xs: 'minmax(320px, auto)', md: 'auto' },
          overflowY: { xs: 'auto', md: 'hidden' },
          gap: '1px',
          bgcolor: 'divider',
        }}
      >
        <Paper sx={panelSx}>{left}</Paper>
        <Paper sx={{ ...panelSx, p: 3 }}>{center}</Paper>
        <Paper sx={{ ...panelSx, position: 'relative' }}>
          <Box
            onMouseDown={startResize}
            title="Drag to resize"
            sx={{
              display: { xs: 'none', md: 'block' }, position: 'absolute', left: 0, top: 0, bottom: 0, width: 6,
              cursor: 'col-resize', zIndex: 1, '&:hover': { bgcolor: 'primary.main', opacity: 0.4 },
            }}
          />
          {right}
        </Paper>
      </Box>
    </Box>
  );
}
