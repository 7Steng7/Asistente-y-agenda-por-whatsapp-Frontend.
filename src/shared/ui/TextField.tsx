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
