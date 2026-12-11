import { createTheme } from '@mui/material/styles';

export const createAppTheme = (mode) =>
  createTheme({
    palette: {
      mode,
      primary: { main: mode === 'dark' ? '#90caf9' : '#0b5cab' },
      secondary: { main: '#e07a1f' },
      ...(mode === 'dark' && { divider: '#75818e' }),
      background:
        mode === 'dark'
          ? { default: '#121417', paper: '#1c2025' }
          : { default: '#f3f5f8', paper: '#ffffff' },
    },
    shape: { borderRadius: 8 },
    typography: { fontSize: 13, button: { textTransform: 'none' } },
    components: {
      MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
      MuiButton: { defaultProps: { size: 'small' } },
      ...(mode === 'dark' && {
        MuiTableCell: { styleOverrides: { root: ({ theme }) => ({ borderBottomColor: theme.palette.divider }) } },
      }),
    },
  });
