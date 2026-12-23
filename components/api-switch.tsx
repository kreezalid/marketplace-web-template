'use client';

import { useEffect, useRef } from 'react';

const STORAGE_KEY = 'show-api-calls';

/**
 * The checkbox of the "Show the API calls" mode. The styles read its state, so it works
 * without this script; the script only keeps it checked across full page loads, such as a
 * search or a filter, in the visitor's browser.
 */
export function ApiSwitch({ id }: { id: string }) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      if (input.current && localStorage.getItem(STORAGE_KEY) === '1') {
        input.current.checked = true;
      }
    } catch {
      // Storage is blocked: the switch starts unchecked on every load.
    }
  }, []);

  function remember(checked: boolean) {
    try {
      if (checked) {
        localStorage.setItem(STORAGE_KEY, '1');
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Same: the switch still works on this page.
    }
  }

  return <input ref={input} id={id} type="checkbox" className="accent-accent" onChange={(event) => remember(event.target.checked)} />;
}
