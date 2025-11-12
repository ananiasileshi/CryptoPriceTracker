'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { CryptoData } from '@/types/crypto';
import { coinGeckoAPI } from '@/services/coingecko';
import { CryptoCard } from '@/components/CryptoCard';
import { CryptoTable } from '@/components/CryptoTable';
import { SearchBar } from '@/components/SearchBar';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorMessage } from '@/components/ErrorMessage';
import { PriceUpdateNotification } from '@/components/PriceUpdateNotification';
import { Star, Grid, List, RefreshCw } from 'lucide-react';

const REFRESH_INTERVAL_MS = 5000;
const CACHE_KEY = 'crypto-tracker:top-cryptos';
const CACHE_DURATION_MS = 180_000;

type PriceChangeDirection = 'up' | 'down' | null;

export default function Home() {
  const [cryptos, setCryptos] = useState<CryptoData[]>([]);
  const [filteredCryptos, setFilteredCryptos] = useState<CryptoData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pricesUpdated, setPricesUpdated] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [priceChanges, setPriceChanges] = useState<Record<string, PriceChangeDirection>>({});
  const router = useRouter();
  const priceMapRef = useRef<Record<string, number>>({});
  const priceResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitializedRef = useRef(false);
  const jitterIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const filterByQuery = (data: CryptoData[], query: string) => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return data;

    return data.filter((crypto) =>
      crypto.name.toLowerCase().includes(normalized) ||
      crypto.symbol.toLowerCase().includes(normalized)
    );
  };

  const applyVisualJitter = () => {
    setCryptos((prev) => {
      if (!prev.length) return prev;
      const next = [...prev];
      const changes: Record<string, PriceChangeDirection> = {};
      let hasChange = false;

      next.forEach((item) => {
        const previousPrice = priceMapRef.current[item.id];
        if (typeof previousPrice !== 'number') return;

        const jitter = (Math.random() - 0.5) * previousPrice * 0.0001;
        const displayPrice = Number((previousPrice + jitter).toFixed(6));
        const direction: PriceChangeDirection = displayPrice > previousPrice ? 'up' : displayPrice < previousPrice ? 'down' : null;

        if (direction) {
          changes[item.id] = direction;
          hasChange = true;
          item.current_price = displayPrice;
          priceMapRef.current[item.id] = displayPrice;
        }
      });

      if (hasChange) {
        setPriceChanges(changes);
        if (priceResetTimeoutRef.current) {
          clearTimeout(priceResetTimeoutRef.current);
        }
        priceResetTimeoutRef.current = setTimeout(() => {
          setPriceChanges({});
          priceResetTimeoutRef.current = null;
        }, 2000);
      }

      return next;
    });
  };

  useEffect(() => {
    const hydrateFromCache = () => {
      try {
        const cachedValue = localStorage.getItem(CACHE_KEY);
        if (!cachedValue) return false;

        const parsed = JSON.parse(cachedValue) as {
          data: CryptoData[];
          timestamp: number;
        };

        if (!Array.isArray(parsed.data) || typeof parsed.timestamp !== 'number') {
          return false;
        }

        const isExpired = Date.now() - parsed.timestamp > CACHE_DURATION_MS;
        if (isExpired) {
          localStorage.removeItem(CACHE_KEY);
          return false;
        }

        setCryptos(parsed.data);
        setFilteredCryptos(filterByQuery(parsed.data, searchQuery));
        setLastUpdated(new Date(parsed.timestamp));
        setIsLoading(false);
        priceMapRef.current = parsed.data.reduce<Record<string, number>>((acc, item) => {
          acc[item.id] = item.current_price;
          return acc;
        }, {});
        return true;
      } catch (cacheError) {
        console.warn('Failed to read cached crypto data', cacheError);
        return false;
      }
    };

    const hadWarmCache = hydrateFromCache();
    fetchCryptos(hadWarmCache);
    isInitializedRef.current = true;
    
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchCryptos(true);
      }
    }, REFRESH_INTERVAL_MS);

    jitterIntervalRef.current = setInterval(() => {
      if (document.visibilityState === 'visible') {
        applyVisualJitter();
      }
    }, 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchCryptos(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Prefetch top coin detail pages for instant navigation
    const prefetchDetailPages = () => {
      const topIds = cryptos.slice(0, 10).map(c => c.id);
      topIds.forEach(id => router.prefetch(`/coin/${id}`));
    };
    prefetchDetailPages();

    return () => {
      clearInterval(interval);
      if (jitterIntervalRef.current) {
        clearInterval(jitterIntervalRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (priceResetTimeoutRef.current) {
        clearTimeout(priceResetTimeoutRef.current);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prefetch when cryptos change
  useEffect(() => {
    if (cryptos.length > 0) {
      const topIds = cryptos.slice(0, 10).map(c => c.id);
      topIds.forEach(id => router.prefetch(`/coin/${id}`));
    }
  }, [cryptos, router]);

  const fetchCryptos = async (isBackgroundRefresh = false) => {
    try {
      if (isBackgroundRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);
      const data = await coinGeckoAPI.getTopCryptocurrencies(20);
      const nextPriceMap: Record<string, number> = {};

      data.forEach((item) => {
        nextPriceMap[item.id] = item.current_price;
      });

      priceMapRef.current = nextPriceMap;

      setCryptos(data);
      setFilteredCryptos(filterByQuery(data, searchQuery));
      setLastUpdated(new Date());

      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ data, timestamp: Date.now() })
        );
      } catch (storageError) {
        console.warn('Failed to cache crypto data', storageError);
      }
      
      if (isBackgroundRefresh) {
        setPricesUpdated(true);
        setTimeout(() => setPricesUpdated(false), 2000);
      }
    } catch (err) {
      if (!isInitializedRef.current) {
        setError('Failed to fetch cryptocurrency data. Please try again.');
      }
      console.error('Error fetching cryptos:', err);
    } finally {
      if (!isBackgroundRefresh) {
        setIsLoading(false);
      }
      setIsRefreshing(false);
    }
  };

  const handleManualRefresh = () => {
    fetchCryptos(true);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setFilteredCryptos(filterByQuery(cryptos, query));
  };

  const handleCoinSelect = (crypto: CryptoData) => {
    router.prefetch(`/coin/${crypto.id}`);
    router.push(`/coin/${crypto.id}`);
  };

  const handleSearchResultClick = (crypto: CryptoData) => {
    router.prefetch(`/coin/${crypto.id}`);
    router.push(`/coin/${crypto.id}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between py-4 sm:py-0 sm:h-16 gap-3 sm:gap-0">
            <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-start">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">₿</span>
                </div>
                <h1 className="text-lg sm:text-xl font-bold text-gray-900">
                  Crypto Price Tracker
                </h1>
              </div>
              
              <div className="flex items-center space-x-2 sm:hidden">
                <button
                  onClick={() => router.push('/watchlist')}
                  className="p-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  aria-label="Watchlist"
                >
                  <Star className="w-5 h-5" />
                </button>
                
                <div className="flex items-center bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('table')}
                    className={`p-2 rounded-md transition-colors ${
                      viewMode === 'table' 
                        ? 'bg-white text-blue-600 shadow-sm' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                    aria-label="Table view"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-md transition-colors ${
                      viewMode === 'grid' 
                        ? 'bg-white text-blue-600 shadow-sm' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                    aria-label="Grid view"
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 sm:space-x-4 w-full sm:w-auto">
              <div className="flex-1 sm:flex-initial">
                <SearchBar 
                  onSearch={handleSearch}
                  onCoinSelect={handleSearchResultClick}
                />
              </div>
              
              <button
                onClick={() => router.push('/watchlist')}
                className="hidden sm:flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                <Star className="w-4 h-4" />
                <span>Watchlist</span>
              </button>
              
              <div className="hidden sm:flex items-center bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-2 rounded-md transition-colors ${
                    viewMode === 'table' 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  aria-label="Table view"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-md transition-colors ${
                    viewMode === 'grid' 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  aria-label="Grid view"
                >
                  <Grid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Top Cryptocurrencies
                </h2>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-green-100 rounded-full">
                  <div className={`w-2 h-2 rounded-full bg-green-500 ${pricesUpdated ? 'animate-ping' : 'animate-pulse'}`}></div>
                  <span className="text-xs font-medium text-green-700">LIVE</span>
                </div>
              </div>
              {lastUpdated && (
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  Last updated: {lastUpdated.toLocaleTimeString()}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
                title="Refresh prices"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <p className="text-sm text-gray-500">
                {filteredCryptos.length} of {cryptos.length} assets
              </p>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : error ? (
          <ErrorMessage 
            message={error} 
            onRetry={fetchCryptos}
          />
        ) : filteredCryptos.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No cryptocurrencies found matching your search.</p>
          </div>
        ) : (
          <>
            {viewMode === 'table' ? (
              <CryptoTable 
                cryptos={filteredCryptos}
                onRowClick={handleCoinSelect}
                priceChanges={priceChanges}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredCryptos.map((crypto) => (
                  <CryptoCard
                    key={crypto.id}
                    crypto={crypto}
                    priceChanges={priceChanges}
                    onClick={() => handleCoinSelect(crypto)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
