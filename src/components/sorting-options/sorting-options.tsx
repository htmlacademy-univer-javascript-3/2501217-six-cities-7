import { memo, useEffect, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent } from 'react';

import { SortType } from '@/const';
import type { Sorting } from '@/types/sorting';
import './sorting-options.css';

interface SortingOptionsProps {
  sorting: Sorting;
  onSortingChange: (sorting: Sorting) => void;
}

const ESCAPE_KEY = 'Escape';

const SortingOptionsView = ({ sorting, onSortingChange }: SortingOptionsProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const sortingRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleDocumentPointerDown = (evt: PointerEvent) => {
      const sortingElement = sortingRef.current;
      if (sortingElement && evt.target instanceof Node && !sortingElement.contains(evt.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleDocumentPointerDown);
    return () => {
      document.removeEventListener('pointerdown', handleDocumentPointerDown);
    };
  }, [isOpen]);

  const handleOptionClick = (option: Sorting) => {
    onSortingChange(option);
    toggleRef.current?.focus();
    setIsOpen(false);
  };

  const handleSortingBlur = (evt: FocusEvent<HTMLDivElement>) => {
    const nextElement = evt.relatedTarget;

    if (nextElement instanceof HTMLElement && !evt.currentTarget.contains(nextElement)) {
      setIsOpen(false);
    }
  };

  const handleSortingKeyDown = (evt: KeyboardEvent<HTMLDivElement>) => {
    if (isOpen && evt.key === ESCAPE_KEY) {
      toggleRef.current?.focus();
      setIsOpen(false);
    }
  };

  const handleToggleClick = () => {
    setIsOpen((wasOpen) => !wasOpen);
  };

  return (
    <div
      className="places__sorting"
      ref={sortingRef}
      onBlur={handleSortingBlur}
      onKeyDown={handleSortingKeyDown}
    >
      <span className="places__sorting-caption">Sort by </span>
      <button
        className="places__sorting-type sorting-options__toggle"
        ref={toggleRef}
        type="button"
        aria-expanded={isOpen}
        onClick={handleToggleClick}
      >
        {sorting}
        <svg className="places__sorting-arrow" width="7" height="4" aria-hidden="true">
          <use href="#icon-arrow-select" />
        </svg>
      </button>
      <ul hidden={!isOpen} className={`places__options places__options--custom${isOpen ? ' places__options--opened' : ''}`}>
        {Object.values(SortType).map((option) => (
          <li key={option}>
            <button
              className={`places__option sorting-options__option${option === sorting ? ' places__option--active' : ''}`}
              type="button"
              aria-pressed={option === sorting}
              onClick={() => handleOptionClick(option)}
            >
              {option}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const SortingOptions = memo(SortingOptionsView);
