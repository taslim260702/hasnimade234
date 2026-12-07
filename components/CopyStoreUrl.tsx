'use client';

import { useState } from 'react';
import { Copy, Check } from '@/components/icons';

export default function CopyStoreUrl() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const url = `${window.location.origin}/`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button onClick={copy} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
      {copied ? <Check size={16} /> : <Copy size={16} />}
      {copied ? 'Tersalin' : 'Salin Tautan Toko'}
    </button>
  );
}
