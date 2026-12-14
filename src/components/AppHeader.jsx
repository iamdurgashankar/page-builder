import React, { useEffect, useRef, useState } from 'react';
import { AppBar, Box, Button, Chip, IconButton, Toolbar, Tooltip, Typography } from '@mui/material';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import DownloadIcon from '@mui/icons-material/FileDownload';
import UploadIcon from '@mui/icons-material/FileUpload';
import TableIcon from '@mui/icons-material/TableView';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import RestartIcon from '@mui/icons-material/RestartAlt';
import ClearIcon from '@mui/icons-material/DeleteSweepOutlined';
import { useBuilderStore, selectSnapshot } from '../store/useBuilderStore';
import { useUiStore } from '../store/useUiStore';
import { validateState } from '../services/validator';
import { exportXlsx } from '../services/excelExporter';
import { exportJson, readJsonFile } from '../services/jsonIO';
import ValidationDialog from './ValidationDialog';
import PreviewDialog from './PreviewDialog';
import RegionsDialog from './RegionsDialog';
import PublicIcon from '@mui/icons-material/Public';
import BoltIcon from '@mui/icons-material/Bolt';
import PasteIcon from '@mui/icons-material/ContentPaste';
import CategoryIcon from '@mui/icons-material/CategoryOutlined';
import QuickStartDialog from './QuickStartDialog';
import ComponentDefinitionsDialog from './ComponentDefinitionsDialog';
import { watchDailyQuickStart } from '../utils/dailyQuickStart';

export default function AppHeader({ onNewPage }) {
  const mode = useUiStore((s) => s.mode);
  const toggleMode = useUiStore((s) => s.toggleMode);
  const notify = useUiStore((s) => s.notify);
  const dirty = useBuilderStore((s) => s.dirty);
  const fileRef = useRef(null);
  const [issues, setIssues] = useState(null);
  const [preview, setPreview] = useState(null);
  const [regionsOpen, setRegionsOpen] = useState(false);
  const [definitionsOpen, setDefinitionsOpen] = useState(false);
  const [quick, setQuick] = useState(null);
  const quickRef = useRef(quick);
  quickRef.current = quick;
  const dailyMemory = useRef({});
  const dailyMonitor = useRef(null);
  const regions = useBuilderStore((s) => s.regions);

  useEffect(() => {
    dailyMonitor.current = watchDailyQuickStart({
      win: window,
      doc: document,
      isBlocked: () => quickRef.current === 1 || useBuilderStore.getState().dirty,
      onDue: () => setQuick(0),
      onError: (error) => console.warn('Unable to save the daily Quick Start preference:', error),
      memory: dailyMemory.current,
    });
    return () => dailyMonitor.current.dispose();
  }, []);

  useEffect(() => {
    dailyMonitor.current?.check();
  }, [quick]);

  const snapshot = () => selectSnapshot(useBuilderStore.getState());
  const guard = () => !useBuilderStore.getState().dirty || window.confirm('You have unsaved changes that were not exported. Continue?');

  const runValidation = () => {
    const found = validateState(snapshot());
    setIssues(found);
    return found;
  };

  const onExportXlsx = async () => {
    const found = runValidation();
    if (found.some((i) => i.severity === 'error')) return notify('Fix validation errors before exporting', 'error');
    try {
      const name = await exportXlsx(snapshot());
      useBuilderStore.getState().markSaved();
      setIssues(found.length ? found : null);
      notify(`Exported ${name}`, 'success');
    } catch (e) {
      notify(`Export failed: ${e.message}`, 'error');
    }
  };

  const onExportJson = () => {
    exportJson(snapshot());
    useBuilderStore.getState().markSaved();
    notify('JSON exported', 'success');
  };

  const onImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !guard()) return;
    try {
      useBuilderStore.getState().loadState(await readJsonFile(file));
      notify('Page imported', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const onReset = () => {
    useBuilderStore.getState().reset();
    onNewPage();
    notify('Current page moved to Archived. Started a new page', 'info');
  };

  const onResetCurrent = () => {
    if (!window.confirm('Reset the current page? Its content will be permanently discarded and will not be archived. Existing archived pages will not be changed.')) return;
    useBuilderStore.getState().discardCurrentPage();
    notify('Current page reset. Archived pages were kept.', 'info');
  };

  return (
    <>
      <AppBar position="static" color="default" elevation={1}>
        <Toolbar variant="dense" sx={{ gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="h6" sx={{ mr: 1 }}>Page Builder</Typography>
          <Chip size="small" label={dirty ? 'Unsaved (autosaved locally)' : 'Saved'} color={dirty ? 'warning' : 'success'} variant="outlined" />
          <Box sx={{ flex: 1 }} />
          <Button startIcon={<CategoryIcon />} onClick={() => setDefinitionsOpen(true)}>Import script</Button>
          <Button variant="outlined" startIcon={<BoltIcon />} onClick={() => setQuick(0)}>Quick start</Button>
          <Button startIcon={<PasteIcon />} onClick={() => setQuick(1)}>Paste content</Button>
          <Button startIcon={<PublicIcon />} onClick={() => setRegionsOpen(true)}>
            Regions ({regions.filter((r) => r.enabled).length})
          </Button>
          <Button startIcon={<RestartIcon />} onClick={onReset}>New</Button>
          <Button startIcon={<ClearIcon />} onClick={onResetCurrent}>Reset current</Button>
          <Button startIcon={<UploadIcon />} onClick={() => fileRef.current.click()}>Import JSON</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
          <Button startIcon={<DownloadIcon />} onClick={onExportJson}>Export JSON</Button>
          <Button startIcon={<TableIcon />} onClick={() => setPreview(snapshot())}>Preview</Button>
          <Button startIcon={<FactCheckIcon />} onClick={runValidation}>Validate</Button>
          <Button variant="contained" startIcon={<DownloadIcon />} onClick={onExportXlsx}>Export XLSX</Button>
          <Tooltip title="Toggle dark mode">
            <IconButton onClick={toggleMode}>{mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}</IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>
      <ValidationDialog open={!!issues} issues={issues || []} onClose={() => setIssues(null)} />
      <PreviewDialog open={!!preview} state={preview} onClose={() => setPreview(null)} />
      <RegionsDialog open={regionsOpen} onClose={() => setRegionsOpen(false)} />
      <ComponentDefinitionsDialog open={definitionsOpen} onClose={() => setDefinitionsOpen(false)} />
      <QuickStartDialog open={quick !== null} initialTab={quick ?? 0} onClose={() => setQuick(null)} />
    </>
  );
}
