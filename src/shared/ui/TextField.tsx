import { useId, type ComponentProps } from 'react'

export const inputClass =
  'w-full rounded-lg border border-field-line bg-canvas px-3.5 py-2.5 text-base text-ink placeholder:text-muted sm:text-sm'

interface TextFieldProps extends ComponentProps<'input'> {
  label: string
}

export function TextField({ label, ...props }: TextFieldProps) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <input id={id} className={inputClass} {...props} />
    </div>
  )
}

interface TextAreaFieldProps extends ComponentProps<'textarea'> {
  label: string
  hint?: string
}

export function TextAreaField({ label, hint, ...props }: TextAreaFieldProps) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <textarea id={id} rows={4} className={inputClass} {...props} />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

interface SelectFieldProps extends ComponentProps<'select'> {
  label: string
}

export function SelectField({ label, children, ...props }: SelectFieldProps) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <select id={id} className={inputClass} {...props}>
        {children}
      </select>
    </div>
  )
}
