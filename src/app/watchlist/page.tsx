'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { WatchlistItem } from '@/types/crypto';
import { useWatchlist } from '@/contexts/WatchlistContext';
import { CryptoCard } from '@/components/CryptoCard';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Star, ArrowLeft, Trash2 } from 'lucide-react';

export default function WatchlistPage() {
  const router = useRouter();
  const { watchlist, removeFromWatchlist, clearWatchlist } = useWatchlist();
  const [isClearing, setIsClearing] = useState(false);

  const handleCoinClick = (coin: WatchlistItem) => {
    router.push(`/coin/${coin.id}`);
  };

  const handleRemoveFromWatchlist = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    removeFromWatchlist(id);
  };

  const handleClearWatchlist = async () => {
    setIsClearing(true);
    await new Promise(resolve => setTimeout(resolve, 300));
    clearWatchlist();
    setIsClearing(false);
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

  if (watchlist.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between py-3 sm:py-0 sm:h-16">
              <div className="flex items-center space-x-3 sm:space-x-4">
                <button
                  onClick={() => router.back()}
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span className="hidden sm:inline">Back</span>
                </button>
                
                <div className="flex items-center space-x-2 sm:space-x-3">
                  <Star className="w-5 sm:w-6 h-5 sm:h-6 text-yellow-500 fill-current" />
                  <h1 className="text-lg sm:text-xl font-bold text-gray-900">My Watchlist</h1>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
          <div className="text-center py-12 sm:py-16">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Star className="w-8 h-8 text-gray-400" />
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">
              Your watchlist is empty
            </h2>
            <p className="text-sm sm:text-base text-gray-500 mb-6">
              Start adding cryptocurrencies to track their performance
            </p>
            <button
              onClick={() => router.push('/')}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors text-sm sm:text-base"
            >
              Browse Cryptocurrencies
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between py-3 sm:py-0 sm:h-16 gap-3 sm:gap-0">
            <div className="flex items-center space-x-3 sm:space-x-4 w-full sm:w-auto">
              <button
                onClick={() => router.back()}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors flex-shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="hidden sm:inline">Back</span>
              </button>
              
              <div className="flex items-center space-x-2 sm:space-x-3">
                <Star className="w-5 sm:w-6 h-5 sm:h-6 text-yellow-500 fill-current" />
                <h1 className="text-lg sm:text-xl font-bold text-gray-900">My Watchlist</h1>
                <span className="text-xs sm:text-sm text-gray-500">
                  ({watchlist.length} {watchlist.length === 1 ? 'coin' : 'coins'})
                </span>
              </div>
            </div>
            
            <button
              onClick={handleClearWatchlist}
              disabled={isClearing}
              className="flex items-center justify-center space-x-2 px-3 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
            >
              {isClearing ? (
                <LoadingSpinner size="sm" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              <span className="text-xs sm:text-sm">Clear All</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {watchlist.map((coin) => {
            const isPositive = coin.price_change_percentage_24h >= 0;
            
            return (
              <div
                key={coin.id}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => handleCoinClick(coin)}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <img 
                      src={coin.image} 
                      alt={coin.name}
                      className="w-8 h-8 rounded-full flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">{coin.name}</h3>
                      <p className="text-sm text-gray-500 uppercase">{coin.symbol}</p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => handleRemoveFromWatchlist(e, coin.id)}
                    className="p-2 rounded-full hover:bg-red-50 transition-colors flex-shrink-0"
                    aria-label="Remove from watchlist"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-gray-900">
                      {formatPrice(coin.current_price)}
                    </span>
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                      isPositive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {isPositive ? '+' : ''}{coin.price_change_percentage_24h.toFixed(2)}%
                    </div>
                  </div>

                  <div className="text-xs text-gray-500">
                    Added {new Date(coin.added_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
