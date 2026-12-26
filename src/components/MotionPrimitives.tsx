'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, ChevronDown } from 'lucide-react';

/** Subtle pointer-follow magnetic wrapper for primary buttons/links */
export function MagneticWrap({
  children,
  className = '',
  strength = 0.22,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({
      x: Math.max(-7, Math.min(7, dx)),
      y: Math.max(-5, Math.min(5, dy)),
    });
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: offset.x === 0 && offset.y === 0 ? 'transform 320ms cubic-bezier(0.22,1,0.36,1)' : 'transform 90ms ease-out',
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </div>
  );
}

/** Card with warm caramel pointer-following spotlight highlight and optional subtle 3D tilt */
export function SpotlightTiltCard({
  children,
  className = '',
  tilt = true,
  spotlightColor = 'rgba(200, 125, 50, 0.12)',
}: {
  children: React.ReactNode;
  className?: string;
  tilt?: boolean;
  spotlightColor?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });
  const [rot, setRot] = useState({ rx: 0, ry: 0 });

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    setSpot({ x: px, y: py, active: true });
    if (
      tilt &&
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const rx = ((py - 50) / 50) * -4.5;
      const ry = ((px - 50) / 50) * 5.5;
      setRot({ rx, ry });
    }
  }

  function handleLeave() {
    setSpot((s) => ({ ...s, active: false }));
    setRot({ rx: 0, ry: 0 });
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{
        transform: tilt
          ? `perspective(1000px) rotateX(${rot.rx}deg) rotateY(${rot.ry}deg)`
          : undefined,
        transition: spot.active
          ? 'transform 120ms ease-out, border-color 200ms ease, box-shadow 200ms ease'
          : 'transform 380ms cubic-bezier(0.22,1,0.36,1), border-color 200ms ease, box-shadow 200ms ease',
      }}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, ${spotlightColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/** Accessible sticky-header dropdown menu with click-outside & Escape close */
export function HeaderDropdown({
  label,
  items,
}: {
  label: string;
  items: Array<{ href: string; title: string; desc?: string }>;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-[#d8c7b4] transition-colors hover:bg-[#2a1b12] hover:text-white"
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-40 mt-2 w-64 rounded-xl border border-[#3d2a1e] bg-[#23160f] p-2 shadow-2xl">
          {items.map((item) => (
            <Link
              key={item.href + item.title}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-[#322015]"
            >
              <p className="text-sm font-medium text-[#fff9f0]">{item.title}</p>
              {item.desc && <p className="mt-0.5 text-xs text-[#cbb8a4]">{item.desc}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/** Smooth-scroll Back-to-Top floating button */
export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 360);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      aria-label="Kembali ke atas"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-[#4f3624] bg-roast text-crema shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-caramel hover:bg-caramel hover:text-roast"
    >
      <ArrowUp className="h-4 w-4" />
    </button>
  );
}
