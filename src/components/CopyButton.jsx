import { useState } from 'react';

export default function CopyButton({ text }) {
  const [label, setLabel] = useState('Copy');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setLabel('Copied');
    } catch {
      setLabel('Not allowed');
    }
    setTimeout(() => setLabel('Copy'), 1500);
  }
  return <button className="copy" onClick={copy}>{label}</button>;
}
