import type { ApiKeys } from '../store/useStore';

export interface MarketQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  volume: number;
  timestamp: number;
  source: string;
}

export interface FearGreedData {
  value: number;
  sentiment: string;
  previous: number;
  source: string;
}

export interface SectorData {
  name: string;
  change: number;
  marketCap: number;
}

export interface FIIDIIData {
  date: string;
  fiiBuy: number;
  fiiSell: number;
  fiiNet: number;
  diiBuy: number;
  diiSell: number;
  diiNet: number;
}

const CORS_PROXY = 'https://api.allorigins.win/raw?url=';

const BASE_PRICES: Record<string, { price: number; name: string }> = {
  SPX: { price: 5920.35, name: 'S&P 500' },
  NDX: { price: 21150.80, name: 'NASDAQ 100' },
  NIFTY: { price: 23560.00, name: 'Nifty 50' },
  BTCUSD: { price: 97450.00, name: 'Bitcoin' },
  XAUUSD: { price: 2935.40, name: 'Gold' },
  VIX: { price: 15.20, name: 'CBOE VIX' },
  INDIAVIX: { price: 14.10, name: 'India VIX' },
  NIFTYPE: { price: 22.40, name: 'Nifty PE' },
};

function jitter(base: number, pct: number = 0.003): number {
  return +(base * (1 + (Math.random() - 0.5) * 2 * pct)).toFixed(2);
}

