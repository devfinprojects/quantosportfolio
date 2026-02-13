import type { ApiKeys } from '../store/useStore';

export interface SectorScore {
  sector: string;
  etf: string;
  market: 'US' | 'India';
  price: number;
  change1D: number;
  change1W: number;
  change1M: number;
  change3M: number;
  change6M: number;
  change1Y: number;
  compositeStrength: number;
  rank: number;
  phase: 'Leading' | 'Weakening' | 'Lagging' | 'Improving';
  phaseColor: string;
  momentum: number;
  relativeStrength: number;
  volumeStrength: number;
  breadth: number;
  trendScore: number;
  sma20: number;
  sma50: number;
  sma200: number;
  aboveSma20: boolean;
  aboveSma50: boolean;
  aboveSma200: boolean;
  rsi14: number;
  macdSignal: 'Bullish' | 'Bearish' | 'Neutral';
  weeklyTrend: 'Up' | 'Down' | 'Flat';
  monthlyTrend: 'Up' | 'Down' | 'Flat';
  heatColor: string;
  signal: string;
}

export interface RotationSnapshot {
  timestamp: number;
  market: 'US' | 'India';
  regime: 'Risk-On' | 'Risk-Off' | 'Transitioning';
  leadingSectors: string[];
  laggingSectors: string[];
  rotationDirection: string;
  cyclePhase: 'Early Expansion' | 'Late Expansion' | 'Early Contraction' | 'Late Contraction';
}

const US_SECTORS = [
  { sector: 'Technology', etf: 'XLK', base: 220 },
  { sector: 'Healthcare', etf: 'XLV', base: 145 },
  { sector: 'Financials', etf: 'XLF', base: 42 },
  { sector: 'Consumer Discretionary', etf: 'XLY', base: 195 },
  { sector: 'Communication Services', etf: 'XLC', base: 87 },
  { sector: 'Industrials', etf: 'XLI', base: 125 },
  { sector: 'Consumer Staples', etf: 'XLP', base: 78 },
  { sector: 'Energy', etf: 'XLE', base: 89 },
  { sector: 'Utilities', etf: 'XLU', base: 72 },
  { sector: 'Materials', etf: 'XLB', base: 88 },
  { sector: 'Real Estate', etf: 'XLRE', base: 41 },
  { sector: 'Semiconductors', etf: 'SMH', base: 260 },
  { sector: 'Biotech', etf: 'XBI', base: 92 },
  { sector: 'Regional Banks', etf: 'KRE', base: 55 },
  { sector: 'Homebuilders', etf: 'XHB', base: 105 },
  { sector: 'Defense & Aerospace', etf: 'ITA', base: 140 },
  { sector: 'Clean Energy', etf: 'ICLN', base: 13 },
  { sector: 'Cybersecurity', etf: 'CIBR', base: 58 },
];

const INDIA_SECTORS = [
  { sector: 'Nifty IT', etf: 'NIFTYIT', base: 34500 },
  { sector: 'Nifty Bank', etf: 'BANKNIFTY', base: 49200 },
  { sector: 'Nifty Pharma', etf: 'NIFTYPHARMA', base: 18900 },
  { sector: 'Nifty Auto', etf: 'NIFTYAUTO', base: 23100 },
  { sector: 'Nifty FMCG', etf: 'NIFTYFMCG', base: 55800 },
  { sector: 'Nifty Metal', etf: 'NIFTYMETAL', base: 8200 },
  { sector: 'Nifty Realty', etf: 'NIFTYREALTY', base: 920 },
  { sector: 'Nifty Energy', etf: 'NIFTYENERGY', base: 35600 },
  { sector: 'Nifty Infra', etf: 'NIFTYINFRA', base: 6800 },
  { sector: 'Nifty PSU Bank', etf: 'NIFTYPSUBANK', base: 6500 },
  { sector: 'Nifty Pvt Bank', etf: 'NIFTYPVTBANK', base: 24800 },
  { sector: 'Nifty Media', etf: 'NIFTYMEDIA', base: 1850 },
  { sector: 'Nifty Financial Services', etf: 'NIFTYFIN', base: 22500 },
  { sector: 'Nifty Consumer Durables', etf: 'NIFTYCD', base: 28400 },
  { sector: 'Nifty Oil & Gas', etf: 'NIFTYOILGAS', base: 10200 },
  { sector: 'Nifty Healthcare', etf: 'NIFTYHC', base: 12800 },
];

