import { useEffect, useState } from 'react';

/** Like useState, but the value is kept in the browser and shared by all the components. */
export function useStored(key, initial) {
  const read = () => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; }
  };
  const [value, setValue] = useState(read);

  useEffect(() => {
    const refresh = event => { if (event.detail === key) setValue(read()); };
    window.addEventListener('stored', refresh);
    return () => window.removeEventListener('stored', refresh);
  }, [key]);

  const save = next => {
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('stored', { detail: key }));
  };
  return [value, save];
}
