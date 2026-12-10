"use client";
/**
 * Chips + Segmented (PRD 03 §3.2, §4.3; PRD 01 §3.5.1; PRD 02 §5.5).
 * Single-select radiogroups, 48px mobile / 44px desktop, roving tabindex, ←/→ (and ↑/↓, Home/End) move + select.
 * Selected chip: 1.5px --gold-400 border + --surface-3 fill, icon bounces 1 → 1.15 → 1.
 * `Chip` is the same look as a plain button (e.g. "More ▾" opening a sheet).
 */
import { useRef, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export type ChipOption<T extends string> = { value: T; label: ReactNode; icon?: IconName; disabled?: boolean };

type GroupProps<T extends string> = {
  options: ChipOption<T>[];
  value: T | null;
  onChange: (v: T) => void;
  /** Accessible name of the group. */
  label: string;
  /** Extra nodes after the options (e.g. a "More" <Chip/>). */
  after?: ReactNode;
  className?: string;
  id?: string;
};

function useRoving<T extends string>(options: ChipOption<T>[], value: T | null, onChange: (v: T) => void) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
  const selectedIdx = options.findIndex((o) => o.value === value);
  const tabIdx = selectedIdx >= 0 ? selectedIdx : enabled[0];
  function onKeyDown(e: KeyboardEvent, i: number) {
    const pos = enabled.indexOf(i);
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = enabled[(pos + 1) % enabled.length];
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = enabled[(pos - 1 + enabled.length) % enabled.length];
    else if (e.key === "Home") next = enabled[0];
    else if (e.key === "End") next = enabled[enabled.length - 1];
    if (next < 0) return;
    e.preventDefault();
    refs.current[next]?.focus();
    onChange(options[next].value);
  }
  return { refs, tabIdx, onKeyDown };
}

export function Chips<T extends string>({ options, value, onChange, label, after, className, id }: GroupProps<T>) {
  const { refs, tabIdx, onKeyDown } = useRoving(options, value, onChange);
  return (
    <div id={id} role="radiogroup" aria-label={label} className={`ds-chips${className ? ` ${className}` : ""}`}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value} ref={(n) => { refs.current[i] = n; }} type="button" role="radio" aria-checked={on}
            tabIndex={i === tabIdx ? 0 : -1} disabled={o.disabled}
            className={`ds-chip${on ? " is-on" : ""}`}
            onClick={() => onChange(o.value)} onKeyDown={(e) => onKeyDown(e, i)}
          >
            {o.icon && <Icon name={o.icon} size={18} className="ds-chip__icon" key={on ? "on" : "off"} />}
            <span>{o.label}</span>
          </button>
        );
      })}
      {after}
    </div>
  );
}

export function Chip({ icon, trailingIcon, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: IconName; trailingIcon?: IconName }) {
  return (
    <button type="button" className={`ds-chip${className ? ` ${className}` : ""}`} {...rest}>
      {icon && <Icon name={icon} size={18} className="ds-chip__icon" />}
      <span>{children}</span>
      {trailingIcon && <Icon name={trailingIcon} size={16} />}
    </button>
  );
}

/** Connected segmented control (AM/PM, people stepper). size "lg" = 56px (PRD 02 D5 stepper). */
export function Segmented<T extends string>({ options, value, onChange, label, className, id, size = "md", onBlur }: GroupProps<T> & { size?: "md" | "lg"; onBlur?: () => void }) {
  const { refs, tabIdx, onKeyDown } = useRoving(options, value, onChange);
  return (
    <div id={id} role="radiogroup" aria-label={label} className={`ds-segmented ds-segmented--${size}${className ? ` ${className}` : ""}`} onBlur={onBlur}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value} ref={(n) => { refs.current[i] = n; }} type="button" role="radio" aria-checked={on}
            tabIndex={i === tabIdx ? 0 : -1} disabled={o.disabled}
            className={`ds-segmented__opt${on ? " is-on" : ""}`}
            onClick={() => onChange(o.value)} onKeyDown={(e) => onKeyDown(e, i)}
          >
            {o.icon && <Icon name={o.icon} size={18} />}
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default Chips;
