"use client";
/** Switch in a 48px full-width row; the whole row is the hit area (PRD 01 §3.5.3, §4.4). Space toggles. */
import { useId, type ReactNode } from "react";

export type ToggleProps = {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  id?: string;
  name?: string;
  disabled?: boolean;
  className?: string;
};

export function Toggle({ checked, onChange, label, description, id: idProp, name, disabled, className }: ToggleProps) {
  const auto = useId();
  const id = idProp ?? `tg${auto.replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <label htmlFor={id} className={`ds-row ds-toggle${checked ? " is-on" : ""}${disabled ? " is-disabled" : ""}${className ? ` ${className}` : ""}`}>
      <span className="ds-row__text">
        <span className="ds-row__label">{label}</span>
        {description && <span className="ds-row__desc" id={`${id}-desc`}>{description}</span>}
      </span>
      <input id={id} name={name} type="checkbox" role="switch" className="ds-toggle__input" checked={checked} disabled={disabled}
        aria-describedby={description ? `${id}-desc` : undefined} onChange={(e) => onChange(e.target.checked)} />
      <span className="ds-toggle__track" aria-hidden="true"><span className="ds-toggle__thumb" /></span>
    </label>
  );
}
export default Toggle;
