import React, { useEffect } from 'react';
import { useFieldArray, useWatch } from 'react-hook-form';
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Button, Divider, IconButton, Stack, Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import { DocPicker, FormField } from '../components/FormField';
import { useSyncedForm } from './useSyncedForm';
import { gridSx } from './FieldsForm';
import { useBuilderStore } from '../store/useBuilderStore';
import { CTA_FIELDS, PICKLISTS, OPT_TITLE_FIELDS, TARGETS } from '../constants/componentTypes';
import { MAX_BANNERS, MAX_PRODUCT_LINKS, MAX_TITLED_LISTS, MAX_VIDEOS, LIST_LINK_FIELDS, listLinkCapacity } from '../constants/templateColumns';

const full = { gridColumn: { md: '1 / -1' } };

function FieldGrid({ control, fields }) {
  return (
    <Box sx={gridSx}>
      {fields.map((f) => (
        <Box key={f.name} sx={f.full ? full : undefined}>
          <FormField control={control} {...f} />
        </Box>
      ))}
    </Box>
  );
}

const TitleFields = ({ control }) => <FieldGrid control={control} fields={OPT_TITLE_FIELDS} />;

function ArrayHeader({ label, count, max, onAdd }) {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 2, mb: 1 }}>
      <Typography variant="subtitle2">
        {label} ({count}/{max})
      </Typography>
      <Button startIcon={<AddIcon />} disabled={count >= max} onClick={onAdd}>
        Add
      </Button>
    </Stack>
  );
}

export function VideoCollectionForm({ data, onChange }) {
  const { control } = useSyncedForm(data, onChange);
  const { fields, append, remove } = useFieldArray({ control, name: 'videos' });
  return (
    <>
      <TitleFields control={control} />
      <ArrayHeader label="Videos" count={fields.length} max={MAX_VIDEOS}
        onAdd={() => append({ videoId: '', title: '', summary: '' })} />
      {fields.map((f, i) => (
        <Accordion key={f.id} defaultExpanded={i === fields.length - 1} disableGutters>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>Video {i + 1}</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={gridSx}>
              <FormField control={control} name={`videos.${i}.videoId`} label="Video ID" required />
              <FormField control={control} name={`videos.${i}.title`} label="Video Title" />
              <Box sx={full}>
                <FormField control={control} name={`videos.${i}.summary`} label="Video Summary" multiline rows={3} />
              </Box>
            </Box>
            <Button color="error" startIcon={<DeleteIcon />} onClick={() => remove(i)} sx={{ mt: 1 }}>
              Remove video
            </Button>
          </AccordionDetails>
        </Accordion>
      ))}
    </>
  );
}

function usePaths(types, excludeId) {
  const components = useBuilderStore((s) => s.components);
  return components
    .filter((c) => c.id !== excludeId && (!types || types.includes(c.type)))
    .map((c) => c.documentPath);
}

function PathListForm({ data, onChange, name, label, itemLabel, max, types, excludeId, withCta }) {
  const { control } = useSyncedForm(data, onChange);
  const { fields, append, remove } = useFieldArray({ control, name });
  const paths = useWatch({ control, name });
  const options = usePaths(types, excludeId);
  useEffect(() => {
    if (fields.length < max && (!fields.length || paths?.[fields.length - 1]?.path?.trim())) {
      append({ path: '' }, { shouldFocus: false });
    }
  }, [append, fields.length, max, paths]);
  return (
    <>
      <TitleFields control={control} />
      <ArrayHeader label={label} count={fields.length} max={max} onAdd={() => append({ path: '' })} />
      <Stack spacing={1.5}>
        {fields.map((f, i) => (
          <Box key={f.id}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">{itemLabel} {i + 1}</Typography>
              <IconButton size="small" color="error" aria-label={`Remove ${itemLabel.toLowerCase()} ${i + 1}`} onClick={() => remove(i)}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Stack>
            <DocPicker control={control} name={`${name}.${i}.path`} label="Document path" options={options} />
          </Box>
        ))}
      </Stack>
      {withCta && (
        <>
          <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>CTA Link</Typography>
          <FieldGrid control={control} fields={CTA_FIELDS} />
        </>
      )}
    </>
  );
}

export const ProductBannerCollectionForm = ({ data, onChange, id }) => (
  <PathListForm data={data} onChange={onChange} name="links" label="Product Banner Links" itemLabel="Link"
    max={MAX_PRODUCT_LINKS} types={['product-banner']} excludeId={id} />
);

export const BannerCollectionForm = ({ data, onChange, id }) => (
  <PathListForm data={data} onChange={onChange} name="banners" label="Banners" itemLabel="Banner"
    max={MAX_BANNERS} types={['banner-standard']}
    excludeId={id} withCta />
);

const emptyLink = {
  text: '', internalUrl: '', externalUrl: '', anchorId: '', trackingCode: '', target: '', noFollow: false, legacy: false,
};
const CHECKBOX_LINK_FIELDS = ['noFollow', 'legacy'];

function ListLinks({ control, listIndex }) {
  const name = `lists.${listIndex}.links`;
  const { fields, append, remove } = useFieldArray({ control, name });
  return (
    <>
      <ArrayHeader label="Links" count={fields.length} max={listLinkCapacity(listIndex + 1)} onAdd={() => append({ ...emptyLink })} />
      {fields.map((f, j) => (
        <Box key={f.id} sx={{ mb: 2, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1 }}>
          <Box sx={{ ...gridSx, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
            {Object.entries(LIST_LINK_FIELDS).map(([key, label]) => (
              <FormField key={key} control={control} name={`${name}.${j}.${key}`} label={label}
                type={key === 'target' ? 'select' : CHECKBOX_LINK_FIELDS.includes(key) ? 'checkbox' : 'text'}
                options={TARGETS} />
            ))}
          </Box>
          <Button color="error" startIcon={<DeleteIcon />} onClick={() => remove(j)} sx={{ mt: 1 }}>
            Remove link
          </Button>
        </Box>
      ))}
    </>
  );
}

export function TitleListForm({ data, onChange }) {
  const { control } = useSyncedForm(data, onChange);
  const { fields, append, remove } = useFieldArray({ control, name: 'lists' });
  return (
    <>
      <TitleFields control={control} />
      <ArrayHeader label="Titled Lists" count={fields.length} max={MAX_TITLED_LISTS}
        onAdd={() => append({ iconName: '', iconLabel: '', links: [{ ...emptyLink }] })} />
      {fields.map((f, i) => (
        <Accordion key={f.id} defaultExpanded={i === fields.length - 1} disableGutters>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>List {i + 1}</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={gridSx}>
              <FormField control={control} name={`lists.${i}.iconName`} label="Icon Name" type="combo" options={PICKLISTS.iconNames} />
              <FormField control={control} name={`lists.${i}.iconLabel`} label="Icon Label" />
            </Box>
            <Divider sx={{ my: 1 }} />
            <ListLinks control={control} listIndex={i} />
            <Button color="error" startIcon={<DeleteIcon />} onClick={() => remove(i)}>
              Remove list
            </Button>
          </AccordionDetails>
        </Accordion>
      ))}
    </>
  );
}
