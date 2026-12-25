import React from 'react';

interface IFieldProps {
  id: string;
  label: string;
  help?: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}

/** A label, optional help, one control and its error. The control uses `describe(id, …)`. */
export const Field = ({ id, label, help, error, optional, children }: IFieldProps) => (
  <div className="field">
    <label className="form-label" htmlFor={id}>
      {label} {optional && <span className="muted fw-normal">(optional)</span>}
    </label>
    {help && (
      <p className="field-help" id={`${id}-help`}>
        {help}
      </p>
    )}
    {children}
    {error && (
      <div className="invalid-feedback" id={`${id}-error`}>
        {error}
      </div>
    )}
  </div>
);

export const describe = (id: string, error?: string, help?: string) => ({
  id,
  className: `form-control${error ? ' is-invalid' : ''}`,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
});

export default Field;
