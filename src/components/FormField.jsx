import React from 'react';
import { Controller } from 'react-hook-form';
import { Autocomplete, Box, Checkbox, FormControlLabel, MenuItem, TextField, Typography } from '@mui/material';
import { imagePathFromInput } from '../utils/imagePaths';
import { htmlForPaste } from '../utils/textToHtml';

export function FormField({ control, name, label, type = 'text', options, multiline, rows, mono, helperText, required, imageRoot, convertPastedText }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        if (imageRoot) {
          const value = field.value ?? '';
          const legacy = !!value && !value.startsWith(imageRoot);
          return (
            <Box sx={{ display: 'grid', gap: 0.5 }}>
              <Typography variant="caption" color="text.secondary">Fixed image root</Typography>
              <Typography variant="caption" sx={{ wordBreak: 'break-all', fontFamily: 'monospace', p: 0.75, borderRadius: 1, bgcolor: 'action.hover' }}>
                {imageRoot}
              </Typography>
              <TextField
                {...field}
                value={legacy ? value : value.slice(imageRoot.length)}
                label={label}
                fullWidth
                multiline
                error={!!fieldState.error}
                helperText={fieldState.error?.message || (legacy
                  ? 'Existing path is outside the predefined root. Edit it directly, or clear it to use the root above.'
                  : 'Enter the image path after the fixed root, or paste a full path.')}
                onChange={(event) => field.onChange(legacy ? event.target.value : imagePathFromInput(event.target.value, imageRoot))}
              />
            </Box>
          );
        }
        if (type === 'checkbox') {
          return (
            <FormControlLabel
              label={label}
              control={<Checkbox checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} />}
            />
          );
        }
        if (type === 'multiselect' || type === 'combo') {
          const multi = type === 'multiselect';
          const split = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
          return (
            <Autocomplete
              freeSolo
              multiple={multi}
              options={options}
              value={multi ? split(field.value) : field.value ?? ''}
              onChange={(_, v) => field.onChange(multi ? v.join(', ') : v ?? '')}
              onInputChange={!multi ? (_, v, reason) => reason === 'input' && field.onChange(v) : undefined}
              renderInput={(params) => <TextField {...params} label={label} helperText={helperText} />}
            />
          );
        }
        return (
          <TextField
            {...field}
            value={field.value ?? ''}
            label={label}
            required={required}
            select={type === 'select'}
            multiline={multiline}
            minRows={rows}
            maxRows={multiline ? Math.max(rows || 3, 20) : undefined}
            error={!!fieldState.error}
            helperText={fieldState.error?.message || helperText || (convertPastedText
              ? 'Plain text pasted into an empty or fully selected field converts to HTML; other pastes are unchanged.'
              : undefined)}
            InputLabelProps={type === 'select' ? { shrink: true } : undefined}
            inputProps={{
              ...(mono && { style: { fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 12 } }),
              ...(convertPastedText && {
                onPaste: (event) => {
                  const text = event.clipboardData.getData('text/plain');
                  const { value, selectionStart, selectionEnd } = event.currentTarget;
                  const html = htmlForPaste(text, value, selectionStart, selectionEnd);
                  if (html !== null) {
                    event.preventDefault();
                    field.onChange(html);
                  }
                },
              }),
            }}
          >
            {type === 'select' &&
              options.map((o) => (
                <MenuItem key={o} value={o}>
                  {o || '— none —'}
                </MenuItem>
              ))}
          </TextField>
        );
      }}
    />
  );
}

// Document picker: choose an existing page component path or type a path freely.
export function DocPicker({ control, name, label, options }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Autocomplete
          freeSolo
          fullWidth
          options={options}
          value={field.value ?? ''}
          onChange={(_, v) => field.onChange(v ?? '')}
          onInputChange={(_, v, reason) => reason === 'input' && field.onChange(v)}
          renderInput={(params) => <TextField {...params} label={label} title={field.value || ''} />}
        />
      )}
    />
  );
}
