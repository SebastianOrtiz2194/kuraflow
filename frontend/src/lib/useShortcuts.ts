import { useEffect, useRef } from 'react';

/** Keys for the whole page. They rest while you write in a field or hold a modifier key. */
export function useShortcuts(onKey: (event: KeyboardEvent) => void) {
  const handler = useRef(onKey);
  useEffect(() => {
    handler.current = onKey;
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (event.target instanceof HTMLElement && event.target.matches('input:not([type="radio"]), textarea, select')) return;
      handler.current(event);
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);
}
