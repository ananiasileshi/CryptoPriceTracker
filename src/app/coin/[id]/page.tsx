'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { CryptoDetail, MarketChartResponse, Timeframe } from '@/types/crypto';
import { coinGeckoAPI } from '@/services/coingecko';
import { PriceChart } from '@/components/PriceChart';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorMessage } from '@/components/ErrorMessage';
import { ArrowLeft, TrendingUp, TrendingDown, Star, StarOff, RefreshCw } from 'lucide-react';
import { useWatchlist } from '@/contexts/WatchlistContext';

const REFRESH_INTERVAL_MS = 5000;
const JITTER_INTERVAL_MS = 1000;
const CACHE_KEY_PREFIX = 'crypto-tracker:coin:';
const CACHE_DURATION_MS = 30_000;

type PriceChangeDirection = 'up' | 'down' | null;

export default function CoinDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlist();
  
  const [crypto, setCrypto] = useState<CryptoDetail | null>(null);
  const [chartData, setChartData] = useState<MarketChartResponse | null>(null);
  const [timeframe, setTimeframe] = useState<Timeframe>('7D');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [priceChanges, setPriceChanges] = useState<Record<string, PriceChangeDirection>>({});
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const priceMapRef = useRef<Record<string, number>>({});
  const priceResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jitterIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isInitializedRef = useRef(false);

  const applyVisualJitter = () => {
    setCrypto((prev) => {
      if (!prev) return prev;
      const next = { ...prev };
      const changes: Record<string, PriceChangeDirection> = {};
      let hasChange = false;

      const usdPrice = next.market_data.current_price.usd;
      const previousPrice = priceMapRef.current.usd;

      if (typeof previousPrice === 'number') {
        const jitter = (Math.random() - 0.5) * previousPrice * 0.0001;
        const displayPrice = Number((previousPrice + jitter).toFixed(6));
        const direction: PriceChangeDirection = displayPrice > previousPrice ? 'up' : displayPrice < previousPrice ? 'down' : null;

        if (direction) {
          changes.usd = direction;
          hasChange = true;
          next.market_data.current_price.usd = displayPrice;
          priceMapRef.current.usd = displayPrice;
        }
      }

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
    if (params.id) {
      fetchCoinData(params.id as string);
      fetchChartData(params.id as string, timeframe);
      isInitializedRef.current = true;
      
      const interval = setInterval(() => {
        if (document.visibilityState === 'visible') {
          fetchCoinData(params.id as string, true);
        }
      }, REFRESH_INTERVAL_MS);

      jitterIntervalRef.current = setInterval(() => {
        if (document.visibilityState === 'visible') {
          applyVisualJitter();
        }
      }, JITTER_INTERVAL_MS);

      const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          fetchCoinData(params.id as string, true);
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);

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
    }
  }, [params.id]);

  useEffect(() => {
    if (params.id) {
      fetchChartData(params.id as string, timeframe);
    }
  }, [timeframe, params.id]);

  const fetchCoinData = async (id: string, isBackgroundRefresh = false) => {
    try {
      const cacheKey = `${CACHE_KEY_PREFIX}${id}`;
      
      // Try to read from cache first (even on background refresh to show something instantly)
      try {
        const cachedValue = localStorage.getItem(cacheKey);
        if (cachedValue) {
          const parsed = JSON.parse(cachedValue) as {
            data: CryptoDetail;
            timestamp: number;
          };

          if (
            parsed.data &&
            typeof parsed.timestamp === 'number' &&
            Date.now() - parsed.timestamp <= CACHE_DURATION_MS
          ) {
            setCrypto(parsed.data);
            setLastUpdated(new Date(parsed.timestamp));
            priceMapRef.current.usd = parsed.data.market_data.current_price.usd;
            if (!isBackgroundRefresh) {
              setIsLoading(false);
            }
          }
        }
      } catch (cacheError) {
        console.warn('Failed to read cached coin data', cacheError);
      }

      if (!isBackgroundRefresh) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);
      const data = await coinGeckoAPI.getCryptocurrencyById(id);
      setCrypto(data);
      setLastUpdated(new Date());
      
      priceMapRef.current.usd = data.market_data.current_price.usd;

      // Cache the fresh data
      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({ data, timestamp: Date.now() })
        );
      } catch (storageError) {
        console.warn('Failed to cache coin data', storageError);
      }
    } catch (err) {
      if (!isInitializedRef.current) {
        setError('Failed to fetch cryptocurrency details. Please try again.');
      }
      console.error('Error fetching coin data:', err);
    } finally {
      if (!isBackgroundRefresh) {
        setIsLoading(false);
      }
      setIsRefreshing(false);
    }
  };

  const fetchChartData = async (id: string, tf: Timeframe) => {
    try {
      const days = tf === '1D' ? 1 : tf === '7D' ? 7 : 30;
      const data = await coinGeckoAPI.getMarketChart(id, days);
      setChartData(data);
    } catch (err) {
      console.error('Error fetching chart data:', err);
    }
  };

  const handleBack = () => {
    router.prefetch('/');
    router.back();
  };

  const handleWatchlistToggle = () => {
    if (!crypto) return;

    const watchlistItem = {
      id: crypto.id,
      symbol: crypto.symbol,
      name: crypto.name,
      image: crypto.image,
      current_price: crypto.market_data.current_price.usd,
      price_change_percentage_24h: crypto.market_data.price_change_percentage_24h_in_currency.usd,
      added_at: new Date().toISOString()
    };

    if (isInWatchlist(crypto.id)) {
      removeFromWatchlist(crypto.id);
    } else {
      addToWatchlist(watchlistItem);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: price < 1 ? 6 : 2,
    }).format(price);
  };

  const formatMarketCap = (marketCap: number) => {
    if (marketCap >= 1e12) {
      return `$${(marketCap / 1e12).toFixed(2)}T`;
    } else if (marketCap >= 1e9) {
      return `$${(marketCap / 1e9).toFixed(2)}B`;
    } else if (marketCap >= 1e6) {
      return `$${(marketCap / 1e6).toFixed(2)}M`;
    } else {
      return `$${marketCap.toLocaleString()}`;
    }
  };

  const formatVolume = (volume: number) => {
    if (volume >= 1e9) {
      return `$${(volume / 1e9).toFixed(2)}B`;
    } else if (volume >= 1e6) {
      return `$${(volume / 1e6).toFixed(2)}M`;
    } else {
      return `$${volume.toLocaleString()}`;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center h-16">
              <div className="animate-pulse bg-gray-200 w-20 h-8 rounded"></div>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="space-y-4">
                <div className="animate-pulse bg-gray-200 h-8 w-48 rounded"></div>
                <div className="animate-pulse bg-gray-200 h-6 w-32 rounded"></div>
                <div className="animate-pulse bg-gray-200 h-64 w-full rounded"></div>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="animate-pulse bg-gray-200 h-64 w-full rounded"></div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="space-y-3">
                  <div className="animate-pulse bg-gray-200 h-4 w-full rounded"></div>
                  <div className="animate-pulse bg-gray-200 h-4 w-3/4 rounded"></div>
                  <div className="animate-pulse bg-gray-200 h-4 w-1/2 rounded"></div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !crypto) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <ErrorMessage 
          message={error || 'Cryptocurrency not found'} 
          onRetry={() => fetchCoinData(params.id as string)}
        />
      </div>
    );
  }

  const currentPrice = crypto.market_data.current_price.usd;
  const priceChange = crypto.market_data.price_change_percentage_24h_in_currency.usd;
  const isPositive = priceChange >= 0;
  const inWatchlist = isInWatchlist(crypto.id);
  const priceDirection = priceChanges.usd;

  return (
    <div className="min-h-screen bg-gray-50">
      {isRefreshing && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Updating prices...</span>
            </div>
          </div>
        </div>
      )}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between py-3 sm:py-0 sm:h-16 gap-3 sm:gap-0">
            <div className="flex items-center space-x-3 sm:space-x-4 w-full sm:w-auto">
              <button
                onClick={handleBack}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors flex-shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="hidden sm:inline">Back</span>
              </button>
              
              <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
                <img 
                  src={crypto.image} 
                  alt={crypto.name}
                  className="w-8 h-8 rounded-full flex-shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-xl font-bold text-gray-900 truncate">{crypto.name}</h1>
                  <p className="text-xs sm:text-sm text-gray-500 uppercase">{crypto.symbol}</p>
                </div>
              </div>
            </div>
            
            <button
              onClick={handleWatchlistToggle}
              className="flex items-center justify-center space-x-2 px-3 sm:px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors w-full sm:w-auto"
            >
              {inWatchlist ? (
                <Star className="w-4 h-4 text-yellow-500 fill-current" />
              ) : (
                <StarOff className="w-4 h-4 text-gray-400" />
              )}
              <span className="text-xs sm:text-sm">{inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <h2 className={`text-2xl sm:text-3xl font-bold transition-all duration-300 ${
                      priceDirection === 'up'
                        ? 'text-green-600'
                        : priceDirection === 'down'
                          ? 'text-red-600'
                          : 'text-gray-900'
                    }`}>
                      {formatPrice(currentPrice)}
                    </h2>
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-green-100 rounded-full">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                      <span className="text-xs font-medium text-green-700">LIVE</span>
                    </div>
                  </div>
                  <div className={`flex items-center space-x-1 ${
                    isPositive ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {isPositive ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                    <span className="text-sm font-medium">
                      {isPositive ? '+' : ''}{priceChange.toFixed(2)}% (24h)
                    </span>
                  </div>
                </div>
                
                <div className="text-left sm:text-right">
                  <p className="text-sm text-gray-500">Rank #{crypto.market_cap_rank}</p>
                  {lastUpdated && (
                    <p className="text-xs text-gray-400 mt-1">
                      Updated: {lastUpdated.toLocaleTimeString()} • Auto-refresh: 5s
                    </p>
                  )}
                </div>
              </div>
            </div>

            {chartData && (
              <PriceChart 
                data={chartData}
                timeframe={timeframe}
                onTimeframeChange={setTimeframe}
              />
            )}

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">About {crypto.name}</h3>
              <div 
                className="text-sm sm:text-base text-gray-600 prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: crypto.description.en }}
              />
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">Market Statistics</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Market Cap</p>
                  <p className="text-lg font-medium text-gray-900">
                    {formatMarketCap(crypto.market_data.market_cap.usd)}
                  </p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-500">24h Volume</p>
                  <p className="text-lg font-medium text-gray-900">
                    {formatVolume(crypto.market_data.total_volume.usd)}
                  </p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-500">Circulating Supply</p>
                  <p className="text-lg font-medium text-gray-900">
                    {crypto.circulating_supply?.toLocaleString() || 'N/A'} {crypto.symbol.toUpperCase()}
                  </p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-500">Total Supply</p>
                  <p className="text-lg font-medium text-gray-900">
                    {crypto.total_supply?.toLocaleString() || 'N/A'} {crypto.symbol.toUpperCase()}
                  </p>
                </div>
                
                {crypto.max_supply && (
                  <div>
                    <p className="text-sm text-gray-500">Max Supply</p>
                    <p className="text-lg font-medium text-gray-900">
                      {crypto.max_supply.toLocaleString()} {crypto.symbol.toUpperCase()}
                    </p>
                  </div>
                )}
                
                <div>
                  <p className="text-sm text-gray-500">All Time High</p>
                  <p className="text-lg font-medium text-gray-900">
                    {formatPrice(crypto.ath)}
                  </p>
                  <p className="text-sm text-gray-500">
                    {crypto.ath_change_percentage ? `${crypto.ath_change_percentage.toFixed(2)}% from ATH` : 'N/A'}
                  </p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-500">All Time Low</p>
                  <p className="text-lg font-medium text-gray-900">
                    {formatPrice(crypto.atl)}
                  </p>
                  <p className="text-sm text-gray-500">
                    {crypto.atl_change_percentage ? `${crypto.atl_change_percentage.toFixed(2)}% from ATL` : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            {crypto.categories.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {crypto.categories.map((category) => (
                    <span 
                      key={category}
                      className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                    >
                      {category}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