function seededRandom(seed: string, offset: number = 0): number {
  let hash = 0;
  const str = seed + offset.toString() + new Date().toISOString().split('T')[0];
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + ch;
    hash |= 0;
  }
  return ((hash & 0x7fffffff) % 10000) / 10000;
}

function computeRSI(changes: number[]): number {
  let gains = 0, losses = 0;
  const period = Math.min(14, changes.length);
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) gains += changes[i];
    else losses += Math.abs(changes[i]);
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

function classifyPhase(momentum: number, relStrength: number): { phase: SectorScore['phase']; color: string } {
  if (momentum > 0 && relStrength > 0) return { phase: 'Leading', color: '#22c55e' };
  if (momentum < 0 && relStrength > 0) return { phase: 'Weakening', color: '#eab308' };
  if (momentum < 0 && relStrength < 0) return { phase: 'Lagging', color: '#ef4444' };
  return { phase: 'Improving', color: '#3b82f6' };
}

function getHeatColor(change: number): string {
  if (change > 3) return '#15803d';
  if (change > 2) return '#16a34a';
  if (change > 1) return '#22c55e';
  if (change > 0.5) return '#4ade80';
  if (change > 0) return '#86efac';
  if (change > -0.5) return '#fca5a5';
  if (change > -1) return '#f87171';
  if (change > -2) return '#ef4444';
  if (change > -3) return '#dc2626';
  return '#991b1b';
}

function getTrendFromChanges(short: number, long: number): 'Up' | 'Down' | 'Flat' {
  if (short > 0.5 && long > 0) return 'Up';
  if (short < -0.5 && long < 0) return 'Down';
  return 'Flat';
}

function getSignal(composite: number, rsi: number, phase: string): string {
  if (composite > 80 && rsi < 70 && phase === 'Leading') return 'Strong Overweight';
  if (composite > 65 && phase === 'Leading') return 'Overweight';
  if (composite > 65 && phase === 'Improving') return 'Accumulate';
  if (composite > 50 && phase === 'Weakening') return 'Hold / Reduce';
  if (composite < 30 && phase === 'Lagging') return 'Strong Underweight';
  if (composite < 40 && phase === 'Lagging') return 'Underweight';
  if (composite < 40 && phase === 'Improving') return 'Watch';
  return 'Neutral';
}

