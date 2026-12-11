import React from 'react';
import { Box } from '@mui/material';
import { FormField } from '../components/FormField';
import { useSyncedForm } from './useSyncedForm';
import { SCHEMAS } from '../utils/schemas';

export const gridSx = { display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 };

/** Generic form rendered from a component type's field definitions. */
export default function FieldsForm({ def, data, onChange }) {
  const { control } = useSyncedForm(data, onChange, def.schema ? SCHEMAS[def.schema] : undefined);
  return (
    <Box sx={gridSx}>
      {def.fields.map((f) => (
        <Box key={f.name} sx={f.full ? { gridColumn: { md: '1 / -1' } } : undefined}>
          <FormField control={control} {...f} />
        </Box>
      ))}
    </Box>
  );
}
