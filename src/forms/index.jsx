import React from 'react';
import { Alert, Box, Typography } from '@mui/material';
import FieldsForm from './FieldsForm';
import {
  BannerCollectionForm, ProductBannerCollectionForm, TitleListForm, VideoCollectionForm,
} from './CollectionForms';
import { COMPONENT_TYPES } from '../constants/componentTypes';
import { useBuilderStore } from '../store/useBuilderStore';

const CUSTOM_FORMS = {
  'collection-brightcove-videos': VideoCollectionForm,
  'collection-product-banner': ProductBannerCollectionForm,
  'collection-title-list': TitleListForm,
  'collection-banners': BannerCollectionForm,
};

const withoutPath = ({ documentPath, ...rest }) => rest;

/** Resolves the selection (page, meta or component) to its form. */
export default function FormEditor() {
  const selectedId = useBuilderStore((s) => s.selectedId);
  const page = useBuilderStore((s) => s.page);
  const pageMeta = useBuilderStore((s) => s.pageMeta);
  const component = useBuilderStore((s) => s.components.find((c) => c.id === s.selectedId));
  const setPage = useBuilderStore((s) => s.setPage);
  const setPageMeta = useBuilderStore((s) => s.setPageMeta);
  const updateComponentData = useBuilderStore((s) => s.updateComponentData);

  let type, data, onChange, id;
  if (selectedId === 'page') {
    type = 'page-standard';
    data = withoutPath(page);
    onChange = setPage;
  } else if (selectedId === 'meta') {
    type = 'page-standard-meta';
    data = withoutPath(pageMeta);
    onChange = setPageMeta;
  } else if (component) {
    type = component.type;
    data = component.data;
    id = component.id;
    onChange = (patch) => updateComponentData(component.id, patch);
  } else {
    return <Alert severity="info">Select a component from the page structure.</Alert>;
  }

  const def = COMPONENT_TYPES[type];
  const Custom = CUSTOM_FORMS[type];
  return (
    <Box>
      <Typography variant="h6">{def.label}</Typography>
      <Typography variant="caption" color="text.secondary" component="div" sx={{ mb: 2 }}>
        {type}
      </Typography>
      {Custom ? (
        <Custom key={selectedId} data={data} onChange={onChange} id={id} />
      ) : (
        <FieldsForm key={selectedId} def={def} data={data} onChange={onChange} />
      )}
    </Box>
  );
}