export const MarketService = {

  async getSpotPrices(keys: ApiKeys): Promise<MarketQuote[]> {
    const symbols = Object.keys(BASE_PRICES);
    const results: MarketQuote[] = [];

    if (keys.fmp) {
      try {
        const tickers = '^GSPC,^NDX,^VIX,BTCUSD,GC=F';
        const resp = await fetch(`https://financialmodelingprep.com/api/v3/quote/${tickers}?apikey=${keys.fmp}`);
        if (resp.ok) {
          const data = await resp.json();
          const fmpMap: Record<string, string> = { '^GSPC': 'SPX', '^NDX': 'NDX', '^VIX': 'VIX', 'BTCUSD': 'BTCUSD', 'GC=F': 'XAUUSD' };
          for (const q of data) {
            const sym = fmpMap[q.symbol] || q.symbol;
            if (BASE_PRICES[sym]) {
              results.push({
                symbol: sym, name: BASE_PRICES[sym].name,
                price: q.price, change: q.change, changePercent: q.changesPercentage,
                high: q.dayHigh || q.price, low: q.dayLow || q.price,
                volume: q.volume || 0, timestamp: Date.now(), source: 'FMP'
              });
            }
          }
        }
      } catch { /* fallback */ }
    }

    if (keys.twelveData && results.length < 3) {
      try {
        const resp = await fetch(`https://api.twelvedata.com/price?symbol=SPX,IXIC,BTC/USD&apikey=${keys.twelveData}`);
        if (resp.ok) {
          const data = await resp.json();
          if (data.SPX) results.push({ symbol: 'SPX', name: 'S&P 500', price: +data.SPX.price, change: 0, changePercent: 0, high: 0, low: 0, volume: 0, timestamp: Date.now(), source: 'TwelveData' });
        }
      } catch { /* fallback */ }
    }

    // Fill missing with simulated
    for (const sym of symbols) {
      if (!results.find(r => r.symbol === sym)) {
        const base = BASE_PRICES[sym];
        const price = jitter(base.price);
        const change = +(price - base.price).toFixed(2);
        results.push({
          symbol: sym, name: base.name, price, change,
          changePercent: +((change / base.price) * 100).toFixed(2),
          high: jitter(base.price, 0.005), low: jitter(base.price, 0.005),
          volume: Math.floor(Math.random() * 10000000),
          timestamp: Date.now(), source: 'Simulated'
        });
      }
    }
    return results;
  },

  async getFearGreed(market: string, keys: ApiKeys): Promise<FearGreedData> {
    if (market === 'Crypto') {
      try {
        const resp = await fetch(`${CORS_PROXY}${encodeURIComponent('https://api.alternative.me/fng/?limit=2')}`);
        if (resp.ok) {
          const data = await resp.json();
          const val = +data.data[0].value;
          const prev = +data.data[1].value;
          return { value: val, sentiment: data.data[0].value_classification, previous: prev, source: 'Alternative.me' };
        }
      } catch { /* fallback */ }
    }

    if (market === 'US' && keys.fmp) {
      try {
        const resp = await fetch(`https://financialmodelingprep.com/api/v4/market-risk-premium?apikey=${keys.fmp}`);
        if (resp.ok) {
          const riskData = await resp.json();
          if (riskData?.length > 0) {
            const val = Math.min(100, Math.max(0, 50 + (riskData[0].totalEquityRiskPremium || 0) * 10));
            return { value: Math.round(val), sentiment: getSentiment(val), previous: val - 2, source: 'FMP Risk' };
          }
        }
      } catch { /* fallback */ }
    }

    const vals: Record<string, number> = { US: 72, India: 58, Crypto: 65, Gold: 48 };
    const v = jitter(vals[market] || 50, 0.05);
    return { value: Math.round(Math.min(100, Math.max(0, v))), sentiment: getSentiment(v), previous: Math.round(v - 3), source: 'Simulated' };
  },

  async getSectorPerformance(keys: ApiKeys): Promise<SectorData[]> {
    if (keys.fmp) {
      try {
        const resp = await fetch(`https://financialmodelingprep.com/api/v3/sectors-performance?apikey=${keys.fmp}`);
        if (resp.ok) {
          const data = await resp.json();
          return data.map((s: any) => ({
            name: s.sector, change: parseFloat(s.changesPercentage), marketCap: Math.random() * 10 + 1
          }));
        }
      } catch { /* fallback */ }
    }
    return [
      { name: 'Technology', change: 2.41, marketCap: 12 },
      { name: 'Healthcare', change: -0.52, marketCap: 7 },
      { name: 'Financials', change: 1.23, marketCap: 6 },
      { name: 'Energy', change: -1.87, marketCap: 4 },
      { name: 'Consumer Discretionary', change: 0.98, marketCap: 5 },
      { name: 'Industrials', change: 1.15, marketCap: 4 },
      { name: 'Materials', change: 0.67, marketCap: 2 },
      { name: 'Utilities', change: -0.31, marketCap: 2 },
      { name: 'Real Estate', change: -0.89, marketCap: 2 },
      { name: 'Communication Services', change: 1.75, marketCap: 4 },
      { name: 'Consumer Staples', change: 0.22, marketCap: 3 },
    ];
  },

  async getFIIDII(): Promise<FIIDIIData[]> {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    return days.map(d => {
      const fiiBuy = Math.floor(Math.random() * 5000 + 3000);
      const fiiSell = Math.floor(Math.random() * 5000 + 3000);
      const diiBuy = Math.floor(Math.random() * 5000 + 3000);
      const diiSell = Math.floor(Math.random() * 5000 + 2000);
      return { date: d, fiiBuy, fiiSell, fiiNet: fiiBuy - fiiSell, diiBuy, diiSell, diiNet: diiBuy - diiSell };
    });
  },

  async getHistorical(symbol: string, keys: ApiKeys): Promise<{ date: string; close: number; volume: number }[]> {
    if (keys.fmp) {
      try {
        const resp = await fetch(`https://financialmodelingprep.com/api/v3/historical-price-full/${symbol}?timeseries=90&apikey=${keys.fmp}`);
        if (resp.ok) {
          const data = await resp.json();
          if (data.historical) return data.historical.map((d: any) => ({ date: d.date, close: d.close, volume: d.volume }));
        }
      } catch { /* fallback */ }
    }
    if (keys.alphaVantage) {
      try {
        const resp = await fetch(`https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${symbol}&apikey=${keys.alphaVantage}`);
        if (resp.ok) {
          const data = await resp.json();
          const ts = data['Time Series (Daily)'];
          if (ts) return Object.entries(ts).slice(0, 90).map(([date, v]: [string, any]) => ({
            date, close: +v['4. close'], volume: +v['5. volume']
          }));
        }
      } catch { /* fallback */ }
    }
    let base = 180;
    return Array.from({ length: 90 }, (_, i) => {
      base += (Math.random() - 0.48) * 3;
      return { date: new Date(Date.now() - i * 86400000).toISOString().split('T')[0], close: +base.toFixed(2), volume: Math.floor(Math.random() * 5e6 + 1e6) };
    }).reverse();
  },

  async getHistoricalExtended(symbol: string, keys: ApiKeys, days: number = 300): Promise<{ date: string; close: number; open: number; high: number; low: number; volume: number }[]> {
    if (keys.fmp) {
      try {
        const resp = await fetch(`https://financialmodelingprep.com/api/v3/historical-price-full/${symbol}?timeseries=${days}&apikey=${keys.fmp}`);
        if (resp.ok) {
          const data = await resp.json();
          if (data.historical) return data.historical.map((d: any) => ({
            date: d.date, close: d.close, open: d.open, high: d.high, low: d.low, volume: d.volume
          })).reverse();
        }
      } catch { /* fallback */ }
    }
    if (keys.alphaVantage) {
      try {
        const resp = await fetch(`https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${symbol}&outputsize=full&apikey=${keys.alphaVantage}`);
        if (resp.ok) {
          const data = await resp.json();
          const ts = data['Time Series (Daily)'];
          if (ts) return Object.entries(ts).slice(0, days).map(([date, v]: [string, any]) => ({
            date, close: +v['4. close'], open: +v['1. open'], high: +v['2. high'], low: +v['3. low'], volume: +v['5. volume']
          })).reverse();
        }
      } catch { /* fallback */ }
    }
    if (keys.twelveData) {
      try {
        const resp = await fetch(`https://api.twelvedata.com/time_series?symbol=${symbol}&interval=1day&outputsize=${days}&apikey=${keys.twelveData}`);
        if (resp.ok) {
          const data = await resp.json();
          if (data.values) return data.values.map((v: any) => ({
            date: v.datetime, close: +v.close, open: +v.open, high: +v.high, low: +v.low, volume: +v.volume
          })).reverse();
        }
      } catch { /* fallback */ }
    }
    // Simulated fallback with realistic OHLCV
    let base = 150 + Math.random() * 100;
    return Array.from({ length: days }, (_, i) => {
      const change = (Math.random() - 0.48) * 3;
      base += change;
      const open = +(base - change * 0.3).toFixed(2);
      const close = +base.toFixed(2);
      const high = +Math.max(open, close, base + Math.random() * 2).toFixed(2);
      const low = +Math.min(open, close, base - Math.random() * 2).toFixed(2);
      return {
        date: new Date(Date.now() - (days - i) * 86400000).toISOString().split('T')[0],
        close, open, high, low,
        volume: Math.floor(Math.random() * 8e6 + 2e6)
      };
    });
  },

  async getQuote(symbol: string, keys: ApiKeys): Promise<MarketQuote | null> {
    if (keys.fmp) {
      try {
        const resp = await fetch(`https://financialmodelingprep.com/api/v3/quote/${symbol}?apikey=${keys.fmp}`);
        if (resp.ok) {
          const data = await resp.json();
          if (data[0]) {
            const q = data[0];
            return { symbol, name: q.name || symbol, price: q.price, change: q.change, changePercent: q.changesPercentage, high: q.dayHigh, low: q.dayLow, volume: q.volume, timestamp: Date.now(), source: 'FMP' };
          }
        }
      } catch { /* fallback */ }
    }
    return null;
  }
};

function getSentiment(v: number): string {
  if (v < 20) return 'Extreme Fear';
  if (v < 40) return 'Fear';
  if (v < 60) return 'Neutral';
  if (v < 80) return 'Greed';
  return 'Extreme Greed';
}
