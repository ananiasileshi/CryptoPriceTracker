import { CryptoData, CryptoDetail, MarketChartResponse } from '@/types/crypto';

const BASE_URL = 'https://api.coingecko.com/api/v3';
const INTERNAL_TOP_ENDPOINT = '/api/cryptos';

export class CoinGeckoAPI {
  private static readonly instance = new CoinGeckoAPI();
  
  private constructor() {}

  static getInstance(): CoinGeckoAPI {
    return CoinGeckoAPI.instance;
  }

  private createRequestInit(): RequestInit {
    const options: RequestInit = {
      headers: {
        accept: 'application/json',
      },
      cache: 'no-store',
    };

    if (typeof window === 'undefined') {
      (options as RequestInit & { next?: { revalidate: number } }).next = { revalidate: 0 };
    }

    return options;
  }

  async getTopCryptocurrencies(limit: number = 20): Promise<CryptoData[]> {
    try {
      const response = await fetch(
        `${INTERNAL_TOP_ENDPOINT}?limit=${limit}`,
        this.createRequestInit()
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching top cryptocurrencies:', error);
      throw error;
    }
  }

  async getCryptocurrencyById(id: string): Promise<CryptoDetail> {
    try {
      const endpoint = typeof window === 'undefined'
        ? `${BASE_URL}/coins/${id}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`
        : `${INTERNAL_TOP_ENDPOINT}/${id}`;

      const response = await fetch(
        endpoint,
        this.createRequestInit()
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching cryptocurrency details:', error);
      throw error;
    }
  }

  async getMarketChart(id: string, days: number = 7): Promise<MarketChartResponse> {
    try {
      const endpoint = typeof window === 'undefined'
        ? `${BASE_URL}/coins/${id}/market_chart?vs_currency=usd&days=${days}&interval=daily`
        : `${INTERNAL_TOP_ENDPOINT}/${id}/chart?days=${days}`;

      const response = await fetch(
        endpoint,
        this.createRequestInit()
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching market chart:', error);
      throw error;
    }
  }

  async searchCryptocurrencies(query: string): Promise<CryptoData[]> {
    try {
      const response = await fetch(
        `${BASE_URL}/search?query=${encodeURIComponent(query)}`,
        this.createRequestInit()
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.coins || data.coins.length === 0) return [];
      
      const coinIds = data.coins.slice(0, 10).map((coin: any) => coin.id);
      
      if (coinIds.length === 0) return [];

      const marketData = await fetch(
        `${BASE_URL}/coins/markets?vs_currency=usd&ids=${coinIds.join(',')}&order=market_cap_desc&per_page=10&page=1&sparkline=true&price_change_percentage=24h`,
        this.createRequestInit()
      );

      if (!marketData.ok) {
        console.warn('Market data fetch failed, returning search results without market data');
        return [];
      }

      const marketResults = await marketData.json();
      return Array.isArray(marketResults) ? marketResults : [];
    } catch (error) {
      console.error('Error searching cryptocurrencies:', error);
      return [];
    }
  }
}

export const coinGeckoAPI = CoinGeckoAPI.getInstance();
