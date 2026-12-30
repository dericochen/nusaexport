'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Globe,
  Heart,
  Loader2,
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import CoffeeBeanLogo from './CoffeeBeanLogo';
import { LanguageToggle, useLang } from './LanguageProvider';
import OsmMapPicker from './OsmMapPicker';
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
import { formatAiEngineLabel, getProductStarRating } from '@/lib/ai-labels';
import { AppState, formatIdr, formatKg, formatUsd } from './ui';
import { validateFullShippingAddress } from '@/lib/validation';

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
  const { lang, t } = useLang();
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [variety, setVariety] = useState<'ALL' | CoffeeVariety>('ALL');
  const [processFilter, setProcessFilter] = useState<'ALL' | 'Washed' | 'Wet-Hulled' | 'Natural' | 'Honey'>('ALL');
  const [maxPriceUsd, setMaxPriceUsd] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'cupping' | 'price' | 'stock' | 'rating' | 'sold'>('cupping');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [provinceFilter, setProvinceFilter] = useState('ALL');

  const [cart, setCart] = useState<Record<string, number>>({});
  const [sampleKeys, setSampleKeys] = useState<Record<string, boolean>>({});
  const [uncheckedIds, setUncheckedIds] = useState<Record<string, boolean>>({});
  const [buyerNote, setBuyerNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [detailBatch, setDetailBatch] = useState<ProcessedBatch | null>(null);
  const [detailMode, setDetailMode] = useState<'BULK' | 'SAMPLE'>('BULK');
  const [detailQty, setDetailQty] = useState<number>(25);
  const [destination, setDestination] = useState<DestinationCountry>('Indonesia');
  const [incoterms, setIncoterms] = useState<Incoterms>('CIF');
  const [priority, setPriority] = useState<ShippingPriority>('CHEAPEST');
  const [address, setAddress] = useState({
    recipientName: '',
    phone: '',
    streetAddress: '',
    addressDetail: '',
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
  const [pinLat, setPinLat] = useState<number | null>(null);
  const [pinLng, setPinLng] = useState<number | null>(null);
  const [pinZoom, setPinZoom] = useState<number>(13);
  const [pinLabel, setPinLabel] = useState<string>('');
  const [pinMatch, setPinMatch] = useState<{ valid: boolean; reason?: string } | null>(null);
  const [geocodingPin, setGeocodingPin] = useState(false);
  const pinSeqRef = useRef(0);
  const hasServerSavedRef = useRef(false);
  const [quote, setQuote] = useState<LogisticsQuote | null>(null);
  const [quotedKey, setQuotedKey] = useState<string | null>(null);
  const [selectedPortId, setSelectedPortId] = useState<string | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [currencyOverride, setCurrencyOverride] = useState<'IDR' | 'USD' | null>(null);
  const primaryCurrency: 'IDR' | 'USD' = currencyOverride || (lang === 'en' ? 'USD' : 'IDR');
  const fxRate = state?.fx?.rate || 16250;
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
        hasServerSavedRef.current = list.length > 0;
        setSavedAddresses(list);
        if (list.length > 0) {
          setShowNewAddrForm(false);
          const def = list.find((a) => a.isDefault) || list[0];
          setSelectedAddrId((prev) => (prev && list.some((x) => x.id === prev) ? prev : def.id));
          if (def.country) setDestination(def.country);
          setAddress({
            recipientName: def.recipientName,
            phone: def.phone,
            streetAddress: def.streetAddress,
            addressDetail: def.addressDetail || '',
            province: def.province || '',
            provinceId: '',
            city: def.city,
            cityId: '',
            district: def.district || '',
            districtId: '',
            village: def.village || '',
            postalCode: def.postalCode,
          });
          setPinLat(typeof def.latitude === 'number' ? def.latitude : null);
          setPinLng(typeof def.longitude === 'number' ? def.longitude : null);
          setPinLabel(def.mapLabel || '');
          setPinMatch(typeof def.latitude === 'number' ? { valid: true } : null);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  // Honor ?search= and ?openCart=1 query string when arriving from storefront or Buy Again
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || typeof window === 'undefined') return;
      const qs = new URLSearchParams(window.location.search);
      const q = qs.get('search');
      if (q) setSearch(q);
      if (qs.get('openCart') === '1') setCartOpen(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const storageScope = state?.currentUser?.id || 'guest';

  // Persist wholesale cart & wishlist isolated per userId (prevents cross-account leaks on shared browsers!)
  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const cartKey = `nusaexport_cart_v2_${storageScope}`;
        const sampleKey = `nusaexport_samples_v2_${storageScope}`;
        const wishKey = `nusaexport_wishlist_v2_${storageScope}`;
        const addrKey = `nusaexport_addr_v2_${storageScope}`;
        const saved = window.localStorage.getItem(cartKey);
        setCart(saved ? (JSON.parse(saved) as Record<string, number>) : {});
        const savedSamples = window.localStorage.getItem(sampleKey);
        setSampleKeys(savedSamples ? (JSON.parse(savedSamples) as Record<string, boolean>) : {});
        const savedWish = window.localStorage.getItem(wishKey);
        setWishlistIds(savedWish ? (JSON.parse(savedWish) as string[]) : []);
        if (!hasServerSavedRef.current) {
          const savedAddr = window.localStorage.getItem(addrKey);
          if (savedAddr) setAddress((prev) => ({ ...prev, ...JSON.parse(savedAddr) }));
        }
        const claimed =
          window.localStorage.getItem(`nusaexport_claimed_voucher_${storageScope}`) ||
          window.localStorage.getItem('nusaexport_claimed_voucher_last');
        if (claimed) setVoucherCode((cur) => cur || claimed);
      } catch {
        // Ignore corrupt storage
      } finally {
        setCartHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loading, storageScope]);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(`nusaexport_cart_v2_${storageScope}`, JSON.stringify(cart));
      window.localStorage.setItem(`nusaexport_samples_v2_${storageScope}`, JSON.stringify(sampleKeys));
      window.localStorage.setItem(`nusaexport_wishlist_v2_${storageScope}`, JSON.stringify(wishlistIds));
      window.localStorage.setItem(`nusaexport_addr_v2_${storageScope}`, JSON.stringify(address));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart, sampleKeys, wishlistIds, address, cartHydrated, storageScope]);

  // Accessibility: Escape key closes product detail modal or cart drawer
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (detailBatch) setDetailBatch(null);
        else if (cartOpen) setCartOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailBatch, cartOpen]);

  function toggleWishlist(batchId: string) {
    setWishlistIds((prev) =>
      prev.includes(batchId) ? prev.filter((id) => id !== batchId) : [...prev, batchId]
    );
  }

  function openDetail(batch: ProcessedBatch) {
    setDetailBatch(batch);
    setDetailMode('BULK');
    setDetailQty(batch.minOrderKg);
  }

  const batchMetrics = useMemo(() => {
    const soldKg: Record<string, number> = {};
    const ratingSum: Record<string, number> = {};
    const ratingCount: Record<string, number> = {};
    if (state) {
      for (const po of state.purchaseOrders) {
        if (po.status === 'CANCELLED' || po.status === 'REJECTED') continue;
        for (const a of po.allocations) {
          soldKg[a.batchId] = (soldKg[a.batchId] || 0) + a.allocatedKg;
        }
      }
      for (const r of state.reviews || []) {
        ratingSum[r.batchId] = (ratingSum[r.batchId] || 0) + r.rating;
        ratingCount[r.batchId] = (ratingCount[r.batchId] || 0) + 1;
      }
    }
    return { soldKg, ratingSum, ratingCount };
  }, [state]);

  const readyBatches = useMemo(() => {
    if (!state) return [];
    const q = search.trim().toLowerCase();
    const priceCap = maxPriceUsd === 'ALL' ? null : Number(maxPriceUsd);
    return state.processedBatches
      .filter((b) => b.status === 'READY' && b.availableKg > 0 && !b.archived)
      .filter((b) => (aiSearchResult ? aiSearchResult.exactMatchIds.includes(b.id) : true))
      .filter((b) => (variety === 'ALL' ? true : b.variety === variety))
      .filter((b) => (processFilter === 'ALL' ? true : b.processMethod === processFilter))
      .filter((b) => (priceCap ? b.unitPriceUsd <= priceCap : true))
      .filter((b) => (provinceFilter === 'ALL' ? true : (b.province || b.region).toLowerCase().includes(provinceFilter.toLowerCase())))
      .filter((b) => (verifiedOnly ? b.verifiedListing : true))
      .filter((b) => (wishlistOnly ? wishlistIds.includes(b.id) : true))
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
        if (sortBy === 'rating') {
          const ra = batchMetrics.ratingCount[a.id] ? batchMetrics.ratingSum[a.id] / batchMetrics.ratingCount[a.id] : 0;
          const rb = batchMetrics.ratingCount[b.id] ? batchMetrics.ratingSum[b.id] / batchMetrics.ratingCount[b.id] : 0;
          return rb - ra || b.cuppingScore - a.cuppingScore;
        }
        if (sortBy === 'sold') {
          return (batchMetrics.soldKg[b.id] || 0) - (batchMetrics.soldKg[a.id] || 0) || b.cuppingScore - a.cuppingScore;
        }
        return Number(b.featured) - Number(a.featured) || b.cuppingScore - a.cuppingScore;
      });
  }, [state, search, variety, processFilter, maxPriceUsd, provinceFilter, verifiedOnly, wishlistOnly, wishlistIds, sortBy, aiSearchResult, batchMetrics]);

  const totalPages = Math.max(1, Math.ceil(readyBatches.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedBatches = useMemo(
    () => readyBatches.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [readyBatches, safePage]
  );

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
      setAiSearchError(
        t(
          'Tulis kebutuhan kopi minimal 3 karakter (contoh: kopi arabica 15kg lampung).',
          'Enter at least 3 characters (e.g., cheapest coffee in North Sumatra).'
        )
      );
      return;
    }
    setAiSearchLoading(true);
    setAiSearchError(null);
    try {
      const res = await fetch('/api/marketplace/ai-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiSearchResult(null);
        throw new Error(data.error || t('Pencarian AI gagal.', 'AI search failed.'));
      }
      setAiSearchResult(data);
    } catch (err) {
      setAiSearchError(err instanceof Error ? err.message : t('Pencarian AI gagal.', 'AI search failed.'));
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

  const selectedCartItems = useMemo(
    () => cartItems.filter((i) => !uncheckedIds[i.batch.id]),
    [cartItems, uncheckedIds]
  );

  const groupedCartBySeller = useMemo(() => {
    const map = new Map<string, { sellerId: string; sellerName: string; items: typeof cartItems }>();
    for (const item of cartItems) {
      const key = item.batch.supplierId;
      const existing = map.get(key);
      if (existing) existing.items.push(item);
      else map.set(key, { sellerId: key, sellerName: item.batch.processorName, items: [item] });
    }
    return Array.from(map.values());
  }, [cartItems]);

  const allSelectedInCart = cartItems.length > 0 && selectedCartItems.length === cartItems.length;

  function toggleCartSelect(batchId: string) {
    setUncheckedIds((prev) => ({ ...prev, [batchId]: !prev[batchId] }));
  }

  function toggleSelectAllCart() {
    if (allSelectedInCart) {
      const next: Record<string, boolean> = {};
      for (const item of cartItems) next[item.batch.id] = true;
      setUncheckedIds(next);
    } else {
      setUncheckedIds({});
    }
  }

  const totals = useMemo(() => {
    const totalKg = selectedCartItems.reduce((s, i) => s + i.qtyKg, 0);
    const subtotalUsd = selectedCartItems.reduce((s, i) => s + i.unitPriceUsd * i.qtyKg, 0);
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
  }, [selectedCartItems, destination, incoterms, state?.fx.rate]);

  function addToCart(batch: ProcessedBatch, amount: number, asSample = false, openDrawer = true) {
    // Require login before creating or adding to cart
    if (!state?.currentUser) {
      setNotice({
        type: 'err',
        text: t(
          'Silakan masuk atau daftar akun terlebih dahulu sebelum menambahkan kopi ke keranjang.',
          'Please sign in or create an account before adding coffee to your cart.'
        ),
      });
      router.push('/login');
      return;
    }
    setUncheckedIds((prev) => {
      if (!prev[batch.id]) return prev;
      const copy = { ...prev };
      delete copy[batch.id];
      return copy;
    });
    if (asSample) {
      const sampleQty = Math.min(5, Math.max(1, amount));
      setSampleKeys((prev) => ({ ...prev, [batch.id]: true }));
      setCart((prev) => ({ ...prev, [batch.id]: sampleQty }));
    } else {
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
    }
    if (openDrawer) {
      setCartOpen(true);
    } else {
      setToast(
        t(
          `${batch.variety} ${batch.region} ditambahkan ke keranjang.`,
          `${batch.variety} ${batch.region} added to your cart.`
        )
      );
      window.setTimeout(() => setToast((cur) => (cur ? null : cur)), 3200);
    }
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
        selectedCartItems.map((i) => `${i.batch.id}:${i.qtyKg}:${i.orderType}`).join(','),
        totals.totalKg,
        destination,
        incoterms,
        priority,
        lang,
        address.province,
        address.city,
        address.district,
        address.postalCode,
        address.streetAddress,
      ]),
    [
      selectedCartItems,
      totals.totalKg,
      destination,
      incoterms,
      priority,
      lang,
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
    if (selectedCartItems.length === 0) {
      setQuote(null);
      setQuoteError(t('Centang minimal 1 kopi di keranjang untuk dihitung ongkirnya.', 'Check at least 1 coffee item in your cart to calculate shipping.'));
      return;
    }
    if (!destCountry.trim() || !addrObj.city.trim()) {
      setQuoteError(
        t(
          'Pilih negara dan kota tujuan terlebih dahulu untuk menghitung ongkir nyata.',
          'Select your destination country and city first to calculate live shipping.'
        )
      );
      return;
    }
    setQuoteLoading(true);
    setQuoteError(null);
    try {
      const res = await fetch('/api/marketplace/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: selectedCartItems.map((i): CartItemInput => ({
            batchId: i.batch.id,
            qtyKg: i.qtyKg,
            orderType: i.orderType,
          })),
          destinationCountry: destCountry,
          incoterms,
          priority,
          lang,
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
      if (!res.ok) throw new Error(d.error || t('Gagal menghitung ongkir', 'Failed to calculate shipping'));
      if (d.quote) {
        const q = d.quote as LogisticsQuote;
        setQuote(q);
        setSelectedPortId(q.selectedPortId || q.portOptions?.[0]?.id || null);
        setQuotedKey(
          JSON.stringify([
            selectedCartItems.map((i) => `${i.batch.id}:${i.qtyKg}:${i.orderType}`).join(','),
            totals.totalKg,
            destCountry,
            incoterms,
            priority,
            lang,
            addrObj.province,
            addrObj.city,
            addrObj.district,
            addrObj.postalCode,
            addrObj.streetAddress,
          ])
        );
      }
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : t('Gagal menghitung ongkir', 'Failed to calculate shipping'));
      setQuotedKey(null);
    } finally {
      setQuoteLoading(false);
    }
  }, [selectedCartItems, totals.totalKg, incoterms, priority, lang, selectedPortId, t]);

  const requestLiveQuote = useCallback(async (overridePortId?: string) => {
    await requestLiveQuoteFor(destination, address, overridePortId);
  }, [requestLiveQuoteFor, destination, address]);

  const fullAddressCheck = useMemo(
    () => validateFullShippingAddress({ ...address, country: destination }, lang),
    [address, destination, lang]
  );

  const locateCartAddressOnMap = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!destination.trim() || !address.city.trim()) return;
      const seq = ++pinSeqRef.current;
      setGeocodingPin(true);
      if (!opts?.silent) setQuoteError(null);
      try {
        const qs = new URLSearchParams({
          mode: 'search',
          country: destination,
          province: address.province,
          city: address.city,
          district: address.district,
          village: address.village,
          postalCode: address.postalCode,
          street: address.streetAddress,
          lang,
        });
        const res = await fetch(`/api/locations/geocode?${qs.toString()}`);
        const data = await res.json();
        if (seq !== pinSeqRef.current) return;
        if (!res.ok) {
          setPinMatch({
            valid: false,
            reason:
              data.error ||
              t('Lokasi tidak ditemukan di OpenStreetMap.', 'Location not found on OpenStreetMap.'),
          });
          return;
        }
        setPinLat(data.lat);
        setPinLng(data.lng);
        setPinZoom(data.zoom || 14);
        setPinLabel(data.displayName || `${address.city}, ${destination}`);
        setPinMatch({ valid: true });
      } catch {
        if (seq !== pinSeqRef.current) return;
        setPinMatch({
          valid: false,
          reason: t('Gagal memuat peta OpenStreetMap.', 'Failed to load OpenStreetMap pin.'),
        });
      } finally {
        if (seq === pinSeqRef.current) setGeocodingPin(false);
      }
    },
    [
      destination,
      address.province,
      address.city,
      address.district,
      address.village,
      address.postalCode,
      address.streetAddress,
      lang,
      t,
    ]
  );

  // Auto-snap OpenStreetMap pin inside Cart Drawer whenever city/province/country changes in new-address mode
  useEffect(() => {
    if (!cartOpen || !showNewAddrForm || !destination.trim() || !address.city.trim()) return;
    const timer = window.setTimeout(() => {
      void locateCartAddressOnMap({ silent: true });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [cartOpen, showNewAddrForm, destination, address.province, address.city, address.district, locateCartAddressOnMap]);

  const verifyCartPinPosition = useCallback(
    async (lat: number, lng: number) => {
      setPinLat(lat);
      setPinLng(lng);
      const seq = ++pinSeqRef.current;
      setGeocodingPin(true);
      setQuoteError(null);
      try {
        const qs = new URLSearchParams({
          mode: 'reverse',
          lat: String(lat),
          lng: String(lng),
          country: destination,
          province: address.province,
          city: address.city,
          lang,
        });
        const res = await fetch(`/api/locations/geocode?${qs.toString()}`);
        const data = await res.json();
        if (seq !== pinSeqRef.current) return;
        setPinLabel(data.displayName || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        setPinMatch(data.match || { valid: true });
      } catch {
        if (seq !== pinSeqRef.current) return;
        setPinMatch({
          valid: false,
          reason: t('Gagal memverifikasi titik peta.', 'Failed to verify map pin.'),
        });
      } finally {
        if (seq === pinSeqRef.current) setGeocodingPin(false);
      }
    },
    [destination, address.province, address.city, lang, t]
  );

  async function handleSelectSavedAddress(saved: SavedAddress) {
    setSelectedAddrId(saved.id);
    setShowNewAddrForm(false);
    setDestination(saved.country);
    setAddress({
      recipientName: saved.recipientName,
      phone: saved.phone,
      streetAddress: saved.streetAddress,
      addressDetail: saved.addressDetail || '',
      province: saved.province || '',
      provinceId: '',
      city: saved.city,
      cityId: '',
      district: saved.district || '',
      districtId: '',
      village: saved.village || '',
      postalCode: saved.postalCode,
    });
    setPinLat(typeof saved.latitude === 'number' ? saved.latitude : null);
    setPinLng(typeof saved.longitude === 'number' ? saved.longitude : null);
    setPinLabel(saved.mapLabel || '');
    setPinMatch(typeof saved.latitude === 'number' ? { valid: true } : null);
    await requestLiveQuoteFor(saved.country, saved);
  }

  async function handleSetDefaultSavedAddress(id: string) {
    const res = await fetch('/api/addresses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, setDefault: true }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.addresses)) {
      const list = data.addresses as SavedAddress[];
      setSavedAddresses(list);
      const chosen = list.find((a) => a.id === id);
      if (chosen) await handleSelectSavedAddress(chosen);
    }
  }

  async function handleSaveNewAddress() {
    if (!state?.currentUser) return;
    if (!fullAddressCheck.valid) {
      setQuoteError(fullAddressCheck.error);
      return;
    }
    if (pinMatch && !pinMatch.valid) {
      setQuoteError(
        pinMatch.reason ||
          t('Titik peta OpenStreetMap harus sesuai dengan alamat yang dipilih.', 'OpenStreetMap pin must match the selected address.')
      );
      return;
    }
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
          addressDetail: address.addressDetail.trim() || undefined,
          latitude: pinLat ?? undefined,
          longitude: pinLng ?? undefined,
          mapLabel: pinLabel || undefined,
          isDefault: savedAddresses.length === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal menyimpan alamat', 'Failed to save address'));
      setSavedAddresses(data.addresses || []);
      setSelectedAddrId(data.address.id);
      if (typeof data.address?.latitude === 'number') {
        setPinLat(data.address.latitude);
        setPinLng(data.address.longitude);
        setPinLabel(data.address.mapLabel || '');
        setPinMatch({ valid: true });
      }
      setShowNewAddrForm(false);
      await requestLiveQuoteFor(destination, data.address);
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : t('Gagal menyimpan alamat', 'Failed to save address'));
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
        routeLegs: opt.routeLegs || prev.routeLegs,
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
        addressDetail: chosen.addressDetail || '',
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
    if (!fullAddressCheck.valid) {
      setQuoteError(fullAddressCheck.error);
      setNotice({
        type: 'err',
        text: fullAddressCheck.error,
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
          items: selectedCartItems.map((i): CartItemInput => ({
            batchId: i.batch.id,
            qtyKg: i.qtyKg,
            orderType: i.orderType,
          })),
          destinationCountry: destination,
          incoterms,
          priority,
          lang,
          selectedPortId: selectedPortId || undefined,
          voucherCode: voucherInfo?.code || (voucherCode.trim() ? voucherCode.trim().toUpperCase() : undefined),
          buyerNote: buyerNote.trim() || undefined,
          shippingAddress: {
            ...address,
            country: destination,
            latitude: pinLat ?? undefined,
            longitude: pinLng ?? undefined,
            mapLabel: pinLabel || undefined,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Checkout gagal', 'Checkout failed'));
      const checkedSet = new Set(selectedCartItems.map((i) => i.batch.id));
      setCart((prev) => {
        const next: Record<string, number> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (!checkedSet.has(k)) next[k] = v;
        }
        return next;
      });
      setSampleKeys((prev) => {
        const next: Record<string, boolean> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (!checkedSet.has(k)) next[k] = v;
        }
        return next;
      });
      setVoucherCode('');
      setVoucherInfo(null);
      setBuyerNote('');
      setCartOpen(false);
      const poList: string[] = Array.isArray(data.orders)
        ? data.orders.map((o: { poNumber: string }) => o.poNumber)
        : [data.stagedOrder.poNumber];
      setNotice({
        type: 'ok',
        text:
          poList.length > 1
            ? t(
                `${poList.length} pesanan terpisah per toko otomatis dibuat (${poList.join(', ')}) lengkap dengan rute ongkir masing-masing. Pantau di Dashboard Anda.`,
                `${poList.length} separate store orders automatically split (${poList.join(', ')}) with dedicated origin routes. Track them in your Dashboard.`
              )
            : t(
                `Pesanan ${data.stagedOrder.poNumber} dibuat & agen selesai. Pantau konfirmasi Seller di Dashboard Anda.`,
                `Order ${data.stagedOrder.poNumber} created & agent completed. Track Seller confirmation in your Dashboard.`
              ),
      });
      await loadState();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : t('Checkout gagal', 'Checkout failed') });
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
              <span
                title={state.fx.rateDate ? `Kurs harian ${state.fx.rateDate}` : undefined}
                className="hidden rounded-lg border border-[#d99a4e]/40 bg-[#3a2214] px-2.5 py-1.5 font-mono text-xs text-crema tabular-nums lg:inline"
              >
                USD/IDR {state.fx.rate.toLocaleString('id-ID')}
                {state.fx.rateDate ? ` · ${state.fx.rateDate}` : ''}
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
                  {t('Buka Dashboard →', 'Open Dashboard →')}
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
                <button
                  type="button"
                  onClick={() => setWishlistOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    wishlistOnly
                      ? 'border-[#9b2c20] bg-[#f7ebe9] text-[#9b2c20]'
                      : 'border-border bg-canvas text-ink-secondary hover:border-caramel hover:text-ink'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${wishlistOnly ? 'fill-[#9b2c20] text-[#9b2c20]' : ''}`} />
                  <span>{t('Favorit', 'Wishlist')}</span>
                  {wishlistIds.length > 0 && (
                    <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px]">{wishlistIds.length}</span>
                  )}
                </button>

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
                  aria-label={t('Filter proses', 'Filter process')}
                  value={processFilter}
                  onChange={(e) => {
                    setProcessFilter(e.target.value as typeof processFilter);
                    setPage(1);
                  }}
                  className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="ALL">{t('Semua proses', 'All processes')}</option>
                  <option value="Washed">Washed</option>
                  <option value="Wet-Hulled">Wet-Hulled</option>
                  <option value="Natural">Natural</option>
                  <option value="Honey">Honey</option>
                </select>

                <div
                  role="group"
                  aria-label={t('Mata uang tampilan harga', 'Display currency')}
                  className="inline-flex items-center rounded-lg border border-caramel/45 bg-[#fdf6e7] p-0.5 text-[11px] font-bold"
                >
                  {(['IDR', 'USD'] as const).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => setCurrencyOverride(cur)}
                      className={`rounded-md px-2.5 py-1 transition-colors ${
                        primaryCurrency === cur
                          ? 'bg-[#3f210e] text-[#fffdf8]'
                          : 'text-[#5c3318] hover:text-[#1c1009]'
                      }`}
                    >
                      {cur === 'IDR' ? 'Rp (IDR)' : '$ (USD)'}
                    </button>
                  ))}
                </div>

                <select
                  aria-label={t('Filter harga maksimal', 'Filter max price')}
                  value={maxPriceUsd}
                  onChange={(e) => {
                    setMaxPriceUsd(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="ALL">{t('Semua harga', 'Any price')}</option>
                  <option value="7">≤ {formatIdr(7 * fxRate)} ($7)/kg</option>
                  <option value="10">≤ {formatIdr(10 * fxRate)} ($10)/kg</option>
                  <option value="15">≤ {formatIdr(15 * fxRate)} ($15)/kg</option>
                </select>

                <select
                  aria-label={t('Filter provinsi', 'Filter province')}
                  value={provinceFilter}
                  onChange={(e) => {
                    setProvinceFilter(e.target.value);
                    setPage(1);
                  }}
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
                  onChange={(e) => {
                    setSortBy(e.target.value as typeof sortBy);
                    setPage(1);
                  }}
                  className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="cupping">{t('Urutkan: Rekomendasi terbaik', 'Sort: Top recommended')}</option>
                  <option value="rating">{t('Urutkan: Rating tertinggi', 'Sort: Highest rated')}</option>
                  <option value="sold">{t('Urutkan: Terlaris', 'Sort: Best selling')}</option>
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
                    {t(
                      'Alternatif terdekat (tidak memenuhi semua syarat):',
                      'Closest alternatives (do not match all criteria):'
                    )}
                  </p>
                  {aiSearchResult.alternatives.map((alt) => (
                    <div key={alt.batchId} className="rounded-lg bg-surface px-3 py-2 text-[11px]">
                      <span className="font-bold text-ink">{alt.title}</span> — {alt.processorName}
                      <p className="text-[#9b2c20]">
                        {t('Beda di:', 'Differs on:')} {alt.mismatches.join(' · ')}
                      </p>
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
            {paginatedBatches.map((batch, idx) => {
              const inCartQty = cart[batch.id] || 0;
              const isWished = wishlistIds.includes(batch.id);
              const soldKg = batchMetrics.soldKg[batch.id] || 0;
              const starInfo = getProductStarRating(batch, state?.reviews);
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
                      onClick={() => openDetail(batch)}
                      onError={(e) => {
                        const el = e.currentTarget;
                        if (!el.src.endsWith('/images/slide-mill.jpg')) {
                          el.src = '/images/slide-mill.jpg';
                        }
                      }}
                      className="block h-full w-full cursor-pointer object-cover object-center transition-transform duration-500 group-hover:scale-105"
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
                    <button
                      type="button"
                      aria-label={t('Simpan ke favorit', 'Toggle wishlist')}
                      onClick={() => toggleWishlist(batch.id)}
                      className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-roast/75 text-white transition-transform hover:scale-110 hover:bg-roast"
                    >
                      <Heart className={`h-4 w-4 ${isWished ? 'fill-[#e05246] text-[#e05246]' : ''}`} />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <button
                        type="button"
                        onClick={() => openDetail(batch)}
                        className="text-left text-base font-semibold leading-snug text-ink hover:text-accent"
                      >
                        {batch.variety} {batch.region}
                      </button>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-ink-secondary">
                        <Link
                          href={`/seller/${batch.supplierId}`}
                          className="flex min-w-0 items-center gap-1 hover:text-accent hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-caramel" />
                          <span className="truncate">{batch.processorName}</span>
                        </Link>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold text-ink">
                          <Star className="h-3.5 w-3.5 fill-caramel text-caramel" />
                          <span>{starInfo.formatted}</span>
                        </span>
                      </div>
                      {soldKg > 0 && (
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {t('Terjual', 'Sold')} {formatKg(soldKg)}
                        </p>
                      )}

                      {/* Dual Currency Price (IDR + USD) */}
                      <div className="mt-3 flex items-baseline justify-between gap-2">
                        <div>
                          {primaryCurrency === 'IDR' ? (
                            <>
                              <p className="font-mono text-lg font-bold text-ink tabular-nums">
                                {formatIdr(batch.unitPriceUsd * fxRate)}
                                <span className="text-xs font-normal text-ink-muted"> /kg</span>
                              </p>
                              <p className="font-mono text-xs font-semibold text-accent tabular-nums">
                                {formatUsd(batch.unitPriceUsd)} /kg
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="font-mono text-xl font-bold text-ink tabular-nums">
                                {formatUsd(batch.unitPriceUsd)}
                                <span className="text-xs font-normal text-ink-muted"> /kg</span>
                              </p>
                              <p className="font-mono text-xs font-semibold text-[#6d4525] tabular-nums">
                                {formatIdr(batch.unitPriceUsd * fxRate)} /kg
                              </p>
                            </>
                          )}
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
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => addToCart(batch, batch.minOrderKg, false, false)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-accent bg-accent-soft px-3 py-2 text-xs font-semibold text-accent transition-colors hover:bg-[#e5d2b5]"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          {inCartQty > 0 ? `+ ${t('Keranjang', 'Cart')} (${inCartQty})` : `+ ${t('Keranjang', 'Cart')}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => addToCart(batch, batch.minOrderKg, false, true)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
                        >
                          <Zap className="h-3.5 w-3.5" />
                          {t('Beli Sekarang', 'Buy Now')}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => addToCart(batch, 1, true, true)}
                          className="rounded-lg border border-caramel/50 bg-surface py-1.5 text-xs font-medium text-[#5c3318] transition-colors hover:bg-[#f2e4d0]"
                        >
                          {(() => {
                            const sampleUsd = batch.samplePriceUsd ?? Math.max(12, Math.round(batch.unitPriceUsd * 2.2));
                            return primaryCurrency === 'IDR'
                              ? `${t('Coba 1 kg', 'Sample 1 kg')} (${formatIdr(sampleUsd * fxRate)})`
                              : `${t('Coba 1 kg', 'Sample 1 kg')} ($${sampleUsd})`;
                          })()}
                        </button>
                        <Link
                          href={`/product/${batch.id}`}
                          className="rounded-lg border border-border bg-canvas py-1.5 text-center text-xs font-medium text-ink-secondary transition-colors hover:border-caramel hover:text-ink"
                        >
                          {t('Halaman Produk →', 'Product Page →')}
                        </Link>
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

        {/* Pagination Controls */}
        {!loading && totalPages > 1 && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-xs">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="rounded-lg border border-border bg-surface px-3.5 py-2 font-semibold text-ink hover:border-caramel disabled:opacity-40"
            >
              ← {t('Sebelumnya', 'Previous')}
            </button>
            <span className="rounded-lg border border-border bg-canvas px-3.5 py-2 font-mono text-ink-secondary">
              {t(`Halaman ${safePage} dari ${totalPages} (${readyBatches.length} produk)`, `Page ${safePage} of ${totalPages} (${readyBatches.length} items)`)}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="rounded-lg border border-border bg-surface px-3.5 py-2 font-semibold text-ink hover:border-caramel disabled:opacity-40"
            >
              {t('Berikutnya', 'Next')} →
            </button>
          </div>
        )}
      </main>

      {/* Product Detail & Farmer Traceability Modal */}
      {detailBatch && state && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailBatch(null);
          }}
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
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
                <span className="rounded bg-[#f2e4d0] px-2 py-0.5 text-xs font-semibold text-[#5c3318]">{detailBatch.variety}</span>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-ink">
                  <Star className="h-3.5 w-3.5 fill-caramel text-caramel" />
                  {getProductStarRating(detailBatch, state.reviews).formatted} · {t('Kadar air', 'Moisture')} {detailBatch.moisturePct}%
                </span>
              </div>
              <h2 className="mt-1 text-xl font-semibold text-ink">
                {detailBatch.variety} {detailBatch.region} ({detailBatch.processMethod})
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                {t('Dikelola oleh', 'Managed by')}{' '}
                <Link href={`/seller/${detailBatch.supplierId}`} className="font-semibold text-accent underline">
                  {detailBatch.processorName}
                </Link>{' '}
                · {t('Stok siap', 'Ready stock')} {formatKg(detailBatch.availableKg)}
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
                      <span className="text-ink-muted">{t('Sertifikat Lab:', 'Lab Certificate:')} </span>
                      <span className="font-mono text-accent">{detailBatch.certificateName}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4 rounded-xl border border-border bg-canvas p-4">
                <p className="text-xs font-semibold text-ink">
                  {t('Ulasan & Rating Pembeli', 'Buyer Reviews & Ratings')} ({(state.reviews || []).filter((r) => r.batchId === detailBatch.id).length})
                </p>
                {(state.reviews || []).filter((r) => r.batchId === detailBatch.id).length === 0 ? (
                  <p className="mt-2 text-[11px] text-ink-muted">
                    {t('Belum ada ulasan untuk produk ini.', 'No reviews yet for this coffee.')}
                  </p>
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
                <p className="text-xs font-semibold text-ink">
                  {t('Asal Kebun & Petani', 'Origin Farm & Producer')}
                </p>
                <div className="mt-3 space-y-2 border-l-2 border-accent/40 pl-3.5">
                  {detailBatch.links.map((link) => {
                    const lot = state.harvestLots.find((h) => h.id === link.harvestLotId);
                    if (!lot) return null;
                    return (
                      <div key={lot.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-medium text-ink">{lot.farmerName}</p>
                          <p className="text-[11px] text-ink-secondary">{lot.cooperative} · {lot.region}</p>
                        </div>
                        <div className="text-right text-[11px]">
                          <p className={lot.eudrVerified ? 'font-medium text-accent' : 'text-caramel'}>
                            {lot.eudrVerified ? t('Asal Terverifikasi', 'Verified Origin') : t('Menunggu Cek', 'Pending Check')}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Shopee/Blibli Seller Storefront Bar */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-semibold text-ink">
                    <Store className="h-3.5 w-3.5 text-caramel" />
                    <span className="truncate">{detailBatch.processorName}</span>
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {t('Stok siap', 'Ready stock')} {formatKg(detailBatch.availableKg)} · Min. {detailBatch.minOrderKg} kg
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/seller/${detailBatch.supplierId}`}
                    className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-caramel"
                  >
                    {t('Kunjungi Toko', 'Visit Store')}
                  </Link>
                  <Link
                    href={
                      state.currentUser
                        ? `/dashboard?tab=chat&partnerId=${encodeURIComponent(detailBatch.supplierId)}&batchId=${encodeURIComponent(detailBatch.id)}&draft=${encodeURIComponent(
                            lang === 'en'
                              ? `Hi, is ${detailBatch.variety} ${detailBatch.region} still available?`
                              : `Halo, apakah ${detailBatch.variety} ${detailBatch.region} masih tersedia?`
                          )}`
                        : '/login'
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-caramel bg-[#fdf6e7] px-2.5 py-1.5 text-[11px] font-semibold text-[#5c3318] hover:bg-[#f2e4d0]"
                  >
                    <MessageSquare className="h-3 w-3" /> {t('Chat', 'Chat')}
                  </Link>
                </div>
              </div>

              {/* Shopee/TikTok Shop Interactive Mode & Quantity Picker */}
              {(() => {
                const isSample = detailMode === 'SAMPLE';
                const unitPrice = isSample
                  ? detailBatch.samplePriceUsd ?? Math.max(12, Math.round(detailBatch.unitPriceUsd * 2.2))
                  : computeTierPrice(detailBatch, detailQty).unitPriceUsd;
                const disc = isSample ? 0 : computeTierPrice(detailBatch, detailQty).discountPct;
                const subUsd = Number((unitPrice * detailQty).toFixed(2));
                const step = isSample ? 1 : 25;
                const minQ = isSample ? 1 : detailBatch.minOrderKg;
                const maxQ = isSample ? 5 : detailBatch.availableKg;
                return (
                  <div className="mt-4 rounded-xl border border-caramel/40 bg-[#fdf8f0] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDetailMode('BULK');
                            setDetailQty(detailBatch.minOrderKg);
                          }}
                          className={`rounded-md px-3 py-1 text-[11px] font-semibold ${
                            !isSample ? 'bg-accent text-white' : 'text-ink-secondary'
                          }`}
                        >
                          {t('Grosir / Ekspor', 'Wholesale')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDetailMode('SAMPLE');
                            setDetailQty(1);
                          }}
                          className={`rounded-md px-3 py-1 text-[11px] font-semibold ${
                            isSample ? 'bg-accent text-white' : 'text-ink-secondary'
                          }`}
                        >
                          {t('Sampel (1–5 kg)', 'Sample (1–5 kg)')}
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailQty((q) => Math.max(minQ, q - step))}
                          className="flex h-7 w-7 items-center justify-center rounded border border-border bg-surface text-ink"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          min={minQ}
                          max={maxQ}
                          value={detailQty}
                          onChange={(e) =>
                            setDetailQty(Math.min(maxQ, Math.max(minQ, Number(e.target.value) || minQ)))
                          }
                          className="w-20 rounded border border-border bg-surface px-2 py-1 text-center font-mono text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setDetailQty((q) => Math.min(maxQ, q + step))}
                          className="flex h-7 w-7 items-center justify-center rounded border border-border bg-surface text-ink"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-ink-muted">kg</span>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-caramel/30 pt-2.5">
                      <div>
                        <p className="font-mono text-sm font-bold text-ink">
                          {primaryCurrency === 'IDR' ? formatIdr(subUsd * fxRate) : formatUsd(subUsd)}{' '}
                          <span className="text-[11px] font-normal text-ink-muted">
                            ({primaryCurrency === 'IDR' ? `${formatIdr(unitPrice * fxRate)}/kg` : `${formatUsd(unitPrice)}/kg`}
                            {disc > 0 ? ` · -${disc}%` : ''})
                          </span>
                        </p>
                        <p className="font-mono text-[11px] font-semibold text-accent">
                          {primaryCurrency === 'IDR'
                            ? `${formatUsd(subUsd)} (${formatUsd(unitPrice)}/kg)`
                            : `${formatIdr(subUsd * fxRate)} (${formatIdr(unitPrice * fxRate)}/kg)`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            addToCart(detailBatch, detailQty, isSample, false);
                            setDetailBatch(null);
                          }}
                          className="rounded-lg border border-accent bg-accent-soft px-3.5 py-2 text-xs font-semibold text-accent hover:bg-[#e5d2b5]"
                        >
                          + {t('Keranjang', 'Cart')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            addToCart(detailBatch, detailQty, isSample, true);
                            setDetailBatch(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
                        >
                          <Zap className="h-3.5 w-3.5" /> {t('Beli Sekarang', 'Buy Now')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setDetailBatch(null)}
                  className="rounded-lg border border-border bg-canvas px-4 py-2 text-xs font-medium text-ink-secondary hover:text-ink"
                >
                  {t('Tutup', 'Close')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Multi-Seller Wholesale Cart Drawer */}
      {cartOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false);
          }}
          className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
        >
          <div className="animate-slide-in-right flex h-full w-full max-w-md flex-col bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  {t('Keranjang Borongan Global', 'Global Wholesale Cart')}
                </h2>
                <p className="text-xs text-ink-muted">
                  {t(
                    'Belanja multi-toko otomatis dipecah per penjual (Split Order)',
                    'Multi-store carts auto-split into independent per-seller orders'
                  )}
                </p>
              </div>
              <button type="button" onClick={() => setCartOpen(false)} className="text-ink-muted hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {/* Shopee/Blibli Transparent Manual-Transfer Order Flow Bar */}
              <div className="grid grid-cols-4 gap-1 rounded-lg border border-caramel/35 bg-[#fdf8f0] p-2 text-center text-[10px] text-[#5c3318]">
                <span className="font-bold text-accent">1. {t('Pilih', 'Pick')}</span>
                <span className={quote && !quoteStale ? 'font-bold text-accent' : ''}>2. {t('Ongkir AI', 'AI Quote')}</span>
                <span>3. {t('Cek Stok', 'Stock')}</span>
                <span>4. {t('Transfer', 'Bank TF')}</span>
              </div>

              {cartItems.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border bg-canvas p-8 text-center text-xs text-ink-secondary">
                  {t(
                    'Keranjang masih kosong. Tambahkan kopi dari katalog untuk mulai pembelian eceran atau borongan.',
                    'Your cart is empty. Add coffee from the catalog to start a sample or wholesale order.'
                  )}
                </p>
              ) : (
                <>
                  {/* Shopee/Blibli Select All Bar */}
                  <div className="flex items-center justify-between rounded-lg border border-border bg-canvas px-3 py-2 text-xs">
                    <label className="flex cursor-pointer items-center gap-2 font-semibold text-ink">
                      <input
                        type="checkbox"
                        checked={allSelectedInCart}
                        onChange={toggleSelectAllCart}
                        className="accent-accent"
                      />
                      <span>
                        {t('Pilih Semua', 'Select All')} ({selectedCartItems.length}/{cartItems.length})
                      </span>
                    </label>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {formatKg(totals.totalKg)}
                    </span>
                  </div>

                  {/* Grouped by Seller Store (Shopee / TikTok Shop / Blibli style) */}
                  {groupedCartBySeller.map((group) => (
                    <div key={group.sellerId} className="space-y-2 rounded-xl border border-border bg-canvas p-3">
                      <Link
                        href={`/seller/${group.sellerId}`}
                        className="flex items-center gap-1.5 border-b border-border/70 pb-2 text-xs font-bold text-ink hover:text-accent"
                      >
                        <Store className="h-3.5 w-3.5 text-caramel" />
                        <span className="truncate">{group.sellerName}</span>
                      </Link>
                      {group.items.map(({ batch, qtyKg, orderType, unitPriceUsd, discountPct }) => {
                        const checked = !uncheckedIds[batch.id];
                        return (
                          <div
                            key={batch.id}
                            className={`rounded-lg border p-2.5 transition-opacity ${
                              checked ? 'border-border/80 bg-surface' : 'border-border/40 bg-surface/50 opacity-60'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleCartSelect(batch.id)}
                                  className="mt-1 accent-accent"
                                />
                                <div>
                                  <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                                    <span>{batch.variety} {batch.region}</span>
                                    {orderType === 'SAMPLE' && (
                                      <span className="rounded border border-caramel/40 bg-[#f2e4d0] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5c3318]">
                                        {t('SAMPEL', 'SAMPLE')}
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-[11px] text-ink-secondary">{batch.processMethod}</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => updateQty(batch, 0)}
                                className="text-ink-muted hover:text-[#8a2f22]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between gap-2 pl-5">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => updateQty(batch, qtyKg - (orderType === 'SAMPLE' ? 1 : 25))}
                                  className="flex h-7 w-7 items-center justify-center rounded border border-border bg-canvas text-ink"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <input
                                  type="number"
                                  value={qtyKg}
                                  onChange={(e) => updateQty(batch, Number(e.target.value))}
                                  className="w-16 rounded border border-border bg-canvas px-1.5 py-1 text-center font-mono text-xs tabular-nums"
                                />
                                <button
                                  type="button"
                                  onClick={() => updateQty(batch, qtyKg + (orderType === 'SAMPLE' ? 1 : 25))}
                                  className="flex h-7 w-7 items-center justify-center rounded border border-border bg-canvas text-ink"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                                <span className="text-xs text-ink-muted">kg</span>
                              </div>

                              <div className="text-right">
                                <p className="font-mono text-xs font-bold text-ink tabular-nums">
                                  {primaryCurrency === 'IDR'
                                    ? formatIdr(unitPriceUsd * qtyKg * fxRate)
                                    : formatUsd(unitPriceUsd * qtyKg)}
                                </p>
                                <p className="font-mono text-[11px] text-accent tabular-nums">
                                  {primaryCurrency === 'IDR'
                                    ? `${formatUsd(unitPriceUsd * qtyKg)} · ${formatIdr(unitPriceUsd * fxRate)}/kg`
                                    : `${formatIdr(unitPriceUsd * qtyKg * fxRate)} · ${formatUsd(unitPriceUsd)}/kg`}
                                  {discountPct > 0 ? t(` (-${discountPct}%)`, ` (-${discountPct}%)`) : ''}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}

                  {/* Multi-Seller Split Order Info Banner (Shopee/Tokopedia standard) */}
                  {new Set(selectedCartItems.map((i) => i.batch.supplierId)).size > 1 && (
                    <div className="rounded-xl border border-accent/35 bg-accent-soft/60 px-3 py-2 text-[11px] text-accent">
                      <strong>
                        {t(
                          `Split Order Otomatis (${new Set(selectedCartItems.map((i) => i.batch.supplierId)).size} Toko):`,
                          `Automatic Split Order (${new Set(selectedCartItems.map((i) => i.batch.supplierId)).size} Stores):`
                        )}
                      </strong>{' '}
                      {t(
                        'Saat checkout, pesanan akan otomatis dipecah per toko agar masing-masing punya ongkir asal, bukti transfer, resi pengiriman, dan ulasan terpisah.',
                        'At checkout, your cart splits into independent per-store orders, each with its own origin freight, transfer proof, tracking number, and product reviews.'
                      )}
                    </div>
                  )}

                  {/* Shopee/TikTok Shop Order Note */}
                  <div className="rounded-xl border border-border bg-canvas p-3">
                    <label className="mb-1 block text-[11px] font-semibold text-ink">
                      {t('Catatan untuk Penjual / Pengemasan (opsional)', 'Note for Seller / Packaging (optional)')}
                    </label>
                    <input
                      value={buyerNote}
                      onChange={(e) => setBuyerNote(e.target.value)}
                      maxLength={300}
                      placeholder={t(
                        'Contoh: Mohon pakai karung GrainPro kedap udara & label lot jelas',
                        'e.g., Please pack with GrainPro hermetic liner & clear lot labels'
                      )}
                      className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                    />
                  </div>
                </>
              )}

              {cartItems.length > 0 && (
                <div className="space-y-3 rounded-xl border border-border bg-canvas p-4">
                  {/* Shopee/Tokopedia-style Saved Address Book */}
                  <div className="space-y-2 border-b border-border pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-ink">{t('Alamat Tersimpan', 'Saved Addresses')}</p>
                      <div className="flex items-center gap-3">
                        <Link
                          href="/dashboard?tab=profile"
                          className="text-[11px] font-medium text-ink-secondary hover:text-accent hover:underline"
                        >
                          {t('Kelola di Dashboard', 'Manage in Dashboard')}
                        </Link>
                        <button
                          type="button"
                          onClick={() => setShowNewAddrForm((v) => !v)}
                          className="text-[11px] font-semibold text-accent hover:underline"
                        >
                          {showNewAddrForm && savedAddresses.length > 0
                            ? t('Batal tambah', 'Cancel')
                            : t('+ Tambah alamat', '+ Add address')}
                        </button>
                      </div>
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
                                <span className="flex flex-wrap items-center gap-1.5 font-bold text-ink">
                                  <span>{sa.label} · {sa.recipientName}</span>
                                  {sa.isDefault && (
                                    <span className="rounded bg-accent px-1.5 py-0.5 text-[9px] font-bold text-white">
                                      {t('Utama', 'Default')}
                                    </span>
                                  )}
                                </span>
                                <div className="flex items-center gap-2">
                                  {!sa.isDefault && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        void handleSetDefaultSavedAddress(sa.id);
                                      }}
                                      className="text-[10px] font-semibold text-accent hover:underline"
                                    >
                                      {t('Jadikan Utama', 'Set Default')}
                                    </button>
                                  )}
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
                              </div>
                              <p className="mt-0.5 text-ink-secondary">
                                {sa.streetAddress}{sa.addressDetail ? ` (${sa.addressDetail})` : ''}, {sa.district ? `${sa.district}, ` : ''}{sa.city}, {sa.province ? `${sa.province}, ` : ''}{sa.country} {sa.postalCode}
                              </p>
                              {typeof sa.latitude === 'number' && typeof sa.longitude === 'number' && (
                                <p className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] text-accent">
                                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                                  OpenStreetMap: {sa.latitude.toFixed(4)}, {sa.longitude.toFixed(4)}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {quoteLoading && (
                      <div className="rounded-lg border border-caramel/50 bg-[#f2e4d0] px-3 py-2 text-[11px] font-medium text-[#3f210e]">
                        {t(
                          'AI sedang menghitung jarak, rute pelabuhan/bandara & harga final...',
                          'AI agent is calculating distance, multimodal route & final landed price...'
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink">
                    <span className="flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5 text-accent" />
                      {t('Agen Pengatur Pengiriman & Tarif', 'AI Shipping Route & Tariff Agent')}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] text-ink-secondary">
                        {t('Negara tujuan', 'Destination country')}
                      </label>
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
                      <label className="mb-1 block text-[11px] text-ink-secondary">{t('Skema Pengiriman', 'Shipping Terms')}</label>
                      <select
                        value={incoterms}
                        onChange={(e) => setIncoterms(e.target.value as Incoterms)}
                        className="w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-xs focus:border-accent focus:outline-none"
                      >
                        <option value="CIF">{t('Terima Beres (Ongkir & Asuransi)', 'All-in (Freight & Insurance)')}</option>
                        <option value="FOB">{t('Pelabuhan Indonesia saja', 'Indonesian Port Only')}</option>
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="mb-1 block text-[11px] text-ink-secondary">
                        {t('Pilihan pengiriman', 'Shipping option')}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {([
                          {
                            id: 'FASTEST' as const,
                            label: t('Tercepat', 'Fastest'),
                            sub: t('Udara / Ekspres', 'Air / Express'),
                          },
                          {
                            id: 'CHEAPEST' as const,
                            label: t('Ekonomi', 'Economy'),
                            sub: t('Laut / Darat Hemat', 'Sea / Economy Land'),
                          },
                        ]).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPriority(opt.id)}
                            className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                              priority === opt.id
                                ? 'border-accent bg-accent-soft text-accent ring-1 ring-accent/30'
                                : 'border-border bg-surface text-ink-secondary hover:border-caramel'
                            }`}
                          >
                            <p className="text-xs font-bold">{opt.label}</p>
                            <p className="text-[10px] opacity-80">{opt.sub}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Cascading Full Shipping Address Form (Country -> Province/State -> City -> District) */}
                  <div className="space-y-2 border-t border-border pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-ink">
                        {t('Alamat Lengkap Pengiriman', 'Full Shipping Address')}
                        <span className="ml-0.5 font-bold text-[#b93222]">*</span>
                      </p>
                      <span className="text-[10px] font-medium text-[#b93222]">
                        <span className="font-bold">*</span> {t('Wajib diisi', 'Required')}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-0.5 block text-[10px] text-ink-secondary">
                          {t('Nama penerima', 'Recipient name')}<span className="ml-0.5 font-bold text-[#b93222]">*</span>
                        </label>
                        <input
                          required
                          placeholder={t('Nama lengkap penerima', 'Recipient full name')}
                          value={address.recipientName}
                          onChange={(e) => setAddress({ ...address, recipientName: e.target.value })}
                          className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] text-ink-secondary">
                          {t('No. telepon / WA', 'Phone / WhatsApp')}<span className="ml-0.5 font-bold text-[#b93222]">*</span>
                        </label>
                        <input
                          required
                          placeholder="+62 812..."
                          value={address.phone}
                          onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                          className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        />
                      </div>

                      {states.length > 0 ? (
                        <select
                          aria-label={t('Provinsi atau Negara Bagian', 'Province or State')}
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
                          <option value="">{t('Pilih Provinsi / State', 'Select Province / State')}</option>
                          {states.map((s) => (
                            <option key={s.id} value={s.name}>{s.name}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          placeholder={t('Provinsi / Negara bagian', 'Province / State')}
                          value={address.province}
                          onChange={(e) => setAddress({ ...address, province: e.target.value, provinceId: '' })}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        />
                      )}

                      {cities.length > 0 ? (
                        <select
                          aria-label={t('Kota atau Kabupaten', 'City or Regency')}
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
                          <option value="">{t('Pilih Kota / Kabupaten', 'Select City')}</option>
                          {cities.map((c) => (
                            <option key={c.id} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          placeholder={t('Kota / Kabupaten', 'City')}
                          value={address.city}
                          onChange={(e) => setAddress({ ...address, city: e.target.value, cityId: '' })}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        />
                      )}

                      {districts.length > 0 && destination.toLowerCase() === 'indonesia' ? (
                        <select
                          aria-label={t('Kecamatan', 'District')}
                          value={address.district}
                          onChange={(e) => {
                            const found = districts.find((d) => d.name === e.target.value);
                            setAddress({ ...address, district: e.target.value, districtId: found?.id || '', village: '' });
                          }}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        >
                          <option value="">{t('Pilih Kecamatan', 'Select District')}</option>
                          {districts.map((d) => (
                            <option key={d.id} value={d.name}>{d.name}</option>
                          ))}
                        </select>
                      ) : (
                        <>
                          <input
                            list="nusa-districts"
                            placeholder={t('Kecamatan / Distrik', 'District / Suburb')}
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
                          aria-label={t('Kelurahan atau Desa', 'Sub-district / Village')}
                          value={address.village}
                          onChange={(e) => setAddress({ ...address, village: e.target.value })}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        >
                          <option value="">{t('Pilih Kelurahan / Desa', 'Select Village / Ward')}</option>
                          {villages.map((v) => (
                            <option key={v.id} value={v.name}>{v.name}</option>
                          ))}
                        </select>
                      )}

                      <div>
                        <label className="mb-0.5 block text-[10px] text-ink-secondary">
                          {t('Kode pos', 'Postal code')}<span className="ml-0.5 font-bold text-[#b93222]">*</span>
                        </label>
                        <input
                          required
                          placeholder="40111"
                          value={address.postalCode}
                          onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                          className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs focus:border-caramel focus:outline-none"
                        />
                      </div>

                      <input
                        placeholder={t('Label alamat (cth: Rumah / Gudang)', 'Address label (e.g. Home / Warehouse)')}
                        value={addrLabel}
                        onChange={(e) => setAddrLabel(e.target.value)}
                        className="col-span-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                      />
                      <div className="col-span-2">
                        <label className="mb-0.5 block text-[10px] text-ink-secondary">
                          {t('Alamat lengkap: nama jalan, nomor gedung/rumah', 'Full street address, building/house no.')}
                          <span className="ml-0.5 font-bold text-[#b93222]">*</span>
                        </label>
                        <input
                          required
                          placeholder={t('Jl. Braga No. 12, RT 02/RW 04', 'Street name, house/building number')}
                          value={address.streetAddress}
                          onChange={(e) => setAddress({ ...address, streetAddress: e.target.value })}
                          className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                        />
                      </div>
                      <input
                        placeholder={t('Detail patokan alamat (lantai, blok, unit, warna pagar)', 'Address landmark (floor, block, unit, gate color)')}
                        value={address.addressDetail}
                        onChange={(e) => setAddress({ ...address, addressDetail: e.target.value })}
                        className="col-span-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                      />
                      {showNewAddrForm && (
                        <div className="col-span-2 space-y-2 rounded-lg border border-border bg-surface p-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="flex items-center gap-1 text-[11px] font-semibold text-ink">
                              <Compass className="h-3.5 w-3.5 text-accent" />
                              {t('Titik Peta OpenStreetMap', 'OpenStreetMap Pin')}
                              <span className="font-bold text-[#b93222]">*</span>
                            </span>
                            <button
                              type="button"
                              disabled={!address.city.trim() || geocodingPin}
                              onClick={() => void locateCartAddressOnMap()}
                              className="inline-flex items-center gap-1 rounded border border-accent/40 bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent hover:bg-[#e5d2b6] disabled:opacity-50"
                            >
                              {geocodingPin ? <Loader2 className="h-3 w-3 animate-spin" /> : <MapPin className="h-3 w-3" />}
                              {t('Sesuaikan Pin', 'Snap Pin')}
                            </button>
                          </div>
                          <OsmMapPicker
                            lat={pinLat}
                            lng={pinLng}
                            zoom={pinZoom}
                            heightClass="h-44"
                            onSelectPosition={(lat, lng) => void verifyCartPinPosition(lat, lng)}
                          />
                          {geocodingPin ? (
                            <p className="text-[10px] text-[#5c3318]">
                              {t('Memverifikasi kesesuaian titik peta...', 'Verifying map pin...')}
                            </p>
                          ) : pinMatch?.valid ? (
                            <p className="flex items-center gap-1 text-[10px] font-medium text-accent">
                              <CheckCircle2 className="h-3 w-3 shrink-0" />
                              <span>
                                {t('Titik OpenStreetMap sesuai', 'OpenStreetMap pin verified')}
                                {pinLat !== null && pinLng !== null ? ` (${pinLat.toFixed(4)}, ${pinLng.toFixed(4)})` : ''}
                              </span>
                            </p>
                          ) : pinMatch && !pinMatch.valid ? (
                            <p className="flex items-start gap-1 text-[10px] font-medium text-[#8a2f22]">
                              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                              <span>{pinMatch.reason}</span>
                            </p>
                          ) : (
                            <p className="text-[10px] text-ink-muted">
                              {t('Pilih kota/kabupaten agar pin peta otomatis mengarah ke lokasi Anda.', 'Select city so the pin automatically snaps to your location.')}
                            </p>
                          )}
                        </div>
                      )}
                      {showNewAddrForm && (
                        <button
                          type="button"
                          disabled={savingAddr || quoteLoading || geocodingPin || pinMatch?.valid === false}
                          onClick={handleSaveNewAddress}
                          className="col-span-2 rounded-lg border border-accent bg-accent-soft py-1.5 text-xs font-semibold text-accent hover:bg-[#e4d0b2] disabled:opacity-50"
                        >
                          {savingAddr
                            ? t('Menyimpan & menghitung...', 'Saving & calculating...')
                            : t('Simpan Alamat & Hitung Rute NusaAI', 'Save Address & Calculate NusaAI Route')}
                        </button>
                      )}
                    </div>
                    {!fullAddressCheck.valid && (
                      <p className="rounded-md border border-[#e7cbc6] bg-[#fdf5f4] px-2.5 py-1.5 text-[11px] text-[#8a2f22]">
                        {t('Wajib dilengkapi agar bisa memesan:', 'Required before ordering:')}{' '}
                        <strong>{fullAddressCheck.missing.join(', ')}</strong>
                      </p>
                    )}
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
                              ? t(
                                  `Pilih Kurir Domestik (${quote.portOptions.length} opsi):`,
                                  `Select Domestic Carrier (${quote.portOptions.length} options):`
                                )
                              : t(
                                  `Pilih Pelabuhan / Bandara Tujuan (${quote.portOptions.length} opsi):`,
                                  `Select Destination Port / Airport (${quote.portOptions.length} options):`
                                )}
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
                                          {opt.portType === 'AIRPORT'
                                            ? t('Udara', 'Air')
                                            : opt.portType === 'LAND_HUB'
                                            ? t('Darat', 'Land')
                                            : t('Laut', 'Sea')}
                                        </span>
                                        {opt.recommended && (
                                          <span className="rounded bg-caramel px-1.5 py-0.5 text-[9px] font-semibold text-roast">
                                            {t('Saran AI', 'AI Pick')}
                                          </span>
                                        )}
                                      </p>
                                      <p className="mt-0.5 text-[10px] text-ink-secondary">
                                        {opt.carrierLabel} · ETA {opt.etaDays} {t('hari', 'days')}
                                        {opt.distanceKm ? ` · ${opt.distanceKm.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} km` : ''}
                                      </p>
                                    </div>
                                    <div className="shrink-0 text-right font-mono tabular-nums">
                                      {destination.trim().toLowerCase() === 'indonesia' ? (
                                        <>
                                          <p className="text-[11px] font-semibold text-ink">
                                            {formatIdr(opt.totalPayableUsd * (quote.fxRateIdr || state?.fx.rate || 16250))}
                                          </p>
                                          <p className="text-[9px] text-ink-muted">
                                            {t('Ongkir', 'Shipping')} {formatIdr((opt.freightUsd + opt.lastMileUsd) * (quote.fxRateIdr || state?.fx.rate || 16250))} · {formatUsd(opt.totalPayableUsd)}
                                          </p>
                                        </>
                                      ) : (
                                        <>
                                          <p className="text-[11px] font-semibold text-ink">{formatUsd(opt.totalPayableUsd)}</p>
                                          <p className="text-[9px] text-ink-muted">
                                            {t('Ongkir', 'Shipping')} {formatUsd(opt.freightUsd + opt.lastMileUsd)}
                                          </p>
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
                            {quote.shippingMode} · ETA {quote.etaDays} {t('hari', 'days')} · {quote.bagCount} {t('karung', 'bags')}
                          </p>
                          <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                            {formatAiEngineLabel(quote.estimationSource, lang === 'en')}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-ink-secondary">
                          {quote.originPort} → {quote.destinationPort}
                          {quote.distanceKm ? ` (${quote.distanceKm.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} km)` : ''}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">{quote.carrierLabel}</p>
                        {quote.rationale && (
                          <p className="mt-1.5 border-t border-border pt-1.5 text-[11px] leading-relaxed text-ink-secondary">
                            {quote.rationale}
                          </p>
                        )}
                      </div>

                      {quote.routeLegs && quote.routeLegs.length > 0 && (
                        <div className="rounded-lg border border-caramel/40 bg-[#fdf8f0] p-2.5 text-[11px]">
                          <p className="font-semibold text-ink">
                            {t('Rute & Moda Pengiriman (Tahap demi Tahap):', 'Step-by-Step Shipping Route & Modes:')}
                          </p>
                          <ol className="mt-2 space-y-1.5 border-l-2 border-caramel/60 pl-2.5">
                            {quote.routeLegs.map((leg) => (
                              <li key={leg.leg} className="leading-snug">
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <span className="font-semibold text-ink">
                                    {leg.leg}. {leg.label}
                                  </span>
                                  <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[9px] text-accent">
                                    {leg.mode} · {leg.estDays}
                                  </span>
                                </div>
                                <p className="text-[10px] text-ink-secondary">
                                  {leg.from} → {leg.to} ({leg.carrier})
                                </p>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      <div className="rounded-lg bg-surface p-2.5 text-[11px]">
                        <p className="font-medium text-ink">
                          {t('Rincian Pajak & Bea Pengiriman:', 'Estimated Taxes & Duties:')}
                        </p>
                        <p className="mt-0.5 text-ink-secondary">{quote.tariffScheme}</p>
                        <p className="mt-1 font-mono text-ink-muted">
                          {t('Est. Bea Masuk:', 'Est. Import Duty:')} {formatUsd(quote.importDutyUsd)} ({quote.importDutyPct}%) · {t('Pajak:', 'Tax/VAT:')} {formatUsd(quote.vatUsd)} ({quote.vatPct}%)
                        </p>
                        {quote.sources && quote.sources.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 border-t border-border pt-1.5">
                            <span className="text-ink-muted">{t('Sumber:', 'Sources:')}</span>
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
                          {t(
                            `Lihat ${quote.steps.length} langkah tool-call agen logistik`,
                            `View ${quote.steps.length} logistics agent tool-call steps`
                          )}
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
                  {/* Claimable Store Vouchers matching sellers in cart */}
                  {(() => {
                    const cartSellerIds = new Set(selectedCartItems.map((i) => i.batch.supplierId));
                    const availVouchers = (state?.vouchers || []).filter(
                      (v) => v.active && v.usedCount < v.maxUses && cartSellerIds.has(v.sellerId)
                    );
                    if (availVouchers.length === 0) return null;
                    return (
                      <div className="flex flex-wrap items-center gap-1.5 pb-1">
                        <span className="text-[10px] font-semibold text-ink-muted">
                          {t('Voucher tersedia:', 'Available vouchers:')}
                        </span>
                        {availVouchers.slice(0, 3).map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setVoucherCode(v.code);
                              setVoucherInfo(null);
                              setVoucherError(null);
                            }}
                            className="rounded border border-dashed border-accent bg-accent-soft/70 px-2 py-0.5 font-mono text-[10px] font-bold text-accent hover:bg-accent-soft"
                          >
                            {v.code} ({v.discountType === 'PERCENT' ? `-${v.discountValue}%` : `-$${v.discountValue}`})
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                  <div className="flex gap-1.5">
                    <input
                      value={voucherCode}
                      onChange={(e) => {
                        setVoucherCode(e.target.value.toUpperCase());
                        setVoucherInfo(null);
                        setVoucherError(null);
                      }}
                      placeholder={t('Kode voucher diskon (jika ada)', 'Discount voucher code (if any)')}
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
                              sellerIds: selectedCartItems.map((i) => i.batch.supplierId),
                              lines: selectedCartItems.map((i) => ({
                                sellerId: i.batch.supplierId,
                                subtotalUsd: Number((i.unitPriceUsd * i.qtyKg).toFixed(2)),
                                qtyKg: i.qtyKg,
                              })),
                            }),
                          });
                          const d = await res.json();
                          if (!res.ok) throw new Error(d.error || t('Voucher tidak valid', 'Invalid voucher'));
                          setVoucherInfo(d);
                        } catch (err) {
                          setVoucherInfo(null);
                          setVoucherError(err instanceof Error ? err.message : t('Voucher tidak valid', 'Invalid voucher'));
                        }
                      }}
                      className="rounded border border-accent bg-accent-soft px-3 py-1.5 text-[11px] font-bold text-accent"
                    >
                      {t('Pakai', 'Apply')}
                    </button>
                  </div>
                  {voucherError && <p className="text-[10px] text-[#9b2c20]">{voucherError}</p>}
                  {voucherInfo && (
                    <p className="text-[10px] font-semibold text-accent">
                      {t(
                        `Voucher ${voucherInfo.code} aktif! Hemat ${formatUsd(voucherInfo.discountUsd)}`,
                        `Voucher ${voucherInfo.code} applied! Save ${formatUsd(voucherInfo.discountUsd)}`
                      )}
                    </p>
                  )}
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-ink-secondary">
                    <span>{t('Subtotal kopi', 'Coffee subtotal')} ({formatKg(totals.totalKg)})</span>
                    <span className="font-mono tabular-nums">{formatUsd(quote?.subtotalCoffeeUsd ?? totals.subtotalUsd)}</span>
                  </div>
                  <div className="flex justify-between text-ink-secondary">
                    <span>{t('Ongkir utama', 'Main freight')} ({quote?.shippingMode || incoterms})</span>
                    <span className="font-mono tabular-nums">{formatUsd(quote?.freightUsd ?? totals.freightUsd)}</span>
                  </div>
                  {quote && (
                    <>
                      <div className="flex justify-between text-ink-secondary">
                        <span>{t('Antar ke alamat akhir (Last-Mile)', 'Last-mile delivery to address')}</span>
                        <span className="font-mono tabular-nums">{formatUsd(quote.lastMileUsd ?? 0)}</span>
                      </div>
                      <div className="flex justify-between text-ink-secondary">
                        <span>{t('Dokumen, Karantina & Handling', 'Docs, Quarantine & Handling')}</span>
                        <span className="font-mono tabular-nums">{formatUsd(quote.exportHandlingUsd)}</span>
                      </div>
                      <div className="flex justify-between text-ink-secondary">
                        <span>{t('Asuransi pengiriman (0.65%)', 'Cargo insurance (0.65%)')}</span>
                        <span className="font-mono tabular-nums">{formatUsd(quote.insuranceUsd)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between pt-2 text-sm font-bold text-ink">
                    <span>{t('Total Tagihan', 'Total Payable')} ({incoterms})</span>
                    <span className="font-mono tabular-nums">
                      {primaryCurrency === 'IDR'
                        ? formatIdr(quote?.totalPayableIdr ?? totals.grandTotalIdr)
                        : formatUsd(quote?.totalPayableUsd ?? totals.grandTotalUsd)}
                    </span>
                  </div>
                  <p className="text-right font-mono text-xs font-semibold text-accent tabular-nums">
                    {primaryCurrency === 'IDR'
                      ? `${formatUsd(quote?.totalPayableUsd ?? totals.grandTotalUsd)}`
                      : `${formatIdr(quote?.totalPayableIdr ?? totals.grandTotalIdr)}`}
                    {quote ? ` · Est. Landed: ${formatUsd(quote.estimatedLandedUsd)} (${formatIdr(quote.estimatedLandedUsd * fxRate)})` : ''}
                  </p>
                </div>

                {quote && !quoteStale && (
                  <div className="mt-3 flex items-center justify-between text-[11px] text-accent">
                    <span>
                      {t(
                        'Tarif sudah siap. Pilih hub di atas jika ingin ganti.',
                        'Quote ready. Pick another port/carrier above if needed.'
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => requestLiveQuote()}
                      className="font-medium underline hover:text-accent-hover"
                    >
                      {t('Hitung ulang', 'Recalculate')}
                    </button>
                  </div>
                )}

                <MagneticWrap className="mt-2.5 w-full" strength={0.12}>
                  <button
                    type="button"
                    disabled={
                      busy ||
                      quoteLoading ||
                      selectedCartItems.length === 0 ||
                      (Boolean(quote) && !quoteStale && !fullAddressCheck.valid)
                    }
                    onClick={handlePrimaryDrawerAction}
                    className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all disabled:opacity-50 ${
                      !quote || quoteStale
                        ? 'bg-caramel font-semibold text-roast hover:bg-crema hover:shadow-md'
                        : 'bg-accent text-white hover:bg-accent-hover hover:shadow-md'
                    }`}
                  >
                    <span>
                      {quoteLoading
                        ? t('Menghitung jarak & tarif nyata...', 'Calculating distance & live rates...')
                        : busy
                        ? t('Menjalankan Agen Kepatuhan...', 'Running Compliance Agent...')
                        : !quote || quoteStale
                        ? t('Hitung Ongkir & Cek Rute AI', 'Calculate Shipping & AI Route')
                        : !fullAddressCheck.valid
                        ? t('Lengkapi Alamat Lengkap Dahulu', 'Complete Full Address First')
                        : state?.currentUser
                        ? t('Cocok, Checkout & Jalankan Agen', 'Looks Good — Checkout & Run Agent')
                        : t('Masuk untuk Checkout', 'Sign In to Checkout')}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </MagneticWrap>
              </div>
            )}
          </div>
        </div>
      )}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-caramel bg-roast px-4 py-2.5 text-xs font-medium text-[#fffdf8] shadow-xl">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => {
              setToast(null);
              setCartOpen(true);
            }}
            className="rounded-md bg-caramel px-2.5 py-1 text-[11px] font-bold text-roast hover:bg-crema"
          >
            {t('Lihat Keranjang', 'View Cart')}
          </button>
        </div>
      )}
      <BackToTopButton />
    </div>
  );
}
