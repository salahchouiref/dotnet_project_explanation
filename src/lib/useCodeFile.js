import { useEffect, useState } from 'react';

const cache = new Map();

/** Loads a file copied by scripts/sync.mjs: { lines, html }. */
export function useCodeFile(path) {
  const [state, setState] = useState({ path: null, file: null, error: false });

  useEffect(() => {
    let active = true;
    if (!cache.has(path)) {
      cache.set(path, fetch(`${import.meta.env.BASE_URL}code/${path}.json`).then(response => {
        if (!response.ok) throw new Error(response.statusText);
        return response.json();
      }));
    }
    cache.get(path).then(
      file => active && setState({ path, file, error: false }),
      () => { cache.delete(path); if (active) setState({ path, file: null, error: true }); });
    return () => { active = false; };
  }, [path]);

  return state.path === path ? state : { file: null, error: false };
}
