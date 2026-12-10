"use client";
/**
 * TextInput (PRD 01 §5.4/§5.5, PRD 02 §5.7). 52px mobile / 48px desktop, radius 12, 16px text (no iOS zoom).
 * Live counter from 20 characters when maxLength is set. Password-manager icons suppressed by default.
 * `onAutofill` fires when Chrome autofills (animationstart on :-webkit-autofill) so the value can be validated.
 */
import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { describedBy, Field, StatusIcon } from "./Field";

export type TextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  label: ReactNode;
  helper?: ReactNode;
  error?: ReactNode;
  valid?: boolean;
  labelHidden?: boolean;
  /** data-1p-ignore + data-lpignore (default true). */
  ignorePasswordManagers?: boolean;
  onAutofill?: (value: string) => void;
  fieldClassName?: string;
  ref?: Ref<HTMLInputElement>;
};

export function TextInput({
  label, helper, error, valid, labelHidden, ignorePasswordManagers = true, onAutofill, fieldClassName,
  id: idProp, maxLength, value, className, ref, onAnimationStart, ...rest
}: TextInputProps) {
  const auto = useId();
  const id = idProp ?? `ti${auto.replace(/[^a-zA-Z0-9]/g, "")}`;
  const len = typeof value === "string" ? value.length : 0;
  const counter = maxLength && len >= Math.min(20, maxLength - 4) ? `${len}/${maxLength}` : null;
  return (
    <Field id={id} label={label} helper={helper} error={error} labelHidden={labelHidden} className={fieldClassName}
      counter={counter && <span aria-live="off">{counter}</span>}>
      <div className="ds-control">
        <input
          ref={ref} id={id} value={value} maxLength={maxLength}
          className={`ds-input${className ? ` ${className}` : ""}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, { error, helper })}
          {...(ignorePasswordManagers ? { "data-1p-ignore": "", "data-lpignore": "true" } : {})}
          onAnimationStart={(e) => {
            if (e.animationName === "ds-autofill") onAutofill?.(e.currentTarget.value);
            onAnimationStart?.(e);
          }}
          {...rest}
        />
        <StatusIcon valid={valid} invalid={!!error} />
      </div>
    </Field>
  );
}

export default TextInput;
