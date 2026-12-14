"use client";
/**
 * Checkbox row (PRD 01 §3.5.3 consent, AC-22): the whole ≥48px row is tappable, Space toggles.
 * Error: --error-400 outline + icon + message ("Tick this to continue").
 * Links inside the label: call e.preventDefault() in their onClick to stop the row toggling (e.g. a Privacy sheet).
 */
import { useId, type ReactNode, type Ref } from "react";
import { Icon } from "./Icon";

export type CheckboxProps = {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
  error?: ReactNode;
  id?: string;
  name?: string;
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLInputElement>;
};

export function Checkbox({ checked, onChange, children, error, id: idProp, name, disabled, className, ref }: CheckboxProps) {
  const auto = useId();
  const id = idProp ?? `cb${auto.replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <div className={`ds-check-wrap${error ? " is-invalid" : ""}${className ? ` ${className}` : ""}`}>
      <label htmlFor={id} className={`ds-row ds-check${checked ? " is-on" : ""}${disabled ? " is-disabled" : ""}`}>
        <input ref={ref} id={id} name={name} type="checkbox" className="ds-check__input" checked={checked} disabled={disabled}
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.checked)} />
        <span className="ds-check__box" aria-hidden="true"><Icon name="check" size={16} strokeWidth={2} /></span>
        <span className="ds-row__label ds-check__label">{children}</span>
      </label>
      <div aria-live="polite">
        {error && <p id={`${id}-error`} className="ds-field__error"><span className="ds-field__errtag" aria-hidden="true">ERR</span><span>{error}</span></p>}
      </div>
    </div>
  );
}
/** Contract alias: "Checkbox row". */
export const CheckboxRow = Checkbox;
export default Checkbox;
