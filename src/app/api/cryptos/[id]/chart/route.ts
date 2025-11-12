import { NextRequest, NextResponse } from 'next/server';
import { MarketChartResponse } from '@/types/crypto';

const BASE_URL = 'https://api.coingecko.com/api/v3';
const MIN_REFRESH_MS = 30_000;
const MAX_ATTEMPTS = 3;

type CacheKey = `${string}:${number}`;

type CacheEntry<T> = {
  data: T;
  timestamp: number;
};

const chartCache = new Map<CacheKey, CacheEntry<MarketChartResponse>>();

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchMarketChart(id: string, days: number): Promise<MarketChartResponse> {
  let lastError: unknown;
  const endpoint = `${BASE_URL}/coins/${id}/market_chart?vs_currency=usd&days=${days}&interval=${days <= 1 ? 'hourly' : 'daily'}`;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const response = await fetch(endpoint, {
      headers: {
        accept: 'application/json',
        'user-agent': 'CryptoTracker/1.0 (https://localhost)'
      },
      next: { revalidate: 0 },
      cache: 'no-store',
    });

    if (response.ok) {
      return response.json();
    }

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      const retryAfterSeconds = retryAfter ? Number.parseInt(retryAfter, 10) : NaN;
      const backoffMs = Number.isFinite(retryAfterSeconds)
        ? retryAfterSeconds * 1000
        : 1000 * (attempt + 1) * (attempt + 1);
      lastError = new Error(`CoinGecko rate limit hit (attempt ${attempt + 1})`);
      await delay(backoffMs);
      continue;
    }

    if (response.status >= 500 && response.status < 600 && attempt < MAX_ATTEMPTS - 1) {
      lastError = new Error(`CoinGecko temporary error: ${response.status}`);
      await delay(500 * (attempt + 1));
      continue;
    }

    const errorText = await response.text().catch(() => '');
    lastError = new Error(`CoinGecko error: ${response.status} ${response.statusText} ${errorText}`);
    break;
  }

  throw lastError ?? new Error('CoinGecko request failed');
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const normalizedId = id?.toLowerCase();

  if (!normalizedId) {
    return NextResponse.json({ message: 'Crypto id is required' }, { status: 400 });
  }

  const daysParam = request.nextUrl.searchParams.get('days');
  const parsedDays = Number.parseInt(daysParam ?? '7', 10);
  const normalizedDays = Number.isFinite(parsedDays) && parsedDays > 0 ? Math.min(parsedDays, 90) : 7;

  const cacheKey: CacheKey = `${normalizedId}:${normalizedDays}`;
  const cached = chartCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < MIN_REFRESH_MS) {
    return NextResponse.json(cached.data, { headers: { 'X-Cache': 'HIT' } });
  }

  try {
    const data = await fetchMarketChart(normalizedId, normalizedDays);
    chartCache.set(cacheKey, { data, timestamp: Date.now() });

    return NextResponse.json(data, {
      headers: { 'X-Cache': cached ? 'STALE-REFRESH' : 'MISS' },
    });
  } catch (err) {
    console.error('Failed to fetch market chart for', normalizedId, err);
    
    // If we have stale data, return it instead of failing
    if (cached) {
      return NextResponse.json(cached.data, { 
        headers: { 'X-Cache': 'STALE-ERROR-FALLBACK' },
        status: 200 
      });
    }
    
    return NextResponse.json(
      { message: 'Failed to fetch market chart data. Please try again.' },
      { status: 500 }
    );
  }
}
