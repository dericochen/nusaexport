'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { PublicUser, SavedAddress } from '@/lib/types';
import { validateFullShippingAddress } from '@/lib/validation';
import { useLang } from './LanguageProvider';
import OsmMapPicker from './OsmMapPicker';

const FALLBACK_COUNTRIES = [
  'Indonesia',
  'Singapore',
  'Malaysia',
  'Japan',
  'South Korea',
  'Australia',
  'Germany',
  'Netherlands',
  'United Kingdom',
  'France',
  'Italy',
  'United States',
  'Canada',
  'United Arab Emirates',
  'Saudi Arabia',
  'Switzerland',
  'Norway',
  'Sweden',
  'Spain',
  'Taiwan',
  'Hong Kong',
  'Thailand',
  'New Zealand',
];

interface Props {
  user: PublicUser;
  busy?: boolean;
  onChanged: () => Promise<void>;
  onFeedback?: (type: 'ok' | 'err', text: string) => void;
}

interface PinMatchState {
  valid: boolean;
  reason?: string;
  distanceKm?: number;
}

export default function AddressBookManager({ user, busy = false, onChanged, onFeedback }: Props) {
  const { lang, t } = useLang();
  const savedAddresses: SavedAddress[] = useMemo(() => user.savedAddresses || [], [user.savedAddresses]);
  const [showForm, setShowForm] = useState(savedAddresses.length === 0);
  const isFormOpen = showForm || savedAddresses.length === 0;
  const [submitting, setSubmitting] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [label, setLabel] = useState('Rumah');
  const [recipientName, setRecipientName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [country, setCountry] = useState('Indonesia');
  const [province, setProvince] = useState('');
  const [provinceId, setProvinceId] = useState('');
  const [city, setCity] = useState('');
  const [cityId, setCityId] = useState('');
  const [district, setDistrict] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [village, setVillage] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [addressDetail, setAddressDetail] = useState('');
  const [isDefault, setIsDefault] = useState(savedAddresses.length === 0);

  // Cascading location lists
  const [countries, setCountries] = useState<Array<{ id: string; name: string }>>(
    FALLBACK_COUNTRIES.map((name) => ({ id: name, name }))
  );
  const [states, setStates] = useState<Array<{ id: string; name: string }>>([]);
  const [cities, setCities] = useState<Array<{ id: string; name: string }>>([]);
  const [districts, setDistricts] = useState<Array<{ id: string; name: string }>>([]);
  const [villages, setVillages] = useState<Array<{ id: string; name: string }>>([]);

  // OpenStreetMap pin state
  const [pinLat, setPinLat] = useState<number | null>(null);
  const [pinLng, setPinLng] = useState<number | null>(null);
  const [mapZoom, setMapZoom] = useState<number>(13);
  const [mapLabel, setMapLabel] = useState<string>('');
  const [pinMatch, setPinMatch] = useState<PinMatchState | null>(null);
  const [geocoding, setGeocoding] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const geocodeSeqRef = useRef(0);

  // Load countries once when form is visible
  useEffect(() => {
    if (!isFormOpen) return;
    let cancelled = false;
    fetch('/api/locations?type=countries')
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && Array.isArray(d.items) && d.items.length > 0) {
          setCountries(d.items);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isFormOpen]);

  // Load provinces / states
  useEffect(() => {
    if (!isFormOpen || !country.trim()) return;
    let cancelled = false;
    fetch(`/api/locations?type=states&country=${encodeURIComponent(country)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setStates(Array.isArray(d.items) ? d.items : []);
      })
      .catch(() => {
        if (!cancelled) setStates([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isFormOpen, country]);

  // Load cities / regencies
  useEffect(() => {
    let cancelled = false;
    if (!isFormOpen || !country.trim() || (!province && !provinceId)) {
      queueMicrotask(() => {
        if (!cancelled) setCities([]);
      });
      return () => {
        cancelled = true;
      };
    }
    const qs = new URLSearchParams({
      type: 'cities',
      country,
      state: province,
      stateId: provinceId,
    });
    fetch(`/api/locations?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setCities(Array.isArray(d.items) ? d.items : []);
      })
      .catch(() => {
        if (!cancelled) setCities([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isFormOpen, country, province, provinceId]);

  // Load districts / kecamatan
  useEffect(() => {
    let cancelled = false;
    if (!isFormOpen || !country.trim() || (!city && !cityId)) {
      queueMicrotask(() => {
        if (!cancelled) setDistricts([]);
      });
      return () => {
        cancelled = true;
      };
    }
    const qs = new URLSearchParams({
      type: 'districts',
      country,
      state: province,
      city,
      cityId,
    });
    fetch(`/api/locations?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setDistricts(Array.isArray(d.items) ? d.items : []);
      })
      .catch(() => {
        if (!cancelled) setDistricts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isFormOpen, country, province, city, cityId]);

  // Load Indonesian kelurahan / desa
  useEffect(() => {
    let cancelled = false;
    if (!isFormOpen || country.toLowerCase() !== 'indonesia' || !districtId) {
      queueMicrotask(() => {
        if (!cancelled) setVillages([]);
      });
      return () => {
        cancelled = true;
      };
    }
    fetch(`/api/locations?type=villages&country=Indonesia&districtId=${encodeURIComponent(districtId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setVillages(Array.isArray(d.items) ? d.items : []);
      })
      .catch(() => {
        if (!cancelled) setVillages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isFormOpen, country, districtId]);

  const locateAddressOnMap = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!country.trim() || !city.trim()) return;
      const seq = ++geocodeSeqRef.current;
      setGeocoding(true);
      if (!opts?.silent) setFormError(null);
      try {
        const qs = new URLSearchParams({
          mode: 'search',
          country,
          province,
          city,
          district,
          village,
          postalCode,
          street: streetAddress,
          lang,
        });
        const res = await fetch(`/api/locations/geocode?${qs.toString()}`);
        const data = await res.json();
        if (seq !== geocodeSeqRef.current) return;
        if (!res.ok) {
          setPinMatch({
            valid: false,
            reason:
              data.error ||
              t('Lokasi belum ditemukan di OpenStreetMap. Periksa penulisan kota/jalan.', 'Location not found on OpenStreetMap. Check your city/street spelling.'),
          });
          return;
        }
        setPinLat(data.lat);
        setPinLng(data.lng);
        setMapZoom(data.zoom || 14);
        setMapLabel(data.displayName || `${city}, ${country}`);
        setPinMatch({ valid: true });
      } catch {
        if (seq !== geocodeSeqRef.current) return;
        setPinMatch({
          valid: false,
          reason: t('Gagal memuat peta OpenStreetMap. Coba klik "Sesuaikan Pin".', 'Failed to load OpenStreetMap location. Try clicking "Snap Pin".'),
        });
      } finally {
        if (seq === geocodeSeqRef.current) setGeocoding(false);
      }
    },
    [country, province, city, district, village, postalCode, streetAddress, lang, t]
  );

  // Auto-snap OpenStreetMap pin whenever country/province/city/district/village changes
  useEffect(() => {
    if (!isFormOpen || !country.trim() || !city.trim()) return;
    const timer = window.setTimeout(() => {
      void locateAddressOnMap({ silent: true });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [isFormOpen, country, province, city, district, village, locateAddressOnMap]);

  const verifyPinPosition = useCallback(
    async (lat: number, lng: number) => {
      setPinLat(lat);
      setPinLng(lng);
      const seq = ++geocodeSeqRef.current;
      setGeocoding(true);
      setFormError(null);
      try {
        const qs = new URLSearchParams({
          mode: 'reverse',
          lat: String(lat),
          lng: String(lng),
          country,
          province,
          city,
          lang,
        });
        const res = await fetch(`/api/locations/geocode?${qs.toString()}`);
        const data = await res.json();
        if (seq !== geocodeSeqRef.current) return;
        setMapLabel(data.displayName || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        if (data.match) {
          setPinMatch(data.match);
        } else {
          setPinMatch({ valid: true });
        }
      } catch {
        if (seq !== geocodeSeqRef.current) return;
        setPinMatch({
          valid: false,
          reason: t('Gagal memverifikasi titik peta. Coba geser pin atau klik "Sesuaikan Pin".', 'Failed to verify map pin. Try dragging again or snap to address.'),
        });
      } finally {
        if (seq === geocodeSeqRef.current) setGeocoding(false);
      }
    },
    [country, province, city, lang, t]
  );

  function handleUseMyGps() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setFormError(t('Browser Anda tidak mendukung deteksi lokasi GPS.', 'Your browser does not support GPS geolocation.'));
      return;
    }
    setGpsLoading(true);
    setFormError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setMapZoom(16);
        void verifyPinPosition(lat, lng);
      },
      () => {
        setGpsLoading(false);
        setFormError(
          t(
            'Izin lokasi ditolak. Silakan klik langsung pada peta OpenStreetMap atau tekan "Sesuaikan Pin ke Alamat".',
            'Location permission denied. Click directly on the OpenStreetMap or press "Snap Pin to Address".'
          )
        );
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    );
  }

  const addrValidation = useMemo(
    () =>
      validateFullShippingAddress(
        {
          recipientName,
          phone,
          country,
          province,
          city,
          postalCode,
          streetAddress,
          addressDetail,
        },
        lang
      ),
    [recipientName, phone, country, province, city, postalCode, streetAddress, addressDetail, lang]
  );

  const canSave =
    addrValidation.valid &&
    pinLat !== null &&
    pinLng !== null &&
    pinMatch?.valid === true &&
    !geocoding &&
    !submitting &&
    !busy;

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!addrValidation.valid) {
      setFormError(addrValidation.error);
      return;
    }
    if (pinLat === null || pinLng === null) {
      setFormError(
        t(
          'Tentukan titik lokasi di peta OpenStreetMap terlebih dahulu (tekan "Sesuaikan Pin ke Alamat" atau klik peta).',
          'Set your OpenStreetMap pin first (press "Snap Pin to Address" or click on the map).'
        )
      );
      return;
    }
    if (pinMatch && !pinMatch.valid) {
      setFormError(
        pinMatch.reason ||
          t('Titik peta OpenStreetMap harus sesuai dengan alamat yang dipilih.', 'OpenStreetMap pin must match your selected address.')
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: label.trim() || 'Alamat Utama',
          recipientName: recipientName.trim(),
          phone: phone.trim(),
          country: country.trim(),
          province: province.trim() || undefined,
          city: city.trim(),
          district: district.trim() || undefined,
          village: village.trim() || undefined,
          postalCode: postalCode.trim(),
          streetAddress: streetAddress.trim(),
          addressDetail: addressDetail.trim() || undefined,
          latitude: pinLat,
          longitude: pinLng,
          mapLabel: mapLabel || undefined,
          isDefault: isDefault || savedAddresses.length === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || t('Gagal menyimpan alamat.', 'Failed to save address.'));
      }
      // Reset fields for next address
      setLabel('Rumah');
      setProvince('');
      setProvinceId('');
      setCity('');
      setCityId('');
      setDistrict('');
      setDistrictId('');
      setVillage('');
      setPostalCode('');
      setStreetAddress('');
      setAddressDetail('');
      setPinLat(null);
      setPinLng(null);
      setMapLabel('');
      setPinMatch(null);
      setIsDefault(false);
      setShowForm(false);
      await onChanged();
      onFeedback?.(
        'ok',
        t(
          'Alamat lengkap & titik peta OpenStreetMap tersimpan dan otomatis tersinkron ke Keranjang & NusaAI.',
          'Full address & OpenStreetMap pin saved and automatically synced to Cart & NusaAI.'
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('Gagal menyimpan alamat.', 'Failed to save address.');
      setFormError(msg);
      onFeedback?.('err', msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSetDefault(id: string) {
    setActionId(id);
    try {
      const res = await fetch('/api/addresses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, setDefault: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal mengubah alamat utama.', 'Failed to set default address.'));
      await onChanged();
      onFeedback?.(
        'ok',
        t(
          'Alamat utama diperbarui dan otomatis tersinkron ke seluruh fitur.',
          'Default address updated and auto-synced across the app.'
        )
      );
    } catch (err) {
      onFeedback?.('err', err instanceof Error ? err.message : t('Gagal mengubah alamat utama.', 'Failed to update default address.'));
    } finally {
      setActionId(null);
    }
  }

  async function handleDelete(id: string) {
    setActionId(id);
    try {
      const res = await fetch(`/api/addresses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal menghapus alamat.', 'Failed to delete address.'));
      await onChanged();
      onFeedback?.('ok', t('Alamat dihapus dari buku alamat.', 'Address removed from address book.'));
    } catch (err) {
      onFeedback?.('err', err instanceof Error ? err.message : t('Gagal menghapus alamat.', 'Failed to delete address.'));
    } finally {
      setActionId(null);
    }
  }

  return (
    <section className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-accent" />
            <h2 className="text-base font-semibold text-ink">
              {t('Buku Alamat Pengiriman & Titik Peta', 'Shipping Address Book & Map Pin')}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-accent/25 bg-accent-soft px-2.5 py-0.5 text-[10px] font-semibold text-accent">
              <RefreshCw className="h-3 w-3" />
              {t('Sinkron Otomatis', 'Auto-Synced')}
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-secondary">
            {t(
              'Isi alamat lengkap (negara, provinsi, kota/kabupaten, kecamatan, kode pos) beserta titik peta OpenStreetMap yang sesuai. Alamat utama otomatis terpakai saat belanja, hitung ongkir, dan cari kopi.',
              'Add your full address (country, province/state, city, district, postal code) with a verified OpenStreetMap pin. Your default address automatically syncs to checkout, shipping rates, and coffee search.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((v) => !v);
            setFormError(null);
          }}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            showForm && savedAddresses.length > 0
              ? 'border border-border bg-canvas text-ink-secondary hover:text-ink'
              : 'bg-accent text-white hover:bg-accent-hover'
          }`}
        >
          {showForm && savedAddresses.length > 0 ? (
            <>
              <X className="h-3.5 w-3.5" />
              {t('Tutup Form', 'Close Form')}
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              {t('Tambah Alamat Baru', 'Add New Address')}
            </>
          )}
        </button>
      </div>

      {/* Saved Address Cards */}
      {savedAddresses.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {savedAddresses.map((sa) => {
            const working = actionId === sa.id || busy;
            const hasPin = typeof sa.latitude === 'number' && typeof sa.longitude === 'number';
            return (
              <div
                key={sa.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  sa.isDefault
                    ? 'border-accent bg-accent-soft/45 ring-1 ring-accent/25'
                    : 'border-border bg-canvas'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-roast px-2 py-0.5 text-[10px] font-bold text-[#fffdf8]">
                        {sa.label}
                      </span>
                      {sa.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded bg-accent px-2 py-0.5 text-[10px] font-bold text-white">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          {t('Alamat Utama', 'Default')}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={working}
                      onClick={() => handleDelete(sa.id)}
                      aria-label={t('Hapus alamat', 'Delete address')}
                      className="rounded p-1 text-ink-muted hover:bg-[#f7ebe9] hover:text-[#9b2c20] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="text-sm font-semibold text-ink">
                    {sa.recipientName} <span className="font-mono text-xs font-normal text-ink-secondary">· {sa.phone}</span>
                  </p>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {sa.streetAddress}
                    {sa.addressDetail ? ` (${sa.addressDetail})` : ''}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {[sa.village, sa.district, sa.city, sa.province, sa.country, sa.postalCode]
                      .filter(Boolean)
                      .join(', ')}
                  </p>

                  {hasPin ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent/25 bg-surface px-2.5 py-1.5 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium text-accent">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          OpenStreetMap: {sa.latitude!.toFixed(4)}, {sa.longitude!.toFixed(4)}
                        </span>
                      </span>
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${sa.latitude}&mlon=${sa.longitude}#map=16/${sa.latitude}/${sa.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-accent hover:underline"
                      >
                        {t('Lihat Peta', 'Open Map')}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ) : (
                    <p className="text-[10px] text-[#8a4c18]">
                      {t('Belum ada titik pin peta — tambah alamat baru untuk mengunci titik OpenStreetMap.', 'No map pin saved yet — add a new address to lock your OpenStreetMap pin.')}
                    </p>
                  )}
                </div>

                {!sa.isDefault && (
                  <div className="mt-3 border-t border-border/70 pt-2.5">
                    <button
                      type="button"
                      disabled={working}
                      onClick={() => handleSetDefault(sa.id)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-accent/40 bg-surface py-1.5 text-xs font-semibold text-accent hover:bg-accent-soft disabled:opacity-50"
                    >
                      <Star className="h-3.5 w-3.5" />
                      {working
                        ? t('Menyinkronkan...', 'Syncing...')
                        : t('Jadikan Alamat Utama', 'Set as Default Address')}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-caramel/60 bg-[#fdf8f0] px-4 py-3 text-xs text-[#5c3318]">
          {t(
            'Anda belum menyimpan alamat pengiriman. Lengkapi form di bawah + titik peta OpenStreetMap sekali saja agar otomatis tersinkron ke seluruh aplikasi.',
            'You have not saved a shipping address yet. Complete the form below + OpenStreetMap pin once to auto-sync across the entire app.'
          )}
        </div>
      )}

      {/* Full Cascading Address + OpenStreetMap Pin Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSaveAddress}
          noValidate
          className="space-y-4 rounded-xl border border-caramel/40 bg-canvas p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <h3 className="text-sm font-semibold text-ink">
              {t('Tambah Alamat Lengkap & Titik Peta', 'Add Full Address & Map Pin')}
            </h3>
            <span className="text-[11px] font-medium text-[#b93222]">
              <span className="font-bold">*</span> {t('Wajib diisi', 'Required')}
            </span>
          </div>

          {/* Label quick pills */}
          <div className="space-y-1.5">
            <label className="block text-xs text-ink-secondary">
              {t('Label Alamat', 'Address Label')}
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {['Rumah', 'Kafe / Roastery', 'Gudang', 'Kantor'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLabel(preset)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    label === preset
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-surface text-ink-secondary hover:border-caramel'
                  }`}
                >
                  {preset}
                </button>
              ))}
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={t('Atau tulis label sendiri...', 'Or custom label...')}
                className="min-w-[140px] flex-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs focus:border-caramel focus:outline-none"
              />
            </div>
          </div>

          {/* Recipient & Phone */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Nama Penerima', 'Recipient Full Name')}
                <span className="ml-0.5 font-bold text-[#b93222]">*</span>
              </label>
              <input
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder={t('Nama lengkap penerima paket', 'Recipient full name')}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('No. Telepon / WhatsApp', 'Phone / WhatsApp')}
                <span className="ml-0.5 font-bold text-[#b93222]">*</span>
              </label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+62 812..."
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm focus:border-caramel focus:outline-none"
              />
            </div>
          </div>

          {/* Cascading Region Selectors: Country -> Province -> City/Regency -> District -> Village -> Postal Code */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="min-w-0">
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Negara', 'Country')}
                <span className="ml-0.5 font-bold text-[#b93222]">*</span>
              </label>
              <select
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setProvince('');
                  setProvinceId('');
                  setCity('');
                  setCityId('');
                  setDistrict('');
                  setDistrictId('');
                  setVillage('');
                  setPinLat(null);
                  setPinLng(null);
                  setPinMatch(null);
                }}
                className="w-full max-w-full truncate rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
              >
                {countries.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Provinsi / Negara Bagian', 'Province / State')}
                <span className="ml-0.5 font-bold text-[#b93222]">*</span>
              </label>
              {states.length > 0 ? (
                <select
                  value={province}
                  onChange={(e) => {
                    const found = states.find((s) => s.name === e.target.value);
                    setProvince(e.target.value);
                    setProvinceId(found?.id || '');
                    setCity('');
                    setCityId('');
                    setDistrict('');
                    setDistrictId('');
                    setVillage('');
                    setPinMatch(null);
                  }}
                  className="w-full max-w-full truncate rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
                >
                  <option value="">{t('Pilih Provinsi / State', 'Select Province / State')}</option>
                  {states.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={province}
                  onChange={(e) => {
                    setProvince(e.target.value);
                    setProvinceId('');
                    setPinMatch(null);
                  }}
                  placeholder={t('Contoh: Jawa Barat / Bavaria', 'e.g., West Java / Bavaria')}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
                />
              )}
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Kota / Kabupaten', 'City / Regency')}
                <span className="ml-0.5 font-bold text-[#b93222]">*</span>
              </label>
              {cities.length > 0 ? (
                <select
                  value={city}
                  onChange={(e) => {
                    const found = cities.find((c) => c.name === e.target.value);
                    setCity(e.target.value);
                    setCityId(found?.id || '');
                    setDistrict('');
                    setDistrictId('');
                    setVillage('');
                    setPinMatch(null);
                  }}
                  className="w-full max-w-full truncate rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
                >
                  <option value="">{t('Pilih Kota / Kabupaten', 'Select City / Regency')}</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setCityId('');
                    setPinMatch(null);
                  }}
                  placeholder={t('Contoh: Kota Bandung / Hamburg', 'e.g., Bandung / Hamburg')}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
                />
              )}
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Kecamatan / Distrik', 'District / Suburb')}
              </label>
              {districts.length > 0 && country.toLowerCase() === 'indonesia' ? (
                <select
                  value={district}
                  onChange={(e) => {
                    const found = districts.find((d) => d.name === e.target.value);
                    setDistrict(e.target.value);
                    setDistrictId(found?.id || '');
                    setVillage('');
                  }}
                  className="w-full max-w-full truncate rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
                >
                  <option value="">{t('Pilih Kecamatan', 'Select District')}</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <input
                    list="nusa-dash-districts"
                    value={district}
                    onChange={(e) => {
                      setDistrict(e.target.value);
                      setDistrictId('');
                    }}
                    placeholder={t('Kecamatan / Distrik', 'District / Suburb')}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
                  />
                  <datalist id="nusa-dash-districts">
                    {districts.map((d) => (
                      <option key={d.id} value={d.name} />
                    ))}
                  </datalist>
                </>
              )}
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Kelurahan / Desa', 'Village / Ward')}
              </label>
              {villages.length > 0 && country.toLowerCase() === 'indonesia' ? (
                <select
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full max-w-full truncate rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
                >
                  <option value="">{t('Pilih Kelurahan / Desa', 'Select Village / Ward')}</option>
                  {villages.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder={t('Kelurahan / Desa', 'Village / Neighborhood')}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
                />
              )}
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Kode Pos', 'Postal Code')}
                <span className="ml-0.5 font-bold text-[#b93222]">*</span>
              </label>
              <input
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="40111"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm focus:border-caramel focus:outline-none"
              />
            </div>
          </div>

          {/* Street & Landmark */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Alamat Lengkap (Nama Jalan, No. Rumah / Gedung)', 'Full Street Address (Street, House / Building No.)')}
                <span className="ml-0.5 font-bold text-[#b93222]">*</span>
              </label>
              <input
                required
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder={t('Contoh: Jl. Braga No. 12, RT 02/RW 04', 'e.g., 12 Braga Street, Suite 4B')}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Detail Patokan Alamat', 'Address Landmark / Unit Details')}
              </label>
              <input
                value={addressDetail}
                onChange={(e) => setAddressDetail(e.target.value)}
                placeholder={t('Lantai, blok, unit, atau warna pagar', 'Floor, block, unit, or gate color')}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
              />
            </div>
          </div>

          {/* Interactive OpenStreetMap Pinpicker */}
          <div className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Compass className="h-4 w-4 text-accent" />
                  <span>
                    {t('Titik Peta Lokasi (OpenStreetMap)', 'Location Map Pin (OpenStreetMap)')}
                    <span className="ml-0.5 font-bold text-[#b93222]">*</span>
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-ink-secondary">
                  {t(
                    'Klik atau geser pin merah tepat ke lokasi Anda. Titik peta wajib berada di kota & negara yang sama dengan alamat di atas.',
                    'Click or drag the red pin to your exact spot. The map pin must match the country & city selected above.'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={!city.trim() || geocoding}
                  onClick={() => void locateAddressOnMap()}
                  className="inline-flex items-center gap-1 rounded-lg border border-accent/40 bg-accent-soft px-2.5 py-1.5 text-[11px] font-semibold text-accent hover:bg-[#e5d2b6] disabled:opacity-50"
                >
                  {geocoding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
                  {t('Sesuaikan Pin ke Alamat', 'Snap Pin to Address')}
                </button>
                <button
                  type="button"
                  disabled={gpsLoading || geocoding}
                  onClick={handleUseMyGps}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-caramel disabled:opacity-50"
                >
                  {gpsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5 text-caramel" />}
                  {t('GPS Saya', 'My GPS')}
                </button>
              </div>
            </div>

            <OsmMapPicker
              lat={pinLat}
              lng={pinLng}
              zoom={mapZoom}
              heightClass="h-56 sm:h-64"
              onSelectPosition={(lat, lng) => void verifyPinPosition(lat, lng)}
            />

            {/* Live OpenStreetMap Pin Match Verification Banner */}
            {geocoding ? (
              <div className="flex items-center gap-2 rounded-lg border border-caramel/40 bg-[#fdf8f0] px-3 py-2 text-xs text-[#5c3318]">
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                <span>{t('Memverifikasi kesesuaian titik peta OpenStreetMap dengan alamat...', 'Verifying OpenStreetMap pin against your address...')}</span>
              </div>
            ) : pinMatch?.valid ? (
              <div className="rounded-lg border border-accent/30 bg-accent-soft/60 px-3 py-2 text-xs text-accent">
                <p className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{t('Titik peta OpenStreetMap sesuai dengan alamat Anda', 'OpenStreetMap pin matches your selected address')}</span>
                </p>
                {mapLabel && <p className="mt-0.5 text-[11px] text-ink-secondary">{mapLabel}</p>}
                {pinLat !== null && pinLng !== null && (
                  <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                    Lat: {pinLat.toFixed(6)}, Lng: {pinLng.toFixed(6)}
                  </p>
                )}
              </div>
            ) : pinMatch && !pinMatch.valid ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs text-[#8a2f22]">
                <div className="flex min-w-0 items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold">{t('Titik peta belum sesuai alamat', 'Map pin does not match address')}</p>
                    <p className="mt-0.5 text-[11px]">{pinMatch.reason}</p>
                  </div>
                </div>
                {city.trim() && (
                  <button
                    type="button"
                    onClick={() => void locateAddressOnMap()}
                    className="shrink-0 rounded-md bg-[#8a2f22] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    {t('Geser Pin ke Alamat', 'Snap Pin to Address')}
                  </button>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-ink-muted">
                {t(
                  'Pilih Negara, Provinsi, dan Kota/Kabupaten terlebih dahulu — pin OpenStreetMap akan otomatis bergerak ke lokasi tersebut.',
                  'Select Country, Province/State, and City first — the OpenStreetMap pin will automatically move there.'
                )}
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={isDefault || savedAddresses.length === 0}
              disabled={savedAddresses.length === 0}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="accent-accent"
            />
            <span>
              {t(
                'Jadikan sebagai Alamat Utama (otomatis tersinkron ke profil, keranjang & ongkir)',
                'Set as Default Address (auto-synced to profile, cart & shipping quotes)'
              )}
            </span>
          </label>

          {!addrValidation.valid && (
            <p className="rounded-lg border border-[#e7cbc6] bg-[#fdf5f4] px-3 py-2 text-[11px] text-[#8a2f22]">
              {t('Lengkapi kolom wajib berikut:', 'Complete required fields:')}{' '}
              <strong>{addrValidation.missing.join(', ')}</strong>
            </p>
          )}

          {formError && (
            <p className="rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs font-medium text-[#8a2f22]">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {savedAddresses.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setFormError(null);
                }}
                className="rounded-lg border border-border bg-surface px-4 py-2 text-xs font-medium text-ink-secondary hover:text-ink"
              >
                {t('Batal', 'Cancel')}
              </button>
            )}
            <button
              type="submit"
              disabled={!canSave}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
              {submitting
                ? t('Menyimpan & menyinkronkan...', 'Saving & syncing...')
                : t('Simpan Alamat & Kunci Titik Peta', 'Save Address & Lock Map Pin')}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
