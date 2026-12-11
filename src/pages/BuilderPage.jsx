import React, { useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import ComponentTree from '../components/ComponentTree';
import PropertiesPanel from '../components/PropertiesPanel';
import FormEditor from '../forms';
import { useBuilderStore } from '../store/useBuilderStore';

export default function BuilderPage({ onNewPage }) {
  // Warn before leaving the page with changes that have not been exported.
  useEffect(() => {
    const handler = (e) => {
      if (useBuilderStore.getState().dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  return <DashboardLayout left={<ComponentTree />} center={<FormEditor />} right={<PropertiesPanel />} onNewPage={onNewPage} />;
}
