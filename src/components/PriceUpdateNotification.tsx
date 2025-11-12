import React from 'react';
import { TrendingUp } from 'lucide-react';

interface PriceUpdateNotificationProps {
  show: boolean;
}

export function PriceUpdateNotification({ show }: PriceUpdateNotificationProps) {
  if (!show) return null;

  return (
    <div className="fixed top-20 right-4 z-50 animate-in slide-in-from-top duration-300">
      <div className="bg-green-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2">
        <TrendingUp className="w-5 h-5" />
        <span className="font-medium">Prices updated!</span>
      </div>
    </div>
  );
}
