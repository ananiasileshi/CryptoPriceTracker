'use client';

import React from 'react';
import { CryptoData } from '@/types/crypto';
import { useWatchlist } from '@/contexts/WatchlistContext';
import { Star, StarOff, TrendingUp, TrendingDown } from 'lucide-react';

type PriceChangeDirection = 'up' | 'down' | null;

interface CryptoCardProps {
  crypto: CryptoData;
  onClick?: () => void;
  priceChanges?: Record<string, PriceChangeDirection>;
}

export function CryptoCard({ crypto, onClick, priceChanges }: CryptoCardProps) {
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlist();
  
  const isPositive = crypto.price_change_percentage_24h >= 0;
  const inWatchlist = isInWatchlist(crypto.id);
  const liveDirection = priceChanges?.[crypto.id] ?? null;

  const handleWatchlistToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    
    const watchlistItem = {
      id: crypto.id,
      symbol: crypto.symbol,
      name: crypto.name,
      image: crypto.image,
      current_price: crypto.current_price,
      price_change_percentage_24h: crypto.price_change_percentage_24h,
      added_at: new Date().toISOString()
    };

    if (inWatchlist) {
      removeFromWatchlist(crypto.id);
    } else {
      addToWatchlist(watchlistItem);
    }
  };

  const formatPrice = (price: number) => {
    if (price >= 1) {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(price);
    } else {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 6
      }).format(price);
    }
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

  const MiniSparkline = ({ prices }: { prices: number[] }) => {
    if (!prices || prices.length < 2) return null;
    
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min || 1;
    
    const points = prices.map((price, index) => {
      const x = (index / (prices.length - 1)) * 100;
      const y = 100 - ((price - min) / range) * 100;
      return `${x},${y}`;
    }).join(' ');

    return (
      <div className="flex items-center justify-center pt-2 w-full overflow-hidden">
        <svg width="100%" height="20" viewBox="0 0 60 20" preserveAspectRatio="xMidYMid meet" className="overflow-hidden">
          <polyline
            points={points}
            fill="none"
            stroke={isPositive ? '#10b981' : '#ef4444'}
            strokeWidth="1.5"
          />
        </svg>
      </div>
    );
  };

  return (
    <div 
      className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-all duration-300 cursor-pointer ${
        liveDirection === 'up'
          ? 'ring-2 ring-green-300'
          : liveDirection === 'down'
            ? 'ring-2 ring-red-300'
            : ''
      }`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-3">
          <img 
            src={crypto.image} 
            alt={crypto.name}
            className="w-8 h-8 rounded-full"
          />
          <div>
            <h3 className="font-semibold text-gray-900">{crypto.name}</h3>
            <p className="text-sm text-gray-500 uppercase">{crypto.symbol}</p>
          </div>
        </div>
        <button
          onClick={handleWatchlistToggle}
          className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          aria-label={inWatchlist ? "Remove from watchlist" : "Add to watchlist"}
        >
          {inWatchlist ? (
            <Star className="w-5 h-5 text-yellow-500 fill-current" />
          ) : (
            <StarOff className="w-5 h-5 text-gray-400" />
          )}
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className={`text-2xl font-bold transition-all duration-300 ${
            liveDirection === 'up'
              ? 'text-green-600'
              : liveDirection === 'down'
                ? 'text-red-600'
                : 'text-gray-900'
          }`}>
            {formatPrice(crypto.current_price)}
          </span>
          <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-sm ${
            isPositive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}>
            {isPositive ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            <span>
              {isPositive ? '+' : ''}{crypto.price_change_percentage_24h.toFixed(2)}%
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>MCap: {formatMarketCap(crypto.market_cap)}</span>
          <span>Rank #{crypto.market_cap_rank}</span>
        </div>

        {crypto.sparkline_in_7d?.price && (
          <div className="flex items-center justify-center pt-2">
            <MiniSparkline prices={crypto.sparkline_in_7d.price} />
          </div>
        )}
      </div>
    </div>
  );
}
