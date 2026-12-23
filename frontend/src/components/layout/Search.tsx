'use client';

import React, { createContext, useCallback, useContext, useEffect, useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Cat } from '@/components/brand/Cat';
import { Icon } from '@/components/brand/Icon';
import { Dialog } from '@/components/ui/Dialog';
import { fetchSearchIndex, searchCatalog, type SearchResultItem } from '@/lib/search';
import './Search.css';

const SearchContext = createContext<() => void>(() => {});

/** Opens with the button or with Ctrl+K, on every page of the app. */
export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <SearchContext.Provider value={open}>
      {children}
      {isOpen && <SearchDialog onClose={() => setIsOpen(false)} />}
    </SearchContext.Provider>
  );
}

export function SearchButton({ className, children }: { className: string; children: React.ReactNode }) {
  const open = useContext(SearchContext);
  return (
    <button type="button" className={className} title="Search" onClick={open}>
      <span className="sidebar-icon"><Icon name="search" /></span>
      {children}
    </button>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [catalog, setCatalog] = useState<SearchResultItem[] | null>(null);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    fetchSearchIndex().then(items => {
      if (isCurrent) setCatalog(items);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  const results = searchCatalog(catalog ?? [], query).slice(0, 20);
  const hasQuery = query.trim() !== '';

  const choose = (item: SearchResultItem) => {
    onClose();
    router.push(item.href);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (results.length === 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = (selected + step + results.length) % results.length;
      setSelected(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(results[selected]);
    }
  };

  return (
    <Dialog title="Search" onClose={onClose}>
      <input
        data-autofocus
        type="text"
        role="combobox"
        aria-label="Search lessons and flashcards"
        aria-expanded={results.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={results.length > 0 ? `${listId}-${selected}` : undefined}
        className="search-input"
        placeholder="A topic, a word or a level"
        value={query}
        onChange={event => {
          setQuery(event.target.value);
          setSelected(0);
        }}
        onKeyDown={onKeyDown}
      />

      <ul id={listId} role="listbox" aria-label="Results" className="search-results" hidden={results.length === 0}>
        {results.map((item, index) => (
          <li
            key={item.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === selected}
            className="search-result"
            onClick={() => choose(item)}
            onMouseMove={() => setSelected(index)}
          >
            <Icon name={item.type === 'flashcard' ? 'flashcards' : 'lessons'} />
            <span className="search-result-text">
              <span className="search-result-title">{item.title}</span>
              <span className="search-result-place">{item.category}</span>
            </span>
            {item.badgeText && <span className="search-result-note">{item.badgeText}</span>}
          </li>
        ))}
      </ul>

      <div role="status">
        {hasQuery && catalog === null && <p className="search-message">Looking through the lessons...</p>}
        {hasQuery && catalog !== null && results.length === 0 && (
          <p className="search-message">
            <Cat mood="thinking" size={56} />
            Nothing for “{query.trim()}”. Try a level, like N5, or a shorter word.
          </p>
        )}
      </div>
    </Dialog>
  );
}
