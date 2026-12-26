'use client';

import React from 'react';
import { Clock, Ship } from 'lucide-react';
import { useLang } from './LanguageProvider';
import type { PurchaseOrder } from '@/lib/types';

export default function OrderTimeline({ order }: { order: PurchaseOrder }) {
  const { t } = useLang();
  const events = order.auditEvents || [];
  const meta = order.shipmentMeta;

  if (events.length === 0 && !meta?.trackingNumber && !meta?.vesselName && !meta?.containerNumber) {
    return null;
  }

  return (
    <div className="mt-3 space-y-2.5 rounded-lg border border-border bg-surface p-3">
      {meta && (meta.trackingNumber || meta.vesselName || meta.containerNumber) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border pb-2 text-[11px] text-ink-secondary">
          <span className="inline-flex items-center gap-1 font-medium text-ink">
            <Ship className="h-3.5 w-3.5 text-accent" /> {t('Pengapalan', 'Shipment')}
          </span>
          {meta.trackingNumber && (
            <span className="font-mono">B/L / AWB: <strong className="text-ink">{meta.trackingNumber}</strong></span>
          )}
          {meta.vesselName && <span>{t('Kapal/Kurir:', 'Vessel/Carrier:')} {meta.vesselName}</span>}
          {meta.containerNumber && <span className="font-mono">{t('Kontainer:', 'Container:')} {meta.containerNumber}</span>}
        </div>
      )}

      {events.length > 0 && (
        <details className="text-[11px]">
          <summary className="flex cursor-pointer items-center gap-1.5 font-medium text-ink-secondary hover:text-ink">
            <Clock className="h-3 w-3 text-caramel" />
            {t(`Riwayat Audit Lintas Peran (${events.length} catatan)`, `Cross-Role Audit Trail (${events.length} events)`)}
          </summary>
          <ol className="mt-2 space-y-1.5 border-l border-border pl-3">
            {events.map((ev, idx) => (
              <li key={`${ev.at}-${idx}`}>
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-mono font-medium text-ink">{ev.event}</span>
                  <span className="font-mono text-[10px] text-ink-muted">
                    {ev.at.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
                <p className="text-ink-secondary">
                  {ev.actor} ({ev.role}): {ev.detail}
                </p>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
