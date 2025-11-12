import { NextResponse } from 'next/server';
import { CryptoData } from '@/types/crypto';

const BASE_URL = 'https://api.coingecko.com/api/v3';
const MIN_REFRESH_MS = 1000;
const MAX_ATTEMPTS = 3;

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type CacheEntry<T> = {
  data: T;
  timestamp: number;
};

const topCryptoCache = new Map<number, CacheEntry<CryptoData[]>>();

async function fetchTopCryptocurrencies(limit: number): Promise<CryptoData[]> {
  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const response = await fetch(
      `${BASE_URL}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=true&price_change_percentage=24h`,
      {
        headers: {
          accept: 'application/json',
          'user-agent': 'CryptoTracker/1.0 (https://localhost)'
        },
        next: { revalidate: 0 },
        cache: 'no-store',
      },
    );

    if (response.ok) {
      return response.json();
    }

    if (response.status === 429) {
      const retryAfterHeader = response.headers.get('Retry-After');
      const retryAfterSeconds = retryAfterHeader ? Number.parseInt(retryAfterHeader, 10) : NaN;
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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = Number.parseInt(searchParams.get('limit') ?? '20', 10);
  const normalizedLimit = Number.isFinite(limit) && limit > 0 ? Math.min(limit, 250) : 20;
  const cached = topCryptoCache.get(normalizedLimit);

  if (cached && Date.now() - cached.timestamp < MIN_REFRESH_MS) {
    return NextResponse.json(cached.data, {
      headers: { 'X-Cache': 'HIT' },
    });
  }

  try {
    const data = await fetchTopCryptocurrencies(normalizedLimit);
    topCryptoCache.set(normalizedLimit, { data, timestamp: Date.now() });

    return NextResponse.json(data, {
      headers: { 'X-Cache': cached ? 'STALE-REFRESH' : 'MISS' },
    });
  } catch (error) {
    console.error('Failed to fetch top cryptocurrencies:', error);

    if (cached) {
      return NextResponse.json(cached.data, {
        headers: { 'X-Cache': 'ERROR-STALE' },
      });
    }

    return NextResponse.json(
      { message: 'Unable to fetch cryptocurrency data at this time.' },
      { status: 502 },
    );
  }
}
