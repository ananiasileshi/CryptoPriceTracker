'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { WatchlistItem } from '@/types/crypto';

interface WatchlistContextType {
  watchlist: WatchlistItem[];
  addToWatchlist: (item: WatchlistItem) => void;
  removeFromWatchlist: (id: string) => void;
  isInWatchlist: (id: string) => boolean;
  clearWatchlist: () => void;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);

  useEffect(() => {
    const storedWatchlist = localStorage.getItem('crypto-watchlist');
    if (storedWatchlist) {
      try {
        setWatchlist(JSON.parse(storedWatchlist));
      } catch (error) {
        console.error('Error parsing watchlist from localStorage:', error);
        localStorage.removeItem('crypto-watchlist');
      }
    }
  }, []);

  useEffect(() => {
    if (watchlist.length > 0) {
      localStorage.setItem('crypto-watchlist', JSON.stringify(watchlist));
    } else {
      localStorage.removeItem('crypto-watchlist');
    }
  }, [watchlist]);

  const addToWatchlist = (item: WatchlistItem) => {
    setWatchlist(prev => {
      if (prev.some(watchItem => watchItem.id === item.id)) {
        return prev;
      }
      return [...prev, { ...item, added_at: new Date().toISOString() }];
    });
  };

  const removeFromWatchlist = (id: string) => {
    setWatchlist(prev => prev.filter(item => item.id !== id));
  };

  const isInWatchlist = (id: string) => {
    return watchlist.some(item => item.id === id);
  };

  const clearWatchlist = () => {
    setWatchlist([]);
    localStorage.removeItem('crypto-watchlist');
  };

  return (
    <WatchlistContext.Provider value={{
      watchlist,
      addToWatchlist,
      removeFromWatchlist,
      isInWatchlist,
      clearWatchlist
    }}>
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const context = useContext(WatchlistContext);
  if (context === undefined) {
    throw new Error('useWatchlist must be used within a WatchlistProvider');
  }
  return context;
}
