import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

/**
 * Binds a react-hook-form instance to store data: store changes flow into the form
 * and user edits flow back through `onChange`.
 */
export function useSyncedForm(data, onChange, schema) {
  const form = useForm({
    defaultValues: data,
    resolver: schema ? yupResolver(schema) : undefined,
    mode: 'onChange',
  });
  const latest = useRef(data);
  latest.current = data;
  const handler = useRef(onChange);
  handler.current = onChange;

  useEffect(() => {
    if (JSON.stringify(form.getValues()) !== JSON.stringify(data)) form.reset(data);
  }, [data, form]);

  useEffect(() => {
    const sub = form.watch((values) => {
      if (JSON.stringify(values) !== JSON.stringify(latest.current)) handler.current(values);
    });
    return () => sub.unsubscribe();
  }, [form]);

  return form;
}
