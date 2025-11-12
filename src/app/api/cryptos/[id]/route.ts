import { NextResponse } from 'next/server';
import { CryptoDetail } from '@/types/crypto';

const BASE_URL = 'https://api.coingecko.com/api/v3';
const MIN_REFRESH_MS = 20_000;
const MAX_ATTEMPTS = 3;

type CacheEntry<T> = {
  data: T;
  timestamp: number;
};

const detailCache = new Map<string, CacheEntry<CryptoDetail>>();

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchCryptoDetail(id: string): Promise<CryptoDetail> {
  let lastError: unknown;
  const endpoint = `${BASE_URL}/coins/${id}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`;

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

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const normalizedId = id?.toLowerCase();

  if (!normalizedId) {
    return NextResponse.json({ message: 'Crypto id is required' }, { status: 400 });
  }

  const cached = detailCache.get(normalizedId);
  if (cached && Date.now() - cached.timestamp < MIN_REFRESH_MS) {
    return NextResponse.json(cached.data, { headers: { 'X-Cache': 'HIT' } });
  }

  try {
    const data = await fetchCryptoDetail(normalizedId);
    detailCache.set(normalizedId, { data, timestamp: Date.now() });

    return NextResponse.json(data, {
      headers: { 'X-Cache': cached ? 'STALE-REFRESH' : 'MISS' },
    });
  } catch (error) {
    console.error('Failed to fetch crypto detail:', error);

    if (cached) {
      return NextResponse.json(cached.data, {
        headers: { 'X-Cache': 'ERROR-STALE' },
      });
    }

    return NextResponse.json(
      { message: 'Unable to fetch cryptocurrency details at this time.' },
      { status: 502 },
    );
  }
}
