'use client';

import React from 'react';
import { CryptoData } from '@/types/crypto';
import { useWatchlist } from '@/contexts/WatchlistContext';
import { Star, StarOff, TrendingUp, TrendingDown } from 'lucide-react';

type PriceChangeDirection = 'up' | 'down' | null;

interface CryptoTableProps {
  cryptos: CryptoData[];
  onRowClick?: (crypto: CryptoData) => void;
  priceChanges?: Record<string, PriceChangeDirection>;
}

export function CryptoTable({ cryptos, onRowClick, priceChanges }: CryptoTableProps) {
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlist();

  const handleWatchlistToggle = (e: React.MouseEvent, crypto: CryptoData) => {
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

    if (isInWatchlist(crypto.id)) {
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

  const formatVolume = (volume: number) => {
    if (volume >= 1e9) {
      return `$${(volume / 1e9).toFixed(2)}B`;
    } else if (volume >= 1e6) {
      return `$${(volume / 1e6).toFixed(2)}M`;
    } else {
      return `$${volume.toLocaleString()}`;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                #
              </th>
              <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name
              </th>
              <th className="px-3 sm:px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Price
              </th>
              <th className="px-3 sm:px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                24h %
              </th>
              <th className="hidden md:table-cell px-3 sm:px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Market Cap
              </th>
              <th className="hidden lg:table-cell px-3 sm:px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Volume (24h)
              </th>
              <th className="px-3 sm:px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                <Star className="w-4 h-4 mx-auto" />
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {cryptos.map((crypto) => {
              const isPositive = crypto.price_change_percentage_24h >= 0;
              const inWatchlist = isInWatchlist(crypto.id);
              const liveDirection = priceChanges?.[crypto.id] ?? null;

              const rowHighlightClass = liveDirection === 'up'
                ? 'bg-green-50 hover:bg-green-100'
                : liveDirection === 'down'
                  ? 'bg-red-50 hover:bg-red-100'
                  : 'hover:bg-gray-50';

              const priceHighlightClass = liveDirection === 'up'
                ? 'text-green-600'
                : liveDirection === 'down'
                  ? 'text-red-600'
                  : 'text-gray-900';

              return (
                <tr
                  key={crypto.id}
                  className={`cursor-pointer transition-all duration-300 ${rowHighlightClass}`}
                  onClick={() => onRowClick?.(crypto)}
                >
                  <td className="px-3 sm:px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                    {crypto.market_cap_rank}
                  </td>
                  <td className="px-3 sm:px-4 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <img
                        src={crypto.image}
                        alt={crypto.name}
                        className="w-6 h-6 rounded-full mr-2 sm:mr-3 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate max-w-[120px] sm:max-w-none">
                          {crypto.name}
                        </div>
                        <div className="text-xs sm:text-sm text-gray-500 uppercase">
                          {crypto.symbol}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className={`px-3 sm:px-4 py-4 whitespace-nowrap text-sm text-right transition-colors duration-300 ${priceHighlightClass}`}>
                    {formatPrice(crypto.current_price)}
                  </td>
                  <td className="px-3 sm:px-4 py-4 whitespace-nowrap text-right">
                    <div className={`flex items-center justify-end space-x-1 ${
                      isPositive ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {isPositive ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      )}
                      <span className="text-xs sm:text-sm font-medium">
                        {isPositive ? '+' : ''}{crypto.price_change_percentage_24h.toFixed(2)}%
                      </span>
                    </div>
                  </td>
                  <td className="hidden md:table-cell px-3 sm:px-4 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                    {formatMarketCap(crypto.market_cap)}
                  </td>
                  <td className="hidden lg:table-cell px-3 sm:px-4 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                    {formatVolume(crypto.total_volume)}
                  </td>
                  <td className="px-3 sm:px-4 py-4 whitespace-nowrap text-center">
                    <button
                      onClick={(e) => handleWatchlistToggle(e, crypto)}
                      className="p-1 rounded-full hover:bg-gray-100 transition-colors"
                      aria-label={inWatchlist ? "Remove from watchlist" : "Add to watchlist"}
                    >
                      {inWatchlist ? (
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      ) : (
                        <StarOff className="w-4 h-4 text-gray-400" />
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
