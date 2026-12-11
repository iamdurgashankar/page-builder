import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { Divider, Table, TableBody, TableCell, TableRow, ThemeProvider } from '@mui/material';
import { createServer } from 'vite';

const { getContrastRatio } = createRequire(import.meta.url)('@mui/material/styles');
let server;
let createAppTheme;

before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  ({ createAppTheme } = await server.ssrLoadModule('/src/utils/theme.js'));
});

after(async () => {
  if (server) await server.close();
});

function renderSeparators(theme) {
  return renderToString(
    React.createElement(ThemeProvider, { theme },
      React.createElement(React.Fragment, null,
        React.createElement(Divider),
        React.createElement(Table, null,
          React.createElement(TableBody, null,
            React.createElement(TableRow, null, React.createElement(TableCell, null, 'Row'))))))
  );
}

test('dark mode separators and table rows have visible contrast', () => {
  const theme = createAppTheme('dark');
  const html = renderSeparators(theme);

  assert.ok(getContrastRatio(theme.palette.divider, theme.palette.background.paper) >= 3);
  assert.match(html, /border-color:#75818e;/);
  assert.match(html, /border-bottom-color:#75818e;/);
});

test('light mode keeps the default separator and table row styling', () => {
  const html = renderSeparators(createAppTheme('light'));

  assert.match(html, /border-color:rgba\(0, 0, 0, 0\.12\);/);
  assert.doesNotMatch(html, /border-bottom-color:#75818e;/);
});
