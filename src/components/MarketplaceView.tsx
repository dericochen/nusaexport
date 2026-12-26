'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Globe,
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import CoffeeBeanLogo from './CoffeeBeanLogo';
import { LanguageToggle, useLang } from './LanguageProvider';
import { ScrollProgressBar, ScrollReveal } from './ScrollEffects';
import {
  BackToTopButton,
  MagneticWrap,
  SpotlightTiltCard,
} from './MotionPrimitives';
import type {
  CartItemInput,
  CoffeeVariety,
  DestinationCountry,
  Incoterms,
  LogisticsQuote,
  OrderType,
  PortRouteOption,
  ProcessedBatch,
  SavedAddress,
  ShippingPriority,
} from '@/lib/types';
import { AppState, formatIdr, formatKg, formatUsd } from './ui';

const WORLD_COUNTRIES = [
  'Germany',
  'Japan',
  'United States',
  'Singapore',
  'Australia',
  'United Arab Emirates',
  'Indonesia',
  'Netherlands',
  'United Kingdom',
  'France',
  'Italy',
  'South Korea',
  'Malaysia',
  'Canada',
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

function computeTierPrice(batch: ProcessedBatch, qtyKg: number) {
  let discountPct = 0;
  for (const tier of batch.wholesaleTiers) {
    if (qtyKg >= tier.minKg && tier.discountPct > discountPct) {
      discountPct = tier.discountPct;
    }
  }
  return {
    unitPriceUsd: Number((batch.unitPriceUsd * (1 - discountPct / 100)).toFixed(2)),
    discountPct,
  };
}

export default function MarketplaceView() {
  const router = useRouter();
  const { t } = useLang();
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [variety, setVariety] = useState<'ALL' | CoffeeVariety>('ALL');
  const [sortBy, setSortBy] = useState<'cupping' | 'price' | 'stock'>('cupping');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [provinceFilter, setProvinceFilter] = useState('ALL');

  const [cart, setCart] = useState<Record<string, number>>({});
  const [sampleKeys, setSampleKeys] = useState<Record<string, boolean>>({});
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [detailBatch, setDetailBatch] = useState<ProcessedBatch | null>(null);
  const [destination, setDestination] = useState<DestinationCountry>('Indonesia');
  const [incoterms, setIncoterms] = useState<Incoterms>('CIF');
  const [priority, setPriority] = useState<ShippingPriority>('BALANCED');
  const [address, setAddress] = useState({
    recipientName: '',
    phone: '',
    streetAddress: '',
    province: '',
    provinceId: '',
    city: '',
    cityId: '',
    district: '',
    districtId: '',
    village: '',
    postalCode: '',
  });
  const [countries, setCountries] = useState<Array<{ id: string; name: string }>>(
    WORLD_COUNTRIES.map((name) => ({ id: name, name }))
  );
  const [states, setStates] = useState<Array<{ id: string; name: string }>>([]);
  const [cities, setCities] = useState<Array<{ id: string; name: string }>>([]);
  const [districts, setDistricts] = useState<Array<{ id: string; name: string }>>([]);
  const [villages, setVillages] = useState<Array<{ id: string; name: string }>>([]);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherInfo, setVoucherInfo] = useState<{ code: string; discountUsd: number; description: string } | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddrId, setSelectedAddrId] = useState<string | null>(null);
  const [showNewAddrForm, setShowNewAddrForm] = useState(true);
  const [addrLabel, setAddrLabel] = useState('Alamat Utama');
  const [savingAddr, setSavingAddr] = useState(false);
  const [quote, setQuote] = useState<LogisticsQuote | null>(null);
  const [quotedKey, setQuotedKey] = useState<string | null>(null);
  const [selectedPortId, setSelectedPortId] = useState<string | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [aiSearchLoading, setAiSearchLoading] = useState(false);
  const [aiSearchError, setAiSearchError] = useState<string | null>(null);
  const [aiSearchResult, setAiSearchResult] = useState<{
    message: string;
    engine: string;
    exactMatchIds: string[];
    alternatives: Array<{ batchId: string; code: string; title: string; processorName: string; mismatches: string[] }>;
  } | null>(null);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        const app = data as AppState;
        setState(app);
        const list = app.currentUser?.savedAddresses || [];
        setSavedAddresses(list);
        if (list.length > 0) {
          setShowNewAddrForm(false);
          const def = list.find((a) => a.isDefault) || list[0];
          setSelectedAddrId((prev) => prev || def.id);
          if (def.country) setDestination(def.country);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  // Honor ?search= query string when arriving from a seller storefront page
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || typeof window === 'undefined') return;
      const q = new URLSearchParams(window.location.search).get('search');
      if (q) setSearch(q);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist wholesale cart in localStorage across login redirects
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = window.localStorage.getItem('nusaexport_cart_v1');
        if (saved) setCart(JSON.parse(saved) as Record<string, number>);
        const savedSamples = window.localStorage.getItem('nusaexport_samples_v1');
        if (savedSamples) setSampleKeys(JSON.parse(savedSamples) as Record<string, boolean>);
        const savedAddr = window.localStorage.getItem('nusaexport_addr_v1');
        if (savedAddr) setAddress((prev) => ({ ...prev, ...JSON.parse(savedAddr) }));
      } catch {
        // Ignore corrupt storage
      } finally {
        setCartHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem('nusaexport_cart_v1', JSON.stringify(cart));
      window.localStorage.setItem('nusaexport_samples_v1', JSON.stringify(sampleKeys));
      window.localStorage.setItem('nusaexport_addr_v1', JSON.stringify(address));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart, sampleKeys, address, cartHydrated]);

  const readyBatches = useMemo(() => {
    if (!state) return [];
    const q = search.trim().toLowerCase();
    return state.processedBatches
      .filter((b) => b.status === 'READY' && b.availableKg > 0)
      .filter((b) => (aiSearchResult ? aiSearchResult.exactMatchIds.includes(b.id) : true))
      .filter((b) => (variety === 'ALL' ? true : b.variety === variety))
      .filter((b) => (provinceFilter === 'ALL' ? true : (b.province || b.region).toLowerCase().includes(provinceFilter.toLowerCase())))
      .filter((b) => (verifiedOnly ? b.verifiedListing : true))
      .filter((b) => {
        if (!q || aiSearchResult) return true;
        return (
          b.processorName.toLowerCase().includes(q) ||
          b.region.toLowerCase().includes(q) ||
          b.variety.toLowerCase().includes(q) ||
          b.processMethod.toLowerCase().includes(q) ||
          b.code.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (aiSearchResult) {
          return aiSearchResult.exactMatchIds.indexOf(a.id) - aiSearchResult.exactMatchIds.indexOf(b.id);
        }
        if (sortBy === 'price') return a.unitPriceUsd - b.unitPriceUsd;
        if (sortBy === 'stock') return b.availableKg - a.availableKg;
        return Number(b.featured) - Number(a.featured) || b.cuppingScore - a.cuppingScore;
      });
  }, [state, search, variety, provinceFilter, verifiedOnly, sortBy, aiSearchResult]);

  const provinceOptions = useMemo(() => {
    if (!state) return [];
    const set = new Set<string>();
    for (const b of state.processedBatches) {
      if (b.province) set.add(b.province);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [state]);

  async function handleAiSearch() {
    const q = search.trim();
    if (q.length < 3) {
      setAiSearchError('Tulis kebutuhan kopi minimal 3 karakter (contoh: kopi arabica 15kg lampung).');
      return;
    }
    setAiSearchLoading(true);
    setAiSearchError(null);
    try {
      const res = await fetch('/api/marketplace/ai-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiSearchResult(null);
        throw new Error(data.error || 'Pencarian AI gagal.');
      }
      setAiSearchResult(data);
    } catch (err) {
      setAiSearchError(err instanceof Error ? err.message : 'Pencarian AI gagal.');
    } finally {
      setAiSearchLoading(false);
    }
  }

  const cartItems = useMemo(() => {
    if (!state) return [];
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([batchId, qtyKg]) => {
        const batch = state.processedBatches.find((b) => b.id === batchId);
        if (!batch) return null;
        const orderType: OrderType = sampleKeys[batchId] ? 'SAMPLE' : 'BULK';
        const pricing =
          orderType === 'SAMPLE'
            ? {
                unitPriceUsd: batch.samplePriceUsd ?? Math.max(12, Math.round(batch.unitPriceUsd * 2.2)),
                discountPct: 0,
              }
            : computeTierPrice(batch, qtyKg);
        return { batch, qtyKg, orderType, ...pricing };
      })
      .filter(Boolean) as Array<{
      batch: ProcessedBatch;
      qtyKg: number;
      orderType: OrderType;
      unitPriceUsd: number;
      discountPct: number;
    }>;
  }, [cart, sampleKeys, state]);

  const totals = useMemo(() => {
    const totalKg = cartItems.reduce((s, i) => s + i.qtyKg, 0);
    const subtotalUsd = cartItems.reduce((s, i) => s + i.unitPriceUsd * i.qtyKg, 0);
    const estPerKg = destination.trim().toLowerCase() === 'indonesia' ? 0.08 : 0.42;
    const freightUsd = incoterms === 'CIF' ? totalKg * estPerKg : 0;
    const grandTotalUsd = Number((subtotalUsd + freightUsd).toFixed(2));
    const fx = state?.fx.rate || 16250;
    return {
      totalKg,
      subtotalUsd,
      freightUsd,
      grandTotalUsd,
      grandTotalIdr: Math.round(grandTotalUsd * fx),
    };
  }, [cartItems, destination, incoterms, state?.fx.rate]);

  function addToCart(batch: ProcessedBatch, amount: number, asSample = false) {
    // Require login before creating or adding to cart
    if (!state?.currentUser) {
      setNotice({
        type: 'err',
        text: 'Silakan masuk atau daftar akun terlebih dahulu sebelum menambahkan kopi ke keranjang.',
      });
      router.push('/login');
      return;
    }
    if (asSample) {
      setSampleKeys((prev) => ({ ...prev, [batch.id]: true }));
      setCart((prev) => ({ ...prev, [batch.id]: 1 }));
      setCartOpen(true);
      return;
    }
    setSampleKeys((prev) => {
      const copy = { ...prev };
      delete copy[batch.id];
      return copy;
    });
    setCart((prev) => {
      const current = sampleKeys[batch.id] ? 0 : prev[batch.id] || 0;
      const next = Math.min(batch.availableKg, Math.max(batch.minOrderKg, current + amount));
      return { ...prev, [batch.id]: next };
    });
    setCartOpen(true);
  }

  function updateQty(batch: ProcessedBatch, qty: number) {
    if (qty <= 0) {
      setCart((prev) => {
        const copy = { ...prev };
        delete copy[batch.id];
        return copy;
      });
      setSampleKeys((prev) => {
        const copy = { ...prev };
        delete copy[batch.id];
        return copy;
      });
      return;
    }
    const isSample = Boolean(sampleKeys[batch.id]);
    setCart((prev) => ({
      ...prev,
      [batch.id]: isSample
        ? Math.min(5, Math.max(1, qty))
        : Math.min(batch.availableKg, Math.max(batch.minOrderKg, qty)),
    }));
  }

  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Load global countries list when cart drawer opens
  useEffect(() => {
    if (!cartOpen) return;
    fetch('/api/locations?type=countries')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.items) && d.items.length > 5) setCountries(d.items);
      })
      .catch(() => {});
  }, [cartOpen]);

  // Load real states/provinces whenever country changes
  useEffect(() => {
    let cancelled = false;
    if (!cartOpen || !destination.trim()) {
      queueMicrotask(() => {
        if (!cancelled) setStates([]);
      });
      return () => {
        cancelled = true;
      };
    }
    fetch(`/api/locations?type=states&country=${encodeURIComponent(destination)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && Array.isArray(d.items)) setStates(d.items);
      })
      .catch(() => {
        if (!cancelled) setStates([]);
      });
    return () => {
      cancelled = true;
    };
  }, [cartOpen, destination]);

  // Load real cities/regencies whenever province/state changes
  useEffect(() => {
    let cancelled = false;
    if (!cartOpen || !destination.trim() || (!address.province && !address.provinceId)) {
      queueMicrotask(() => {
        if (!cancelled) setCities([]);
      });
      return () => {
        cancelled = true;
      };
    }
    const qs = new URLSearchParams({
      type: 'cities',
      country: destination,
      state: address.province,
      stateId: address.provinceId,
    });
    fetch(`/api/locations?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && Array.isArray(d.items)) setCities(d.items);
      })
      .catch(() => {
        if (!cancelled) setCities([]);
      });
    return () => {
      cancelled = true;
    };
  }, [cartOpen, destination, address.province, address.provinceId]);

  // Load real districts/kecamatan whenever city changes
  useEffect(() => {
    let cancelled = false;
    if (!cartOpen || !destination.trim() || (!address.city && !address.cityId)) {
      queueMicrotask(() => {
        if (!cancelled) setDistricts([]);
      });
      return () => {
        cancelled = true;
      };
    }
    const qs = new URLSearchParams({
      type: 'districts',
      country: destination,
      state: address.province,
      city: address.city,
      cityId: address.cityId,
    });
    fetch(`/api/locations?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && Array.isArray(d.items)) setDistricts(d.items);
      })
      .catch(() => {
        if (!cancelled) setDistricts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [cartOpen, destination, address.province, address.city, address.cityId]);

  // Load real villages (kelurahan/desa) whenever Indonesian district changes
  useEffect(() => {
    let cancelled = false;
    if (!cartOpen || destination.toLowerCase() !== 'indonesia' || !address.districtId) {
      queueMicrotask(() => {
        if (!cancelled) setVillages([]);
      });
      return () => {
        cancelled = true;
      };
    }
    fetch(`/api/locations?type=villages&country=Indonesia&districtId=${encodeURIComponent(address.districtId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && Array.isArray(d.items)) setVillages(d.items);
      })
      .catch(() => {
        if (!cancelled) setVillages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [cartOpen, destination, address.districtId]);

  // Derive quote freshness from input fingerprint so buyer always approves fresh rate first
  const quoteInputKey = useMemo(
    () =>
      JSON.stringify([
        cartItems.length,
        totals.totalKg,
        destination,
        incoterms,
        priority,
        address.province,
        address.city,
        address.district,
        address.postalCode,
        address.streetAddress,
      ]),
    [
      cartItems.length,
      totals.totalKg,
      destination,
      incoterms,
      priority,
      address.province,
      address.city,
      address.district,
      address.postalCode,
      address.streetAddress,
    ]
  );
  const quoteStale = !quote || quotedKey !== quoteInputKey;

  const requestLiveQuoteFor = useCallback(async (
    destCountry: string,
    addrObj: { streetAddress: string; district?: string; city: string; province?: string; postalCode: string },
    overridePortId?: string
  ) => {
    if (cartItems.length === 0) {
      setQuote(null);
      return;
    }
    if (!destCountry.trim() || !addrObj.city.trim()) {
      setQuoteError('Pilih negara dan kota tujuan terlebih dahulu untuk menghitung ongkir nyata.');
      return;
    }
    setQuoteLoading(true);
    setQuoteError(null);
    try {
      const res = await fetch('/api/marketplace/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cartItems.map((i): CartItemInput => ({
            batchId: i.batch.id,
            qtyKg: i.qtyKg,
            orderType: i.orderType,
          })),
          destinationCountry: destCountry,
          incoterms,
          priority,
          selectedPortId: overridePortId ?? selectedPortId ?? undefined,
          shippingAddress: {
            streetAddress: addrObj.streetAddress,
            district: addrObj.district,
            city: addrObj.city,
            province: addrObj.province,
            postalCode: addrObj.postalCode,
            country: destCountry,
          },
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal menghitung ongkir');
      if (d.quote) {
        const q = d.quote as LogisticsQuote;
        setQuote(q);
        setSelectedPortId(q.selectedPortId || q.portOptions?.[0]?.id || null);
        setQuotedKey(
          JSON.stringify([
            cartItems.length,
            totals.totalKg,
            destCountry,
            incoterms,
            priority,
            addrObj.province,
            addrObj.city,
            addrObj.district,
            addrObj.postalCode,
            addrObj.streetAddress,
          ])
        );
      }
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'Gagal menghitung ongkir');
      setQuotedKey(null);
    } finally {
      setQuoteLoading(false);
    }
  }, [cartItems, totals.totalKg, incoterms, priority, selectedPortId]);

  const requestLiveQuote = useCallback(async (overridePortId?: string) => {
    await requestLiveQuoteFor(destination, address, overridePortId);
  }, [requestLiveQuoteFor, destination, address]);

  async function handleSelectSavedAddress(saved: SavedAddress) {
    setSelectedAddrId(saved.id);
    setShowNewAddrForm(false);
    setDestination(saved.country);
    setAddress({
      recipientName: saved.recipientName,
      phone: saved.phone,
      streetAddress: saved.streetAddress,
      province: saved.province || '',
      provinceId: '',
      city: saved.city,
      cityId: '',
      district: saved.district || '',
      districtId: '',
      village: saved.village || '',
      postalCode: saved.postalCode,
    });
    await requestLiveQuoteFor(saved.country, saved);
  }

  async function handleSaveNewAddress() {
    if (!state?.currentUser) return;
    setSavingAddr(true);
    setQuoteError(null);
    try {
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: addrLabel || 'Alamat Utama',
          recipientName: address.recipientName,
          phone: address.phone,
          country: destination,
          province: address.province,
          city: address.city,
          district: address.district,
          village: address.village,
          postalCode: address.postalCode,
          streetAddress: address.streetAddress,
          isDefault: savedAddresses.length === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan alamat');
      setSavedAddresses(data.addresses || []);
      setSelectedAddrId(data.address.id);
      setShowNewAddrForm(false);
      await requestLiveQuoteFor(destination, data.address);
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'Gagal menyimpan alamat');
    } finally {
      setSavingAddr(false);
    }
  }

  async function handleDeleteSavedAddress(id: string) {
    const res = await fetch(`/api/addresses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
      const list = (data.addresses || []) as SavedAddress[];
      setSavedAddresses(list);
      if (selectedAddrId === id) {
        setSelectedAddrId(list[0]?.id || null);
        if (list.length === 0) setShowNewAddrForm(true);
      }
    }
  }

  function handleSelectPort(opt: PortRouteOption) {
    setSelectedPortId(opt.id);
    setQuote((prev) => {
      if (!prev) return prev;
      const totalPayableIdr = Math.round(opt.totalPayableUsd * prev.fxRateIdr);
      return {
        ...prev,
        selectedPortId: opt.id,
        destinationPort: opt.portName,
        shippingMode: opt.shippingMode,
        carrierLabel: opt.carrierLabel,
        distanceKm: opt.distanceKm ?? prev.distanceKm,
        etaDays: opt.etaDays,
        freightUsd: opt.freightUsd,
        lastMileUsd: opt.lastMileUsd,
        exportHandlingUsd: opt.exportHandlingUsd,
        insuranceUsd: opt.insuranceUsd,
        totalPayableUsd: opt.totalPayableUsd,
        totalPayableIdr,
        estimatedLandedUsd: opt.estimatedLandedUsd,
      };
    });
  }

  const autoQuotedRef = useRef(false);

  // Auto-select saved default address & trigger quote once when Cart Drawer opens
  useEffect(() => {
    if (!cartOpen) {
      autoQuotedRef.current = false;
      return;
    }
    if (
      autoQuotedRef.current ||
      cartItems.length === 0 ||
      quote ||
      quoteLoading ||
      !state?.currentUser ||
      savedAddresses.length === 0
    ) {
      return;
    }
    const chosen = savedAddresses.find((a) => a.id === selectedAddrId) || savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
    if (!chosen) return;
    autoQuotedRef.current = true;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setSelectedAddrId(chosen.id);
      setShowNewAddrForm(false);
      setDestination(chosen.country);
      setAddress({
        recipientName: chosen.recipientName,
        phone: chosen.phone,
        streetAddress: chosen.streetAddress,
        province: chosen.province || '',
        provinceId: '',
        city: chosen.city,
        cityId: '',
        district: chosen.district || '',
        districtId: '',
        village: chosen.village || '',
        postalCode: chosen.postalCode,
      });
      void requestLiveQuoteFor(chosen.country, chosen);
    });
    return () => {
      cancelled = true;
    };
  }, [cartOpen, cartItems.length, quote, quoteLoading, state?.currentUser, savedAddresses, selectedAddrId, requestLiveQuoteFor]);

  // Clear stale quote when cart empties
  useEffect(() => {
    if (cartItems.length !== 0) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setQuote(null);
    });
    return () => {
      cancelled = true;
    };
  }, [cartItems.length]);

  async function handlePrimaryDrawerAction() {
    if (!quote || quoteStale) {
      await requestLiveQuote();
      return;
    }
    await handleCheckout();
  }

  async function handleCheckout() {
    if (!state?.currentUser) {
      router.push('/login');
      return;
    }
    if (
      address.recipientName.trim().length < 2 ||
      address.phone.trim().length < 7 ||
      address.streetAddress.trim().length < 6 ||
      address.city.trim().length < 2 ||
      address.postalCode.trim().length < 3
    ) {
      setNotice({
        type: 'err',
        text: 'Mohon lengkapi nama penerima, telepon, alamat lengkap, kota, dan kode pos sebelum checkout.',
      });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/marketplace/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cartItems.map((i): CartItemInput => ({
            batchId: i.batch.id,
            qtyKg: i.qtyKg,
            orderType: i.orderType,
          })),
          destinationCountry: destination,
          incoterms,
          priority,
          selectedPortId: selectedPortId || undefined,
          voucherCode: voucherInfo?.code || (voucherCode.trim() ? voucherCode.trim().toUpperCase() : undefined),
          shippingAddress: { ...address, country: destination },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout gagal');
      setCart({});
      setSampleKeys({});
      setVoucherCode('');
      setVoucherInfo(null);
      setCartOpen(false);
      setNotice({
        type: 'ok',
        text: `Pesanan ${data.stagedOrder.poNumber} dibuat & agen selesai. Pantau konfirmasi Seller di Dashboard Anda.`,
      });
      await loadState();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Checkout gagal' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas text-ink">
      <ScrollProgressBar />
      {/* Deep Roast Marketplace Header */}
      <header className="sticky top-0 z-30 border-b border-[#1c1009] bg-roast/95 text-[#ffffff] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2">
              <CoffeeBeanLogo className="h-8 w-8 shrink-0" />
              <span className="font-display text-sm uppercase tracking-tight text-[#fffdf8] sm:text-base">NusaExport</span>
            </Link>
            <span className="hidden text-xs text-crema md:inline">
              {t('Global Coffee Marketplace · Eceran & Borongan Ekspor', 'Global Coffee Marketplace · Retail & Wholesale Export')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <LanguageToggle compact />
            {state && (
              <span className="hidden rounded-lg border border-[#d99a4e]/40 bg-[#3a2214] px-2.5 py-1.5 font-mono text-xs text-crema tabular-nums lg:inline">
                USD/IDR {state.fx.rate.toLocaleString('id-ID')}
              </span>
            )}

            {state?.currentUser && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative inline-flex items-center gap-1.5 rounded-lg border border-[#d99a4e]/50 bg-[#3a2214] px-2.5 py-1.5 text-xs font-medium text-[#fffdf8] hover:border-caramel sm:gap-2 sm:px-3.5 sm:py-2"
              >
                <ShoppingCart className="h-4 w-4 text-caramel" />
                <span className="hidden sm:inline">{t('Keranjang', 'Cart')}</span>
                {cartItems.length > 0 && (
                  <span className="rounded bg-caramel px-1.5 py-0.5 font-mono text-[10px] font-semibold text-roast tabular-nums">
                    {cartItems.length}
                  </span>
                )}
              </button>
            )}

            {state?.currentUser ? (
              <Link
                href="/dashboard"
                className="rounded-lg bg-caramel px-2.5 py-1.5 text-[11px] font-semibold text-roast hover:bg-crema sm:px-3.5 sm:py-2 sm:text-xs"
              >
                Dashboard ({state.currentUser.name.split(' ')[0]})
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-lg bg-caramel px-2.5 py-1.5 text-[11px] font-semibold text-roast hover:bg-crema sm:px-3.5 sm:py-2 sm:text-xs"
              >
                {t('Masuk / Daftar', 'Sign In')}
              </Link>
            )}
          </div>
        </div>
      </header>
      <div className="batik-band" aria-hidden="true" />

      <main className="motif-batik-kawung mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8">
        {notice && (
          <div
            className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              notice.type === 'ok'
                ? 'border-accent/25 bg-accent-soft text-accent'
                : 'border-[#e7cbc6] bg-[#f7ebe9] text-[#8a2f22]'
            }`}
          >
            <span>{notice.text}</span>
            <div className="flex items-center gap-3">
              {notice.type === 'ok' && (
                <Link href="/dashboard" className="text-xs font-semibold underline">
                  Buka Dashboard →
                </Link>
              )}
              <button type="button" onClick={() => setNotice(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Simple 3-step guide for first-time buyers */}
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
          <span className="font-bold text-ink">{t('Cara pesan:', 'How to order:')}</span>
          <span className="rounded-full border border-border bg-surface px-3 py-1">
            <b className="text-accent">1.</b> {t('Pilih kopi', 'Pick coffee')}
          </span>
          <span aria-hidden="true" className="text-ink-muted">→</span>
          <span className="rounded-full border border-border bg-surface px-3 py-1">
            <b className="text-accent">2.</b> {t('Isi alamat', 'Add address')}
          </span>
          <span aria-hidden="true" className="text-ink-muted">→</span>
          <span className="rounded-full border border-border bg-surface px-3 py-1">
            <b className="text-accent">3.</b> {t('Cek ongkir & bayar', 'Check shipping & pay')}
          </span>
        </div>

        {/* Clean 2-row Search & Filter Bar */}
        <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    if (aiSearchResult && !e.target.value.trim()) setAiSearchResult(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAiSearch();
                  }}
                  placeholder={t('Cari kopi: misal "kopi termurah di sumatera utara" atau nama daerah...', 'Search coffee: e.g. "cheapest coffee in north sumatra" or region...')}
                  className="w-full rounded-xl border border-border bg-canvas py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={aiSearchLoading}
                  onClick={handleAiSearch}
                  className="flex-1 shrink-0 rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-[#fffdf8] transition-colors hover:bg-accent-hover disabled:opacity-50 sm:flex-none"
                >
                  {aiSearchLoading ? t('Mencari...', 'Searching...') : t('Cari Kopi', 'Find Coffee')}
                </button>
                {aiSearchResult && (
                  <button
                    type="button"
                    onClick={() => {
                      setAiSearchResult(null);
                      setAiSearchError(null);
                      setSearch('');
                    }}
                    className="rounded-xl border border-border bg-canvas px-3 py-2.5 text-xs font-medium text-ink-secondary hover:text-ink"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'Arabika', 'Robusta', 'Liberika'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVariety(v)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      variety === v
                        ? 'border-accent bg-accent text-white'
                        : 'border-border bg-canvas text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {v === 'ALL' ? t('Semua', 'All') : v}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                    className="accent-accent"
                  />
                  <span>{t('Terverifikasi', 'Verified')}</span>
                </label>

                <select
                  aria-label={t('Filter provinsi', 'Filter province')}
                  value={provinceFilter}
                  onChange={(e) => setProvinceFilter(e.target.value)}
                  className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="ALL">{t(`Semua provinsi (${provinceOptions.length})`, `All provinces (${provinceOptions.length})`)}</option>
                  {provinceOptions.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={t('Urutkan katalog', 'Sort catalog')}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'cupping' | 'price' | 'stock')}
                  className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="cupping">{t('Urutkan: Rekomendasi terbaik', 'Sort: Top recommended')}</option>
                  <option value="price">{t('Urutkan: Harga termurah', 'Sort: Lowest price')}</option>
                  <option value="stock">{t('Urutkan: Stok terbanyak', 'Sort: Most in stock')}</option>
                </select>
              </div>
            </div>
          </div>
          {aiSearchError && (
            <div className="mt-3 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3.5 py-2 text-xs text-[#8a2f22]">
              {aiSearchError}
            </div>
          )}
          {aiSearchResult && (
            <div className="mt-3 rounded-xl border border-caramel/50 bg-[#f2e4d0] p-3.5 text-xs text-[#1c1009]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold">{aiSearchResult.message}</p>
                <span className="rounded bg-[#23140c] px-2 py-0.5 font-mono text-[10px] text-[#f0c674]">
                  {aiSearchResult.engine}
                </span>
              </div>
              {aiSearchResult.exactMatchIds.length === 0 && aiSearchResult.alternatives.length > 0 && (
                <div className="mt-2.5 space-y-1.5 border-t border-border pt-2">
                  <p className="font-semibold text-[#5c3318]">
                    Alternatif terdekat (tidak memenuhi semua syarat):
                  </p>
                  {aiSearchResult.alternatives.map((alt) => (
                    <div key={alt.batchId} className="rounded-lg bg-surface px-3 py-2 text-[11px]">
                      <span className="font-bold text-ink">{alt.title}</span> — {alt.processorName}
                      <p className="text-[#9b2c20]">Beda di: {alt.mismatches.join(' · ')}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        <p className="mt-3 text-[11px] text-ink-muted">
          {t(
            'Catatan: 50 katalog dari 38 provinsi adalah data contoh (demo evaluasi Tech League 2026).',
            'Note: 50 listings across 38 provinces are demo catalog data for Tech League 2026 evaluation.'
          )}
        </p>
        {/* Product Grid */}
        {loading ? (
          <div className="mt-8 rounded-2xl border border-border bg-surface p-12 text-center text-sm text-ink-secondary">
            {t('Memuat katalog kopi Nusantara...', 'Loading Indonesian coffee catalog...')}
          </div>
        ) : readyBatches.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm text-ink-secondary">
            {t('Tidak ada produk kopi yang sesuai filter pencarian Anda.', 'No coffee listings match your current filters.')}
          </div>
        ) : (
          <section className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {readyBatches.map((batch, idx) => {
              const inCartQty = cart[batch.id] || 0;
              const fxRate = state?.fx.rate || 16250;
              return (
                <ScrollReveal key={batch.id} delayMs={Math.min(idx % 3, 2) * 70}>
                <article
                  className="group h-full"
                >
                  <SpotlightTiltCard tilt={true} className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-caramel hover:shadow-lg">
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#2e1a10]">
                    <img
                      src={batch.imageUrl || '/images/slide-mill.jpg'}
                      alt={`${batch.variety} ${batch.region}`}
                      width={960}
                      height={540}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const el = e.currentTarget;
                        if (!el.src.endsWith('/images/slide-mill.jpg')) {
                          el.src = '/images/slide-mill.jpg';
                        }
                      }}
                      className="block h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      {batch.verifiedListing && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-accent px-2 py-0.5 text-[11px] font-medium text-white">
                          <ShieldCheck className="h-3 w-3" /> {t('Terverifikasi', 'Verified')}
                        </span>
                      )}
                      {batch.featured && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-caramel px-2 py-0.5 text-[11px] font-semibold text-roast">
                          <Star className="h-3 w-3" /> {t('Unggulan', 'Featured')}
                        </span>
                      )}
                    </div>
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-md bg-roast/85 px-2 py-0.5 font-mono text-[11px] text-crema">
                      <Star className="h-3 w-3 fill-crema text-crema" />
                      {batch.cuppingScore}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h2 className="text-base font-semibold leading-snug text-ink">
                        {batch.variety} {batch.region}
                      </h2>
                      <Link
                        href={`/seller/${batch.supplierId}`}
                        className="mt-1 flex items-center gap-1 text-xs text-ink-secondary hover:text-accent hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-caramel" />
                        <span className="truncate">{batch.processorName}</span>
                      </Link>

                      {/* Price */}
                      <div className="mt-3 flex items-baseline justify-between gap-2">
                        <div>
                          <p className="font-mono text-xl font-semibold text-ink tabular-nums">
                            {formatUsd(batch.unitPriceUsd)}
                            <span className="text-xs font-normal text-ink-muted"> /kg</span>
                          </p>
                          <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                            ≈ {formatIdr(batch.unitPriceUsd * fxRate)}/kg
                          </p>
                        </div>
                        <div className="text-right text-xs text-ink-secondary tabular-nums">
                          <p>{t('Stok', 'Stock')} {formatKg(batch.availableKg)}</p>
                          <p className="text-[11px] text-ink-muted">Min. {batch.minOrderKg} kg</p>
                        </div>
                      </div>

                      {/* Quiet single-line wholesale discount hint */}
                      {batch.wholesaleTiers.length > 0 && (
                        <p className="mt-2.5 text-[11px] text-[#5c3318]">
                          {t('Grosir:', 'Bulk discount:')}{' '}
                          {batch.wholesaleTiers.map((tier) => `≥${tier.minKg} kg (-${tier.discountPct}%)`).join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 space-y-2 pt-2">
                      <button
                        type="button"
                        onClick={() => addToCart(batch, batch.minOrderKg)}
                        className="w-full rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
                      >
                        {inCartQty > 0
                          ? `+ ${t('Tambah ke Keranjang', 'Add to Cart')} (${inCartQty} kg)`
                          : `+ ${t('Beli', 'Buy')} (${batch.minOrderKg} kg)`}
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => addToCart(batch, 1, true)}
                          className="rounded-lg border border-caramel/50 bg-surface py-1.5 text-xs font-medium text-[#5c3318] transition-colors hover:bg-[#f2e4d0]"
                        >
                          {t('Coba 1 kg', 'Sample 1 kg')} (${batch.samplePriceUsd ?? Math.max(12, Math.round(batch.unitPriceUsd * 2.2))})
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailBatch(batch)}
                          className="rounded-lg border border-border bg-canvas py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-caramel hover:text-ink"
                        >
                          {t('Detail & Asal', 'Details & Origin')}
                        </button>
                      </div>
                    </div>
                  </div>
                  </SpotlightTiltCard>
                </article>
                </ScrollReveal>
              );
            })}
          </section>
        )}
      </main>

      {/* Product Detail & Farmer Traceability Modal */}
      {detailBatch && state && (
        <div className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="animate-pop-in max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-2xl">
            <div className="relative aspect-[16/9] max-h-[280px] w-full overflow-hidden bg-[#2e1a10]">
              <img
                src={detailBatch.imageUrl || '/images/slide-mill.jpg'}
                alt={detailBatch.code}
                width={960}
                height={540}
                onError={(e) => {
                  const el = e.currentTarget;
                  if (!el.src.endsWith('/images/slide-mill.jpg')) {
                    el.src = '/images/slide-mill.jpg';
                  }
                }}
                className="block h-full w-full object-cover object-center"
              />
              <button
                type="button"
                onClick={() => setDetailBatch(null)}
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg bg-roast/80 text-white hover:bg-roast"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-caramel">{detailBatch.code}</span>
                <span className="font-mono text-xs text-accent">SCA {detailBatch.cuppingScore} · Kadar air {detailBatch.moisturePct}%</span>
              </div>
              <h2 className="mt-1 text-xl font-semibold text-ink">
                {detailBatch.variety} {detailBatch.region} ({detailBatch.processMethod})
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                Dikelola oleh{' '}
                <Link href={`/seller/${detailBatch.supplierId}`} className="font-semibold text-accent underline">
                  {detailBatch.processorName}
                </Link>{' '}
                · Stok siap {formatKg(detailBatch.availableKg)}
              </p>

              {(detailBatch.tastingNotes || detailBatch.screenSize || detailBatch.certificateName) && (
                <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-border bg-canvas p-3 text-xs sm:grid-cols-2">
                  {detailBatch.tastingNotes && (
                    <div className="sm:col-span-2">
                      <span className="text-ink-muted">Tasting Notes: </span>
                      <span className="font-medium text-ink">{detailBatch.tastingNotes}</span>
                    </div>
                  )}
                  {detailBatch.screenSize && (
                    <div>
                      <span className="text-ink-muted">Screen / Grade: </span>
                      <span className="font-mono text-ink">{detailBatch.screenSize}{detailBatch.defectGrade ? ` · ${detailBatch.defectGrade}` : ''}</span>
                    </div>
                  )}
                  {detailBatch.certificateName && (
                    <div>
                      <span className="text-ink-muted">Sertifikat Lab: </span>
                      <span className="font-mono text-accent">{detailBatch.certificateName}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4 rounded-xl border border-border bg-canvas p-4">
                <p className="text-xs font-semibold text-ink">
                  Ulasan &amp; Rating Pembeli ({(state.reviews || []).filter((r) => r.batchId === detailBatch.id).length})
                </p>
                {(state.reviews || []).filter((r) => r.batchId === detailBatch.id).length === 0 ? (
                  <p className="mt-2 text-[11px] text-ink-muted">Belum ada ulasan untuk produk ini.</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {(state.reviews || [])
                      .filter((r) => r.batchId === detailBatch.id)
                      .map((r) => (
                        <div key={r.id} className="rounded-lg border border-border bg-surface p-2.5 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-ink">{r.buyerName}</span>
                            <span className="font-mono text-[#9b2c20]">
                              {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-ink-secondary">{r.comment}</p>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-border bg-canvas p-4">
                <p className="text-xs font-semibold text-ink">Jejak Kebun Petani Asal (Traceability & EUDR)</p>
                <div className="mt-3 space-y-2 border-l-2 border-accent/40 pl-3.5">
                  {detailBatch.links.map((link) => {
                    const lot = state.harvestLots.find((h) => h.id === link.harvestLotId);
                    if (!lot) return null;
                    return (
                      <div key={lot.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-medium text-ink">
                            <span className="font-mono">{lot.code}</span> · {lot.farmerName}
                          </p>
                          <p className="text-[11px] text-ink-secondary">{lot.cooperative} · {lot.region}</p>
                        </div>
                        <div className="text-right font-mono text-[11px]">
                          <p className="text-ink-muted">{lot.latitude.toFixed(4)}, {lot.longitude.toFixed(4)}</p>
                          <p className={lot.eudrVerified ? 'text-accent' : 'text-caramel'}>
                            {lot.eudrVerified ? 'EUDR Verified' : 'EUDR Pending'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={
                    state.currentUser
                      ? `/dashboard?tab=chat&partnerId=${encodeURIComponent(detailBatch.supplierId)}&batchId=${encodeURIComponent(detailBatch.id)}&draft=${encodeURIComponent(`Halo, apakah ${detailBatch.variety} ${detailBatch.region} masih tersedia?`)}`
                      : '/login'
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-caramel bg-[#fdf6e7] px-3.5 py-2 text-xs font-semibold text-[#5c3318] hover:bg-[#f2e4d0]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {t('Chat Penjual', 'Chat Seller')}
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailBatch(null)}
                    className="rounded-lg border border-border bg-canvas px-4 py-2 text-xs font-medium text-ink-secondary hover:text-ink"
                  >
                    {t('Tutup', 'Close')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(detailBatch, Math.min(detailBatch.availableKg, 500));
                      setDetailBatch(null);
                    }}
                    className="rounded-lg border border-caramel bg-[#f2e4d0] px-4 py-2 text-xs font-semibold text-[#5c3318] hover:bg-[#e5cfa9]"
                  >
                    {t('Borong 500 kg', 'Bulk 500 kg')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(detailBatch, detailBatch.minOrderKg);
                      setDetailBatch(null);
                    }}
                    className="rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover"
                  >
                    {t(`+ Beli (${detailBatch.minOrderKg} kg)`, `+ Buy (${detailBatch.minOrderKg} kg)`)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Multi-Seller Wholesale Cart Drawer */}
      {cartOpen && (
        <div className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="animate-slide-in-right flex h-full w-full max-w-md flex-col bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-ink">Keranjang Borongan Global</h2>
                <p className="text-xs text-ink-muted">Bisa gabung beberapa petani & koperasi dalam satu checkout</p>
              </div>
              <button type="button" onClick={() => setCartOpen(false)} className="text-ink-muted hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {cartItems.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border bg-canvas p-8 text-center text-xs text-ink-secondary">
                  Keranjang masih kosong. Tambahkan kopi dari katalog untuk mulai pembelian eceran atau borongan.
                </p>
              ) : (
                cartItems.map(({ batch, qtyKg, orderType, unitPriceUsd, discountPct }) => (
                  <div key={batch.id} className="rounded-xl border border-border bg-canvas p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                          <span>{batch.variety} {batch.region}</span>
                          {orderType === 'SAMPLE' && (
                            <span className="rounded border border-caramel/40 bg-[#f2e4d0] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5c3318]">
                              SAMPEL
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-ink-secondary">{batch.processorName} · {batch.code}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateQty(batch, 0)}
                        className="text-ink-muted hover:text-[#8a2f22]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQty(batch, qtyKg - 50)}
                          className="flex h-7 w-7 items-center justify-center rounded border border-border bg-surface text-ink"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          value={qtyKg}
                          onChange={(e) => updateQty(batch, Number(e.target.value))}
                          className="w-20 rounded border border-border bg-surface px-2 py-1 text-center font-mono text-xs tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => updateQty(batch, qtyKg + 50)}
                          className="flex h-7 w-7 items-center justify-center rounded border border-border bg-surface text-ink"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-xs text-ink-muted">kg</span>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-xs font-semibold text-ink tabular-nums">
                          {formatUsd(unitPriceUsd * qtyKg)}
                        </p>
                        <p className="font-mono text-[11px] text-accent">
                          {formatUsd(unitPriceUsd)}/kg {discountPct > 0 ? `(Hemat ${discountPct}%)` : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {cartItems.length > 0 && (
                <div className="space-y-3 rounded-xl border border-border bg-canvas p-4">
                  {/* Shopee/Tokopedia-style Saved Address Book */}
                  <div className="space-y-2 border-b border-border pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-ink">Alamat Tersimpan</p>
                      <button
                        type="button"
                        onClick={() => setShowNewAddrForm((v) => !v)}
                        className="text-[11px] font-semibold text-accent hover:underline"
                      >
                        {showNewAddrForm && savedAddresses.length > 0 ? 'Batal tambah' : '+ Tambah alamat'}
                      </button>
                    </div>
                    {savedAddresses.length > 0 && (
                      <div className="space-y-1.5">
                        {savedAddresses.map((sa) => {
                          const active = selectedAddrId === sa.id && !showNewAddrForm;
                          return (
                            <div
                              key={sa.id}
                              onClick={() => handleSelectSavedAddress(sa)}
                              className={`cursor-pointer rounded-lg border p-2.5 text-[11px] transition-all ${
                                active
                                  ? 'border-accent bg-accent-soft ring-1 ring-accent/30'
                                  : 'border-border bg-surface hover:border-caramel'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-ink">
                                  {sa.label} · {sa.recipientName}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteSavedAddress(sa.id);
                                  }}
                                  className="text-ink-muted hover:text-[#9b2c20]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <p className="mt-0.5 text-ink-secondary">
                                {sa.streetAddress}, {sa.district ? `${sa.district}, ` : ''}{sa.city}, {sa.province ? `${sa.province}, ` : ''}{sa.country} {sa.postalCode}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {quoteLoading && (
                      <div className="rounded-lg border border-caramel/50 bg-[#f2e4d0] px-3 py-2 text-[11px] font-medium text-[#3f210e]">
                        AI sedang menghitung jarak, rute pelabuhan/bandara &amp; harga final...
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink">
                    <span className="flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5 text-accent" />
                      Agen Pengatur Pengiriman &amp; Tarif
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] text-ink-secondary">Negara tujuan</label>
                      <select
                        value={destination}
                        onChange={(e) => {
                          setDestination(e.target.value);
                          setAddress((prev) => ({
                            ...prev,
                            province: '',
                            provinceId: '',
                            city: '',
                            cityId: '',
                            district: '',
                          }));
                          setQuote(null);
                          setQuoteError(null);
                        }}
                        className="w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-xs focus:border-accent focus:outline-none"
                      >
                        {countries.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-ink-secondary">Incoterms</label>
                      <select
                        value={incoterms}
                        onChange={(e) => setIncoterms(e.target.value as Incoterms)}
                        className="w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-xs focus:border-accent focus:outline-none"
                      >
                        <option value="CIF">CIF (Termasuk ongkir & asuransi)</option>
                        <option value="FOB">FOB (Pelabuhan Indonesia)</option>
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="mb-1 block text-[11px] text-ink-secondary">Prioritas rute agen</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {([
                          { id: 'BALANCED', label: 'Seimbang' },
                          { id: 'FASTEST', label: 'Tercepat (Air)' },
                          { id: 'CHEAPEST', label: 'Termurah (Laut)' },
                        ] as const).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPriority(opt.id)}
                            className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                              priority === opt.id
                                ? 'border-accent bg-accent-soft text-accent'
                                : 'border-border bg-surface text-ink-secondary'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Cascading Full Shipping Address Form (Country -> Province/State -> City -> District) */}
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-[11px] font-medium text-ink">Alamat Lengkap Pengiriman / Gudang Tujuan</p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder="Nama penerima"
                        value={address.recipientName}
                        onChange={(e) => setAddress({ ...address, recipientName: e.target.value })}
                        className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                      />
                      <input
                        placeholder="No. telepon / WA"
                        value={address.phone}
                        onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                        className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                      />

                      {states.length > 0 ? (
                        <select
                          aria-label="Provinsi atau Negara Bagian"
                          value={address.province}
                          onChange={(e) => {
                            const found = states.find((s) => s.name === e.target.value);
                            setAddress((prev) => ({
                              ...prev,
                              province: e.target.value,
                              provinceId: found?.id || '',
                              city: '',
                              cityId: '',
                              district: '',
                            }));
                          }}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        >
                          <option value="">Pilih Provinsi / State</option>
                          {states.map((s) => (
                            <option key={s.id} value={s.name}>{s.name}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          placeholder="Provinsi / Negara bagian"
                          value={address.province}
                          onChange={(e) => setAddress({ ...address, province: e.target.value, provinceId: '' })}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        />
                      )}

                      {cities.length > 0 ? (
                        <select
                          aria-label="Kota atau Kabupaten"
                          value={address.city}
                          onChange={(e) => {
                            const found = cities.find((c) => c.name === e.target.value);
                            setAddress((prev) => ({
                              ...prev,
                              city: e.target.value,
                              cityId: found?.id || '',
                              district: '',
                            }));
                          }}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        >
                          <option value="">Pilih Kota / Kabupaten</option>
                          {cities.map((c) => (
                            <option key={c.id} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          placeholder="Kota / Kabupaten"
                          value={address.city}
                          onChange={(e) => setAddress({ ...address, city: e.target.value, cityId: '' })}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        />
                      )}

                      {districts.length > 0 && destination.toLowerCase() === 'indonesia' ? (
                        <select
                          aria-label="Kecamatan"
                          value={address.district}
                          onChange={(e) => {
                            const found = districts.find((d) => d.name === e.target.value);
                            setAddress({ ...address, district: e.target.value, districtId: found?.id || '', village: '' });
                          }}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        >
                          <option value="">Pilih Kecamatan</option>
                          {districts.map((d) => (
                            <option key={d.id} value={d.name}>{d.name}</option>
                          ))}
                        </select>
                      ) : (
                        <>
                          <input
                            list="nusa-districts"
                            placeholder="Kecamatan / Distrik (opsional)"
                            value={address.district}
                            onChange={(e) => setAddress({ ...address, district: e.target.value, districtId: '' })}
                            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                          />
                          <datalist id="nusa-districts">
                            {districts.map((d) => (
                              <option key={d.id} value={d.name} />
                            ))}
                          </datalist>
                        </>
                      )}

                      {villages.length > 0 && destination.toLowerCase() === 'indonesia' && (
                        <select
                          aria-label="Kelurahan atau Desa"
                          value={address.village}
                          onChange={(e) => setAddress({ ...address, village: e.target.value })}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        >
                          <option value="">Pilih Kelurahan / Desa</option>
                          {villages.map((v) => (
                            <option key={v.id} value={v.name}>{v.name}</option>
                          ))}
                        </select>
                      )}

                      <input
                        placeholder="Kode pos"
                        value={address.postalCode}
                        onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                        className="rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs focus:border-caramel focus:outline-none"
                      />

                      <input
                        placeholder="Label alamat (cth: Rumah / Gudang)"
                        value={addrLabel}
                        onChange={(e) => setAddrLabel(e.target.value)}
                        className="col-span-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                      />
                      <input
                        placeholder="Alamat jalan, gedung, atau gudang"
                        value={address.streetAddress}
                        onChange={(e) => setAddress({ ...address, streetAddress: e.target.value })}
                        className="col-span-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                      />
                      {showNewAddrForm && (
                        <button
                          type="button"
                          disabled={savingAddr || quoteLoading}
                          onClick={handleSaveNewAddress}
                          className="col-span-2 rounded-lg border border-accent bg-accent-soft py-1.5 text-xs font-semibold text-accent hover:bg-[#e4d0b2] disabled:opacity-50"
                        >
                          {savingAddr ? 'Menyimpan & menghitung...' : 'Simpan Alamat & Hitung Rute AI'}
                        </button>
                      )}
                    </div>
                    {quoteError && (
                      <p className="rounded-md border border-[#e7cbc6] bg-[#f7ebe9] px-2.5 py-1.5 text-[11px] text-[#8a2f22]">
                        {quoteError}
                      </p>
                    )}
                  </div>

                  {quote && (
                    <div className="space-y-2 border-t border-border pt-3 text-xs">
                      {quote.portOptions && quote.portOptions.length > 1 && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold text-ink">
                            {destination.trim().toLowerCase() === 'indonesia'
                              ? `Pilih Kurir Darat Domestik (${quote.portOptions.length} opsi):`
                              : `Pilih Pelabuhan / Bandara Tujuan (${quote.portOptions.length} opsi):`}
                          </p>
                          <div className="space-y-1.5">
                            {quote.portOptions.map((opt) => {
                              const active = (selectedPortId || quote.selectedPortId) === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => handleSelectPort(opt)}
                                  className={`block w-full rounded-lg border p-2.5 text-left transition-all ${
                                    active
                                      ? 'border-accent bg-accent-soft/70 ring-1 ring-accent/30'
                                      : 'border-border bg-surface hover:border-caramel'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-ink">
                                        <span>{opt.portName}</span>
                                        <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[9px] text-ink-secondary">
                                          {opt.portType === 'AIRPORT' ? 'Udara' : opt.portType === 'LAND_HUB' ? 'Darat' : 'Laut'}
                                        </span>
                                        {opt.recommended && (
                                          <span className="rounded bg-caramel px-1.5 py-0.5 text-[9px] font-semibold text-roast">
                                            Saran AI
                                          </span>
                                        )}
                                      </p>
                                      <p className="mt-0.5 text-[10px] text-ink-secondary">
                                        {opt.carrierLabel} · ETA {opt.etaDays} hari
                                        {opt.distanceKm ? ` · ${opt.distanceKm.toLocaleString('id-ID')} km` : ''}
                                      </p>
                                    </div>
                                    <div className="shrink-0 text-right font-mono tabular-nums">
                                      {destination.trim().toLowerCase() === 'indonesia' ? (
                                        <>
                                          <p className="text-[11px] font-semibold text-ink">
                                            {formatIdr(opt.totalPayableUsd * (quote.fxRateIdr || state?.fx.rate || 16250))}
                                          </p>
                                          <p className="text-[9px] text-ink-muted">
                                            Ongkir {formatIdr((opt.freightUsd + opt.lastMileUsd) * (quote.fxRateIdr || state?.fx.rate || 16250))} · {formatUsd(opt.totalPayableUsd)}
                                          </p>
                                        </>
                                      ) : (
                                        <>
                                          <p className="text-[11px] font-semibold text-ink">{formatUsd(opt.totalPayableUsd)}</p>
                                          <p className="text-[9px] text-ink-muted">Ongkir {formatUsd(opt.freightUsd + opt.lastMileUsd)}</p>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                  <p className="mt-1 text-[10px] text-ink-muted">{opt.reason}</p>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="rounded-lg bg-surface p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <p className="font-mono text-[11px] font-medium text-accent">
                            {quote.shippingMode} · ETA {quote.etaDays} hari · {quote.bagCount} karung
                          </p>
                          <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                            {quote.estimationSource === 'gemini-3.5-flash-lite-live-search'
                              ? 'Gemini 3.5 + Live Search'
                              : quote.estimationSource === 'gemini-3.5-flash-lite'
                              ? 'Gemini 3.5 Flash Lite'
                              : 'Jarak Koordinat'}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-ink-secondary">
                          {quote.originPort} → {quote.destinationPort}
                          {quote.distanceKm ? ` (${quote.distanceKm.toLocaleString('id-ID')} km)` : ''}
                        </p>
                        {quote.destinationCoords && (
                          <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                            Titik tujuan: {quote.destinationCoords.lat.toFixed(4)}, {quote.destinationCoords.lng.toFixed(4)}
                          </p>
                        )}
                        <p className="mt-0.5 text-[11px] text-ink-muted">{quote.carrierLabel}</p>
                        {quote.rationale && (
                          <p className="mt-1.5 border-t border-border pt-1.5 text-[11px] leading-relaxed text-ink-secondary">
                            {quote.rationale}
                          </p>
                        )}
                      </div>

                      <div className="rounded-lg bg-surface p-2.5 text-[11px]">
                        <p className="font-medium text-ink">Skema Tarif & Bea ({quote.hsCode}):</p>
                        <p className="mt-0.5 text-ink-secondary">{quote.tariffScheme}</p>
                        <p className="mt-1 font-mono text-ink-muted">
                          Est. Bea Masuk: {formatUsd(quote.importDutyUsd)} ({quote.importDutyPct}%) · Pajak: {formatUsd(quote.vatUsd)} ({quote.vatPct}%)
                        </p>
                        {quote.sources && quote.sources.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 border-t border-border pt-1.5">
                            <span className="text-ink-muted">Sumber:</span>
                            {quote.sources.slice(0, 3).map((src) => (
                              <a
                                key={src.url}
                                href={src.url}
                                target="_blank"
                                rel="noreferrer"
                                className="max-w-[140px] truncate text-accent underline"
                              >
                                {src.title}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>

                      <p className="text-[10px] leading-relaxed text-ink-muted">
                        {t(
                          'Catatan: Ongkir & tarif adalah estimasi berbasis jarak koordinat nyata, kurs USD/IDR live, dan aturan tarif resmi — nilai tagihan akhir dikonfirmasi bersama kurir/ekspedisi saat pemrosesan pesanan.',
                          'Note: Shipping & duties are estimates grounded in real coordinates, live USD/IDR FX, and verified tariff rules — final binding freight is confirmed with the carrier at dispatch.'
                        )}
                      </p>

                      <details className="rounded-lg border border-border bg-surface px-2.5 py-2 text-[11px]">
                        <summary className="cursor-pointer font-medium text-ink">
                          Lihat {quote.steps.length} langkah tool-call agen logistik
                        </summary>
                        <ol className="mt-2 space-y-1.5 border-l border-border pl-2.5">
                          {quote.steps.map((s) => (
                            <li key={s.step}>
                              <span className="font-mono text-ink">{s.tool}</span>
                              <p className="text-ink-secondary">{s.summary}</p>
                            </li>
                          ))}
                        </ol>
                      </details>
                    </div>
                  )}
                </div>
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="border-t border-border bg-surface p-5">
                <div className="mb-3 space-y-1.5 rounded-lg border border-border bg-canvas p-2.5">
                  <div className="flex gap-1.5">
                    <input
                      value={voucherCode}
                      onChange={(e) => {
                        setVoucherCode(e.target.value.toUpperCase());
                        setVoucherInfo(null);
                        setVoucherError(null);
                      }}
                      placeholder="Kode voucher nego (opsional)"
                      className="flex-1 rounded border border-border bg-surface px-2.5 py-1.5 font-mono text-[11px] uppercase"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        setVoucherError(null);
                        try {
                          const res = await fetch('/api/vouchers', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'validate',
                              code: voucherCode,
                              subtotalUsd: quote?.subtotalCoffeeUsd ?? totals.subtotalUsd,
                              totalQtyKg: totals.totalKg,
                              sellerIds: cartItems.map((i) => i.batch.supplierId),
                              lines: cartItems.map((i) => ({
                                sellerId: i.batch.supplierId,
                                subtotalUsd: Number((i.unitPriceUsd * i.qtyKg).toFixed(2)),
                                qtyKg: i.qtyKg,
                              })),
                            }),
                          });
                          const d = await res.json();
                          if (!res.ok) throw new Error(d.error || 'Voucher tidak valid');
                          setVoucherInfo(d);
                        } catch (err) {
                          setVoucherInfo(null);
                          setVoucherError(err instanceof Error ? err.message : 'Voucher tidak valid');
                        }
                      }}
                      className="rounded border border-accent bg-accent-soft px-3 py-1.5 text-[11px] font-bold text-accent"
                    >
                      Pakai
                    </button>
                  </div>
                  {voucherError && <p className="text-[10px] text-[#9b2c20]">{voucherError}</p>}
                  {voucherInfo && (
                    <p className="text-[10px] font-semibold text-accent">
                      Voucher {voucherInfo.code} aktif! Hemat {formatUsd(voucherInfo.discountUsd)}
                    </p>
                  )}
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-ink-secondary">
                    <span>Subtotal kopi ({formatKg(totals.totalKg)})</span>
                    <span className="font-mono tabular-nums">{formatUsd(quote?.subtotalCoffeeUsd ?? totals.subtotalUsd)}</span>
                  </div>
                  <div className="flex justify-between text-ink-secondary">
                    <span>Ongkir utama ({quote?.shippingMode || incoterms})</span>
                    <span className="font-mono tabular-nums">{formatUsd(quote?.freightUsd ?? totals.freightUsd)}</span>
                  </div>
                  {quote && (
                    <>
                      <div className="flex justify-between text-ink-secondary">
                        <span>Antar ke alamat akhir (Last-Mile)</span>
                        <span className="font-mono tabular-nums">{formatUsd(quote.lastMileUsd ?? 0)}</span>
                      </div>
                      <div className="flex justify-between text-ink-secondary">
                        <span>Dokumen, Karantina & Handling</span>
                        <span className="font-mono tabular-nums">{formatUsd(quote.exportHandlingUsd)}</span>
                      </div>
                      <div className="flex justify-between text-ink-secondary">
                        <span>Asuransi pengiriman (0.65%)</span>
                        <span className="font-mono tabular-nums">{formatUsd(quote.insuranceUsd)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between pt-2 text-sm font-semibold text-ink">
                    <span>Total Tagihan ({incoterms})</span>
                    <span className="font-mono tabular-nums">{formatUsd(quote?.totalPayableUsd ?? totals.grandTotalUsd)}</span>
                  </div>
                  <p className="text-right font-mono text-[11px] text-ink-muted tabular-nums">
                    ≈ {formatIdr(quote?.totalPayableIdr ?? totals.grandTotalIdr)}
                    {quote ? ` · Est. Landed: ${formatUsd(quote.estimatedLandedUsd)}` : ''}
                  </p>
                </div>

                {quote && !quoteStale && (
                  <div className="mt-3 flex items-center justify-between text-[11px] text-accent">
                    <span>Tarif sudah siap. Pilih hub di atas jika ingin ganti.</span>
                    <button
                      type="button"
                      onClick={() => requestLiveQuote()}
                      className="font-medium underline hover:text-accent-hover"
                    >
                      Hitung ulang
                    </button>
                  </div>
                )}

                <MagneticWrap className="mt-2.5 w-full" strength={0.12}>
                  <button
                    type="button"
                    disabled={busy || quoteLoading}
                    onClick={handlePrimaryDrawerAction}
                    className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all disabled:opacity-50 ${
                      !quote || quoteStale
                        ? 'bg-caramel font-semibold text-roast hover:bg-crema hover:shadow-md'
                        : 'bg-accent text-white hover:bg-accent-hover hover:shadow-md'
                    }`}
                  >
                    <span>
                      {quoteLoading
                        ? 'Menghitung jarak & tarif nyata...'
                        : busy
                        ? 'Menjalankan Agen Kepatuhan...'
                        : !quote || quoteStale
                        ? 'Hitung Ongkir & Cek Tarif'
                        : state?.currentUser
                        ? 'Cocok, Checkout & Jalankan Agen'
                        : 'Masuk untuk Checkout'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </MagneticWrap>
              </div>
            )}
          </div>
        </div>
      )}
      <BackToTopButton />
    </div>
  );
}