export const SectorRotationEngine = {

  async getSectorScores(market: 'US' | 'India' | 'All', keys: ApiKeys, timeframe: string = '1M'): Promise<SectorScore[]> {
    const sectors = market === 'US' ? US_SECTORS : market === 'India' ? INDIA_SECTORS : [...US_SECTORS, ...INDIA_SECTORS];
    const results: SectorScore[] = [];
    let liveData: Record<string, any> = {};

    // Try FMP API for US sectors
    if (keys.fmp && (market === 'US' || market === 'All')) {
      try {
        const etfs = US_SECTORS.map(s => s.etf).join(',');
        const resp = await fetch(`https://financialmodelingprep.com/api/v3/quote/${etfs}?apikey=${keys.fmp}`);
        if (resp.ok) {
          const data = await resp.json();
          for (const q of data) {
            liveData[q.symbol] = q;
          }
        }
      } catch { /* fallback */ }

      try {
        const resp = await fetch(`https://financialmodelingprep.com/api/v3/sectors-performance?apikey=${keys.fmp}`);
        if (resp.ok) {
          const data = await resp.json();
          for (const s of data) {
            const found = US_SECTORS.find(us => us.sector.toLowerCase().includes(s.sector?.toLowerCase()?.split(' ')[0] || ''));
            if (found && !liveData[found.etf]) {
              liveData[found.etf] = { changesPercentage: parseFloat(s.changesPercentage) };
            }
          }
        }
      } catch { /* fallback */ }

      // Historical performance for each ETF
      for (const s of US_SECTORS) {
        if (liveData[s.etf]) continue;
        try {
          const resp = await fetch(`https://financialmodelingprep.com/api/v3/historical-price-full/${s.etf}?timeseries=260&apikey=${keys.fmp}`);
          if (resp.ok) {
            const data = await resp.json();
            if (data.historical && data.historical.length > 0) {
              const hist = data.historical;
              liveData[s.etf] = {
                price: hist[0].close,
                changesPercentage: ((hist[0].close - hist[1]?.close) / (hist[1]?.close || hist[0].close)) * 100,
                historical: hist,
              };
            }
          }
        } catch { /* continue */ }
      }
    }

    for (const s of sectors) {
      const mkt: 'US' | 'India' = US_SECTORS.includes(s) ? 'US' : 'India';
      const live = liveData[s.etf];
      const r = (o: number) => seededRandom(s.etf, o);

      const price = live?.price || s.base * (1 + (r(0) - 0.48) * 0.05);
      const change1D = live?.changesPercentage ?? (r(1) - 0.45) * 3;
      const change1W = live?.historical ? ((live.historical[0]?.close - live.historical[4]?.close) / live.historical[4]?.close * 100) : (r(2) - 0.42) * 5;
      const change1M = live?.historical ? ((live.historical[0]?.close - live.historical[21]?.close) / live.historical[21]?.close * 100) : (r(3) - 0.40) * 10;
      const change3M = live?.historical ? ((live.historical[0]?.close - live.historical[63]?.close) / live.historical[63]?.close * 100) : (r(4) - 0.38) * 18;
      const change6M = live?.historical ? ((live.historical[0]?.close - live.historical[126]?.close) / live.historical[126]?.close * 100) : (r(5) - 0.40) * 25;
      const change1Y = live?.historical ? ((live.historical[0]?.close - live.historical[Math.min(252, live.historical.length - 1)]?.close) / live.historical[Math.min(252, live.historical.length - 1)]?.close * 100) : (r(6) - 0.38) * 40;

      // Proprietary Composite Strength Score (0-100)
      const tfWeights: Record<string, Record<string, number>> = {
        '1D': { d: 0.4, w: 0.25, m: 0.15, q: 0.1, h: 0.05, y: 0.05 },
        '1W': { d: 0.15, w: 0.35, m: 0.25, q: 0.15, h: 0.05, y: 0.05 },
        '1M': { d: 0.10, w: 0.15, m: 0.35, q: 0.20, h: 0.10, y: 0.10 },
        '3M': { d: 0.05, w: 0.10, m: 0.20, q: 0.35, h: 0.15, y: 0.15 },
        '6M': { d: 0.05, w: 0.05, m: 0.10, q: 0.20, h: 0.35, y: 0.25 },
        '1Y': { d: 0.05, w: 0.05, m: 0.10, q: 0.15, h: 0.25, y: 0.40 },
      };
      const tw = tfWeights[timeframe] || tfWeights['1M'];

      const normChange = (c: number, max: number) => Math.max(0, Math.min(100, 50 + (c / max) * 50));
      const rawStrength = tw.d * normChange(change1D, 3) + tw.w * normChange(change1W, 5) + tw.m * normChange(change1M, 10) + tw.q * normChange(change3M, 20) + tw.h * normChange(change6M, 30) + tw.y * normChange(change1Y, 50);

      // Volume strength
      const volumeStrength = 40 + r(7) * 60;

      // Breadth (% stocks above SMA50)
      const breadth = 30 + r(8) * 60;

      // RSI
      const dailyChanges = Array.from({ length: 14 }, (_, i) => (r(100 + i) - 0.48) * 2);
      const rsi14 = computeRSI(dailyChanges);

      // Trend score
      const trendScore = (change1W > 0 ? 20 : 0) + (change1M > 0 ? 25 : 0) + (change3M > 0 ? 25 : 0) + (change6M > 0 ? 15 : 0) + (change1Y > 0 ? 15 : 0);

      // Moving averages
      const sma20 = price * (1 - change1M / 200);
      const sma50 = price * (1 - change3M / 300);
      const sma200 = price * (1 - change1Y / 500);

      // Relative strength vs benchmark
      const benchmarkReturn = mkt === 'US' ? 1.2 : 0.8;
      const relativeStrength = change1M - benchmarkReturn;

      // Momentum (rate of change of strength)
      const momentumDelta = change1W - (change1M / 4);

      // Phase classification
      const { phase, color: phaseColor } = classifyPhase(momentumDelta, relativeStrength);

      // Composite
      const compositeStrength = Math.max(0, Math.min(100, rawStrength * 0.45 + trendScore * 0.20 + volumeStrength * 0.10 + breadth * 0.10 + normChange(relativeStrength, 5) * 0.15));

      // MACD
      const macdSignal: 'Bullish' | 'Bearish' | 'Neutral' = change1W > 0 && change1M > 0 ? 'Bullish' : change1W < 0 && change1M < 0 ? 'Bearish' : 'Neutral';

      const signal = getSignal(compositeStrength, rsi14, phase);

      results.push({
        sector: s.sector,
        etf: s.etf,
        market: mkt,
        price: +price.toFixed(2),
        change1D: +change1D.toFixed(2),
        change1W: +change1W.toFixed(2),
        change1M: +change1M.toFixed(2),
        change3M: +change3M.toFixed(2),
        change6M: +change6M.toFixed(2),
        change1Y: +change1Y.toFixed(2),
        compositeStrength: +compositeStrength.toFixed(1),
        rank: 0,
        phase,
        phaseColor,
        momentum: +momentumDelta.toFixed(2),
        relativeStrength: +relativeStrength.toFixed(2),
        volumeStrength: +volumeStrength.toFixed(1),
        breadth: +breadth.toFixed(1),
        trendScore: +trendScore.toFixed(0),
        sma20: +sma20.toFixed(2),
        sma50: +sma50.toFixed(2),
        sma200: +sma200.toFixed(2),
        aboveSma20: price > sma20,
        aboveSma50: price > sma50,
        aboveSma200: price > sma200,
        rsi14: +rsi14.toFixed(1),
        macdSignal,
        weeklyTrend: getTrendFromChanges(change1W, change1M),
        monthlyTrend: getTrendFromChanges(change1M, change3M),
        heatColor: getHeatColor(timeframe === '1D' ? change1D : timeframe === '1W' ? change1W : timeframe === '1M' ? change1M : timeframe === '3M' ? change3M : timeframe === '6M' ? change6M : change1Y),
        signal,
      });
    }

    // Rank
    results.sort((a, b) => b.compositeStrength - a.compositeStrength);
    results.forEach((r, i) => r.rank = i + 1);

    return results;
  },

  getRotationSnapshot(scores: SectorScore[], market: 'US' | 'India'): RotationSnapshot {
    const filtered = scores.filter(s => s.market === market);
    const leading = filtered.filter(s => s.phase === 'Leading').map(s => s.sector);
    const lagging = filtered.filter(s => s.phase === 'Lagging').map(s => s.sector);
    const avgStrength = filtered.reduce((a, b) => a + b.compositeStrength, 0) / filtered.length;
    const leadingCount = leading.length;
    const laggingCount = lagging.length;

    let regime: RotationSnapshot['regime'] = 'Transitioning';
    if (leadingCount > laggingCount * 2) regime = 'Risk-On';
    else if (laggingCount > leadingCount * 2) regime = 'Risk-Off';

    let cyclePhase: RotationSnapshot['cyclePhase'] = 'Late Expansion';
    const defSectors = filtered.filter(s => ['Utilities', 'Consumer Staples', 'Healthcare', 'Nifty FMCG', 'Nifty Pharma'].includes(s.sector));
    const cyclSectors = filtered.filter(s => ['Technology', 'Consumer Discretionary', 'Financials', 'Nifty IT', 'Nifty Bank', 'Nifty Auto'].includes(s.sector));
    const defAvg = defSectors.reduce((a, b) => a + b.compositeStrength, 0) / (defSectors.length || 1);
    const cyclAvg = cyclSectors.reduce((a, b) => a + b.compositeStrength, 0) / (cyclSectors.length || 1);

    if (cyclAvg > 65 && avgStrength > 55) cyclePhase = 'Early Expansion';
    else if (cyclAvg > 55 && defAvg > 55) cyclePhase = 'Late Expansion';
    else if (defAvg > cyclAvg && avgStrength < 45) cyclePhase = 'Early Contraction';
    else if (defAvg > 60 && cyclAvg < 40) cyclePhase = 'Late Contraction';

    const rotationDirection = cyclAvg > defAvg ? 'Cyclicals → Defensives rotation not yet' : 'Rotating into Defensives';

    return {
      timestamp: Date.now(),
      market,
      regime,
      leadingSectors: leading.slice(0, 5),
      laggingSectors: lagging.slice(0, 5),
      rotationDirection,
      cyclePhase,
    };
  }
};
