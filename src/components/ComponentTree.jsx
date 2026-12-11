import React, { useMemo, useState } from 'react';
import {
  Box, Divider, IconButton, InputAdornment, List, ListItem, ListItemButton, ListItemText, Menu, MenuItem, Button, Stack,
  TextField, Tooltip, Typography,
} from '@mui/material';
import ArchiveIcon from '@mui/icons-material/Inventory2Outlined';
import RestoreIcon from '@mui/icons-material/Restore';
import { useUiStore } from '../store/useUiStore';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import CopyIcon from '@mui/icons-material/ContentCopy';
import DragIcon from '@mui/icons-material/DragIndicator';
import SearchIcon from '@mui/icons-material/Search';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useBuilderStore } from '../store/useBuilderStore';
import { ADDABLE_TYPES, COMPONENT_TYPES } from '../constants/componentTypes';

const labelOf = (c) => c.label || COMPONENT_TYPES[c.type].label;

function Row({ comp, selected, sortable, onSelect }) {
  const { duplicateComponent, removeComponent } = useBuilderStore.getState();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: comp.id, disabled: !sortable });
  return (
    <ListItemButton
      ref={setNodeRef}
      selected={selected}
      onClick={onSelect}
      dense
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}
      sx={{ pl: 1, borderRadius: 1 }}
    >
      <Tooltip title={sortable ? 'Drag to reorder' : 'Clear search to reorder'}>
        <DragIcon fontSize="small" sx={{ mr: 0.5, opacity: sortable ? 0.7 : 0.2, cursor: sortable ? 'grab' : 'default' }} {...attributes} {...listeners} />
      </Tooltip>
      <ListItemText
        primary={labelOf(comp)}
        secondary={comp.data.title || comp.data.videoId || null}
        primaryTypographyProps={{ noWrap: true }}
        secondaryTypographyProps={{ noWrap: true }}
      />
      <Tooltip title="Duplicate">
        <IconButton size="small" onClick={(e) => { e.stopPropagation(); duplicateComponent(comp.id); }}>
          <CopyIcon fontSize="inherit" />
        </IconButton>
      </Tooltip>
      <Tooltip title="Delete">
        <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); removeComponent(comp.id); }}>
          <DeleteIcon fontSize="inherit" />
        </IconButton>
      </Tooltip>
    </ListItemButton>
  );
}

export default function ComponentTree() {
  const components = useBuilderStore((s) => s.components);
  const selectedId = useBuilderStore((s) => s.selectedId);
  const select = useBuilderStore((s) => s.select);
  const addComponent = useBuilderStore((s) => s.addComponent);
  const moveComponent = useBuilderStore((s) => s.moveComponent);
  const pageTitle = useBuilderStore((s) => s.page.title);
  const archive = useBuilderStore((s) => s.archive) || [];
  const { restoreArchived, deleteArchived, clearArchive } = useBuilderStore.getState();
  const notify = useUiStore((s) => s.notify);
  const [query, setQuery] = useState('');
  const [anchor, setAnchor] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      q
        ? components.filter((c) =>
            [labelOf(c), c.type, c.data.title, c.documentPath].some((v) => v && String(v).toLowerCase().includes(q)))
        : components,
    [components, q]
  );

  return (
    <Box sx={{ p: 1.5 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center"
        sx={{ position: 'sticky', top: 0, zIndex: 2, bgcolor: 'background.paper', mx: -1.5, mt: -1.5, px: 1.5, pt: 1.5, pb: 1 }}>
        <Typography variant="subtitle1" fontWeight={600}>Page Structure</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={(e) => setAnchor(e.currentTarget)}>
          Add
        </Button>
        <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
          {ADDABLE_TYPES.map((t) => (
            <MenuItem key={t} onClick={() => { addComponent(t); setAnchor(null); setQuery(''); }}>
              <ListItemText primary={COMPONENT_TYPES[t].label} secondary={t} />
            </MenuItem>
          ))}
        </Menu>
      </Stack>
      <TextField
        placeholder="Search components"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
        sx={{ mb: 1 }}
      />
      <List dense disablePadding>
        <ListItemButton dense selected={selectedId === 'page'} onClick={() => select('page')} sx={{ borderRadius: 1 }}>
          <ListItemText primary="Page" secondary={pageTitle || null} />
        </ListItemButton>
        <ListItemButton dense selected={selectedId === 'meta'} onClick={() => select('meta')} sx={{ borderRadius: 1, pl: 3 }}>
          <ListItemText primary="Page Meta" />
        </ListItemButton>
        <DndContext sensors={sensors} collisionDetection={closestCenter}
          onDragEnd={({ active, over }) => over && moveComponent(active.id, over.id)}>
          <SortableContext items={visible.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            <Box sx={{ pl: 2 }}>
              {visible.map((c) => (
                <Row key={c.id} comp={c} selected={selectedId === c.id} sortable={!q} onSelect={() => select(c.id)} />
              ))}
            </Box>
          </SortableContext>
        </DndContext>
      </List>
      {!components.length && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          No components yet. Use “Add” to build the page.
        </Typography>
      )}
      {!!components.length && !visible.length && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>No matches.</Typography>
      )}
      <Divider sx={{ my: 2 }} />
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <ArchiveIcon fontSize="small" />
          <Typography variant="subtitle2" fontWeight={600}>Archived ({archive.length})</Typography>
        </Stack>
        {!!archive.length && (
          <Button size="small" color="error" onClick={() => window.confirm('Delete all archived pages?') && clearArchive()}>
            Delete all
          </Button>
        )}
      </Stack>
      {!archive.length && (
        <Typography variant="caption" color="text.secondary">Pages are saved here when you click New.</Typography>
      )}
      <List dense disablePadding>
        {archive.map((a) => (
          <ListItem key={a.id} disableGutters secondaryAction={
            <>
              <Tooltip title="Restore (current page is archived)">
                <IconButton size="small" onClick={() => { restoreArchived(a.id); notify(`Restored "${a.name}"`, 'success'); }}>
                  <RestoreIcon fontSize="inherit" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Delete permanently">
                <IconButton size="small" color="error"
                  onClick={() => window.confirm(`Delete archived "${a.name}"?`) && deleteArchived(a.id)}>
                  <DeleteIcon fontSize="inherit" />
                </IconButton>
              </Tooltip>
            </>
          }>
            <ListItemText
              primary={a.name}
              secondary={`${new Date(a.archivedAt).toLocaleString()} · ${a.snapshot.components.length} components`}
              primaryTypographyProps={{ noWrap: true }}
              secondaryTypographyProps={{ noWrap: true }}
              sx={{ pr: 8 }}
            />
          </ListItem>
        ))}
      </List>
    </Box>
  );
}
