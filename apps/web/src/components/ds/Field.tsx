/**
 * Field shell (PRD 01 §5.5, design v3 §5 "data-entry sheet"): mono caps label numbered by a CSS counter
 * ("01 · YOUR NAME", reset per form/fieldset), control, trailing 16px status mark, helper or error.
 * Valid: ink tick drawn with stroke-dashoffset. Error: 2px --error bottom rule (on the control), mono message with
 * an ERR tag, aria-invalid + aria-describedby on the control. Errors live in a polite live region.
 * Server-safe.
 */
import type { ReactNode } from "react";
import { Icon } from "./Icon";

export const helperId = (id: string) => `${id}-helper`;
export const errorId = (id: string) => `${id}-error`;
/** aria-describedby for a control inside <Field>. */
export function describedBy(id: string, o: { error?: ReactNode; helper?: ReactNode }) {
  return [o.error ? errorId(id) : null, o.helper ? helperId(id) : null].filter(Boolean).join(" ") || undefined;
}

export function StatusIcon({ valid, invalid }: { valid?: boolean; invalid?: boolean }) {
  return (
    <span className="ds-status" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="16" height="16" className={`ds-tick${valid && !invalid ? " is-on" : ""}`}>
        <path d="M3.2 8.4l3 3L12.8 4.8" pathLength={1} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {invalid && <Icon name="alert" size={16} className="ds-status__err" />}
    </span>
  );
}

type FieldProps = {
  id: string;
  label: ReactNode;
  /** For grouped controls (DateSegments, TimeInput) the label is not a <label for>, it names a role="group". */
  group?: boolean;
  helper?: ReactNode;
  error?: ReactNode;
  valid?: boolean;
  /** Small right-aligned text in the label row (e.g. "Not sure? Skip"). */
  aside?: ReactNode;
  /** Right side of the helper row (e.g. a live character counter). */
  counter?: ReactNode;
  labelHidden?: boolean;
  className?: string;
  children: ReactNode;
};

export function Field({ id, label, group, helper, error, aside, counter, labelHidden, className, children }: FieldProps) {
  const L = group ? "span" : "label";
  return (
    <div className={`ds-field${error ? " is-invalid" : ""}${className ? ` ${className}` : ""}`}>
      <div className={`ds-field__top${labelHidden ? " sr-only" : ""}`}>
        <L {...(group ? { id: `${id}-label` } : { htmlFor: id })} className="ds-field__label">{label}</L>
        {aside}
      </div>
      {children}
      <div className="ds-field__msg" aria-live="polite">
        {(error || helper) && (
          <div className="ds-field__texts">
            {error && <p id={errorId(id)} className="ds-field__error"><span className="ds-field__errtag" aria-hidden="true">ERR</span><span>{error}</span></p>}
            {helper && <p id={helperId(id)} className="ds-field__helper">{helper}</p>}
          </div>
        )}
        {counter && <span className="ds-field__counter">{counter}</span>}
      </div>
    </div>
  );
}

export default Field;
