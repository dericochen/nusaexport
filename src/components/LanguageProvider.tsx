'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { AppLanguage } from '@/lib/types';

interface LangContextValue {
  lang: AppLanguage;
  setLang: (l: AppLanguage) => void;
  t: (id: string, en: string) => string;
}

const LangContext = createContext<LangContextValue>({
  lang: 'id',
  setLang: () => {},
  t: (id) => id,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [lang, setLangState] = useState<AppLanguage>('id');

  useEffect(() => {
    let cancelled = false;
    try {
      const saved = window.localStorage.getItem('nusaexport_lang');
      if (saved === 'en' || saved === 'id') {
        document.documentElement.lang = saved;
        document.title =
          saved === 'en'
            ? 'NusaExport — Direct-Trade Indonesian Coffee Marketplace'
            : 'NusaExport — Belanja & Kirim Kopi Asli Indonesia';
        queueMicrotask(() => {
          if (!cancelled) setLangState(saved);
        });
      }
    } catch {
      // Ignore storage errors
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const apply = () => {
      document.documentElement.lang = lang;
      document.title =
        lang === 'en'
          ? 'NusaExport — Direct-Trade Indonesian Coffee Marketplace'
          : 'NusaExport — Belanja & Kirim Kopi Asli Indonesia';
    };
    apply();
    const timer = window.setTimeout(apply, 150);
    return () => window.clearTimeout(timer);
  }, [lang, pathname]);

  function setLang(next: AppLanguage) {
    setLangState(next);
    try {
      window.localStorage.setItem('nusaexport_lang', next);
    } catch {
      // Ignore storage errors
    }
  }

  function t(id: string, en: string) {
    return lang === 'en' ? en : id;
  }

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Bahasa / Language"
      className="inline-flex items-center rounded-lg border border-[#d99a4e]/45 bg-[#3a2214] p-0.5 text-[11px] font-bold"
    >
      {(['id', 'en'] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          className={`rounded-md px-2 py-1 uppercase transition-colors ${
            lang === code ? 'bg-[#d99a4e] text-[#1c1009]' : 'text-[#f3e6d3] hover:text-[#f0c674]'
          }`}
        >
          {compact ? code : code === 'id' ? 'ID' : 'EN'}
        </button>
      ))}
    </div>
  );
}
