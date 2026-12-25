import React, { useEffect, useRef, useState } from 'react';

export interface PickerOption {
  id: number;
  label: string;
  hint?: string;
}

interface IPickerProps {
  id: string;
  options: PickerOption[];
  onPick: (option: PickerOption) => unknown;
  /** Offers to add what was typed when nothing has that exact name. */
  onCreate?: (text: string) => unknown;
  /** Shown in the box when only one answer is allowed. */
  selected?: PickerOption;
  placeholder?: string;
  describedBy?: string;
  invalid?: boolean;
}

const MAX_SHOWN = 50;

/** A text box that suggests matches as you type. Pair it with a <label htmlFor={id}>. */
export const Picker = ({ id, options, onPick, onCreate, selected, placeholder, describedBy, invalid }: IPickerProps) => {
  const [text, setText] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (open) {
      list.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [open]);

  const term = (text ?? '').trim().toLowerCase();
  const matches = options.filter(option => option.label.toLowerCase().includes(term)).slice(0, MAX_SHOWN);
  const canCreate = Boolean(onCreate && term && !options.some(option => option.label.toLowerCase() === term));
  const count = matches.length + (canCreate ? 1 : 0);

  const close = () => {
    setOpen(false);
    setText(null);
    setActive(0);
  };

  const choose = (index: number) => {
    if (index < matches.length) {
      onPick(matches[index]);
    } else if (canCreate) {
      onCreate(text.trim());
    }
    close();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (count > 0) {
        setActive((active + (event.key === 'ArrowDown' ? 1 : count - 1)) % count);
      }
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (count > 0) {
        choose(active);
      }
    } else if (event.key === 'Escape' && open) {
      event.stopPropagation();
      close();
    }
  };

  const optionProps = (index: number) => ({
    id: `${id}-option-${index}`,
    role: 'option',
    'aria-selected': index === active,
    onMouseEnter: () => setActive(index),
    onClick: () => choose(index),
    ref(element: HTMLLIElement | null) {
      if (element && index === active) {
        element.scrollIntoView?.({ block: 'nearest' });
      }
    },
  });

  return (
    <div className="picker">
      <input
        id={id}
        type="text"
        className={`form-control${invalid ? ' is-invalid' : ''}`}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && count > 0 ? `${id}-option-${active}` : undefined}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        placeholder={placeholder}
        value={text ?? selected?.label ?? ''}
        onChange={event => {
          setText(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={event => event.target.select()}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
        onBlur={close}
      />
      {open && (
        // Keep focus in the text box while the mouse is on the list
        <ul ref={list} id={`${id}-list`} className="picker-list" role="listbox" onMouseDown={event => event.preventDefault()}>
          {matches.map((option, i) => (
            <li key={option.id} {...optionProps(i)}>
              <span>{option.label}</span>
              {option.hint && <span className="muted">{option.hint}</span>}
            </li>
          ))}
          {canCreate && <li {...optionProps(matches.length)}>Add &ldquo;{text.trim()}&rdquo; as a new skill</li>}
          {count === 0 && <li className="none">No matches</li>}
        </ul>
      )}
    </div>
  );
};

export default Picker;
