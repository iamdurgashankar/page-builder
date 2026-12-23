import React, { useEffect, useRef, useState } from 'react';
import { useController } from 'react-hook-form';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material';
import { convertClipboard } from '../utils/clipboardHtml';
import { textToHtml } from '../utils/textToHtml';
import { useUiStore } from '../store/useUiStore';

const sanitize = (html, hasImageFile = false) => convertClipboard({
  text: '', html, currentValue: '', start: 0, end: 0, hasImageFile,
}, window);

export default function RichTextField({ control, field, fieldState, name, label, rows, required }) {
  const { field: draft } = useController({ control, name: `${name}Draft`, defaultValue: null });
  const editor = useRef(null);
  const savedRange = useRef(null);
  const [snippet, setSnippet] = useState(null);
  const visual = draft.value != null || !field.value;

  const warn = (result, hadContent) => {
    if (result?.missingImages) {
      useUiStore.getState().notify('Some images could not be imported. Add their image URLs manually.', 'warning');
    } else if (!result?.html && hadContent) {
      useUiStore.getState().notify('No safe content could be extracted from the paste.', 'warning');
    }
  };

  useEffect(() => {
    if (!visual || !editor.current) return;
    const safe = sanitize(draft.value?.html || '')?.html || '';
    if (editor.current.innerHTML !== safe) editor.current.innerHTML = safe;
  }, [visual, draft.value?.html]);

  const saveDraft = () => draft.onChange({ html: editor.current.innerHTML });

  const insert = (html, range) => {
    const el = editor.current;
    const selection = window.getSelection();
    if (!range || !el.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
    }
    range.deleteContents();
    const fragment = range.createContextualFragment(html);
    const last = fragment.lastChild;
    range.insertNode(fragment);
    if (last) {
      range.setStartAfter(last);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    el.focus();
    saveDraft();
  };

  const onPaste = (event) => {
    const clipboard = event.clipboardData;
    const text = clipboard.getData('text/plain');
    const html = clipboard.getData('text/html');
    const hasImage = Array.from(clipboard.files).some((file) => file.type.startsWith('image/'));
    if (!text && !html && !hasImage) return;
    event.preventDefault();
    try {
      const result = sanitize(html || textToHtml(text), hasImage);
      warn(result, !!(text.trim() || html.trim()));
      if (result?.html) {
        const selection = window.getSelection();
        insert(result.html, selection.rangeCount ? selection.getRangeAt(0) : null);
      }
    } catch (error) {
      useUiStore.getState().notify(`Unable to paste content: ${error.message}`, 'error');
    }
  };

  const startEditing = () => {
    try {
      const result = sanitize(field.value || '');
      warn(result, !!field.value?.trim());
      draft.onChange({ html: result?.html || '' });
    } catch (error) {
      useUiStore.getState().notify(`Unable to open content: ${error.message}`, 'error');
    }
  };

  const convert = () => {
    try {
      const result = sanitize(editor.current.innerHTML);
      warn(result, !!editor.current.textContent.trim());
      if (!result?.html && editor.current.textContent.trim()) return;
      field.onChange(result?.html || '');
      draft.onChange(null);
    } catch (error) {
      useUiStore.getState().notify(`Unable to convert content: ${error.message}`, 'error');
    }
  };

  const openSnippet = () => {
    const selection = window.getSelection();
    savedRange.current = selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    setSnippet('');
  };

  const insertSnippet = () => {
    try {
      const result = sanitize(snippet);
      warn(result, !!snippet.trim());
      if (!result?.html) return;
      insert(result.html, savedRange.current);
      setSnippet(null);
    } catch (error) {
      useUiStore.getState().notify(`Unable to insert HTML: ${error.message}`, 'error');
    }
  };

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      {visual ? (
        <>
          <Typography variant="caption" color="text.secondary">{label}{required ? ' *' : ''}</Typography>
          <Box
            ref={editor}
            role="textbox"
            aria-label={`${label} visual editor`}
            aria-multiline="true"
            aria-required={required || undefined}
            aria-invalid={!!fieldState.error}
            contentEditable
            suppressContentEditableWarning
            onInput={saveDraft}
            onPaste={onPaste}
            onBlur={field.onBlur}
            sx={{ minHeight: `${Math.max(rows || 3, 3) * 1.5}em`, p: 2, border: 1, borderColor: 'divider', borderRadius: 1, overflowWrap: 'anywhere' }}
          />
          <Typography variant="caption" color="text.secondary">
            Paste or type content here. Use Insert HTML for source snippets, then convert when finished.
            Unsafe markup is removed and some formatting may be simplified.
          </Typography>
          {fieldState.error && <Typography variant="caption" color="error">{fieldState.error.message}</Typography>}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button variant="outlined" onClick={openSnippet}>Insert HTML</Button>
            <Button variant="contained" onClick={convert}>Convert to HTML</Button>
          </Box>
          {draft.value != null && <Typography variant="caption" color="warning.main">Draft saved locally. Convert it before exporting XLSX.</Typography>}
          <Dialog open={snippet !== null} onClose={() => setSnippet(null)} fullWidth maxWidth="md">
            <DialogTitle>Insert HTML snippet</DialogTitle>
            <DialogContent>
              <TextField autoFocus fullWidth multiline minRows={8} label="HTML source" value={snippet ?? ''} onChange={(e) => setSnippet(e.target.value)} sx={{ mt: 1 }} />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSnippet(null)}>Cancel</Button>
              <Button onClick={insertSnippet}>Insert</Button>
            </DialogActions>
          </Dialog>
        </>
      ) : (
        <>
          <TextField
            {...field}
            value={field.value ?? ''}
            label={label}
            required={required}
            fullWidth
            multiline
            minRows={rows}
            maxRows={Math.max(rows || 3, 20)}
            error={!!fieldState.error}
            helperText={fieldState.error?.message || 'Edit HTML directly or reopen the visual editor to add more content.'}
            inputProps={{ style: { fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 12 } }}
          />
          <Box><Button variant="outlined" onClick={startEditing}>Edit content visually</Button></Box>
        </>
      )}
    </Box>
  );
}
