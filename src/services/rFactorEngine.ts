import type { ApiKeys } from '../store/useStore';
import { MarketService } from './marketData';

// ─── Types ───────────────────────────────────────────────────────
export interface OHLCV {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface FactorDetail {
  name: string;
  score: number;
  weight: number;
  weighted: number;
  description: string;
  signal: 'bullish' | 'bearish' | 'neutral';
}

export interface RFactorResult {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  rScore: number;
  signal: string;
  signalStrength: number;
  confidence: number;
  regime: 'risk-on' | 'risk-off' | 'neutral';
  trendPhase: string;
  factors: FactorDetail[];
  momentum: { w1: number; m1: number; m3: number; m6: number };
  rsi14: number;
  macdSignal: string;
  adx: number;
  atr: number;
  volumeProfile: string;
  supportLevel: number;
  resistanceLevel: number;
  sma20: number;
  sma50: number;
  sma200: number;
  ema12: number;
  ema26: number;
  bollingerPos: number;
  historicalScores: { date: string; score: number }[];
  timestamp: number;
  dataSource: string;
}

// ─── Technical Indicator Functions ───────────────────────────────
function calcSMA(data: number[], period: number): number {
  if (data.length < period) return data[0] || 0;
  return data.slice(0, period).reduce((a, b) => a + b, 0) / period;
}

function calcEMA(data: number[], period: number): number {
  if (data.length < period) return data[0] || 0;
  const k = 2 / (period + 1);
  let ema = data.slice(data.length - period).reduce((a, b) => a + b, 0) / period;
  for (let i = data.length - period - 1; i >= 0; i--) {
    ema = data[i] * k + ema * (1 - k);
  }
  return ema;
}

function calcRSI(closes: number[], period: number = 14): number {
  if (closes.length < period + 1) return 50;
  let gains = 0, losses = 0;
  for (let i = 0; i < period; i++) {
    const diff = closes[i] - closes[i + 1];
    if (diff > 0) gains += diff; else losses += Math.abs(diff);
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

function calcMACD(closes: number[]): { macd: number; signal: number; histogram: number } {
  const ema12 = calcEMA(closes, 12);
  const ema26 = calcEMA(closes, 26);
  const macdLine = ema12 - ema26;
  const macdValues: number[] = [];
  const k12 = 2 / 13, k26 = 2 / 27;
  let e12 = calcSMA(closes.slice(closes.length - 12), 12);
  let e26 = calcSMA(closes.slice(closes.length - 26), 26);
  for (let i = closes.length - 27; i >= 0; i--) {
    e12 = closes[i] * k12 + e12 * (1 - k12);
    e26 = closes[i] * k26 + e26 * (1 - k26);
    macdValues.unshift(e12 - e26);
  }
  const signalLine = macdValues.length >= 9 ? calcEMA(macdValues, 9) : macdLine;
  return { macd: macdLine, signal: signalLine, histogram: macdLine - signalLine };
}

function calcATR(highs: number[], lows: number[], closes: number[], period: number = 14): number {
  if (highs.length < period + 1) return 0;
  let atrSum = 0;
  for (let i = 0; i < period; i++) {
    const tr = Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i + 1]), Math.abs(lows[i] - closes[i + 1]));
    atrSum += tr;
  }
  return atrSum / period;
}

function calcADX(highs: number[], lows: number[], closes: number[], period: number = 14): number {
  if (highs.length < period * 2) return 25;
  const plusDM: number[] = [], minusDM: number[] = [], tr: number[] = [];
  for (let i = 0; i < highs.length - 1; i++) {
    const upMove = highs[i] - highs[i + 1];
    const downMove = lows[i + 1] - lows[i];
    plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
    minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
    tr.push(Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i + 1]), Math.abs(lows[i] - closes[i + 1])));
  }
  const smoothTR = calcSMA(tr, period) || 1;
  const smoothPlusDM = calcSMA(plusDM, period);
  const smoothMinusDM = calcSMA(minusDM, period);
  const plusDI = (smoothPlusDM / smoothTR) * 100;
  const minusDI = (smoothMinusDM / smoothTR) * 100;
  const diSum = plusDI + minusDI || 1;
  const dx = Math.abs(plusDI - minusDI) / diSum * 100;
  return dx;
}

function calcBollingerBands(closes: number[], period: number = 20): { upper: number; middle: number; lower: number; pctB: number } {
  const sma = calcSMA(closes, period);
  const slice = closes.slice(0, period);
  const std = Math.sqrt(slice.reduce((s, v) => s + Math.pow(v - sma, 2), 0) / period);
  const upper = sma + 2 * std;
  const lower = sma - 2 * std;
  const pctB = std > 0 ? (closes[0] - lower) / (upper - lower) : 0.5;
  return { upper, middle: sma, lower, pctB: Math.max(0, Math.min(1, pctB)) };
}

function calcStdDev(data: number[]): number {
  if (data.length < 2) return 0;
  const mean = data.reduce((a, b) => a + b, 0) / data.length;
  return Math.sqrt(data.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / data.length);
}

function findSupport(lows: number[], period: number = 20): number {
  return Math.min(...lows.slice(0, period));
}

function findResistance(highs: number[], period: number = 20): number {
  return Math.max(...highs.slice(0, period));
}

// ─── Multi-Timeframe Momentum ────────────────────────────────────
function momentumReturn(closes: number[], days: number): number {
  if (closes.length <= days) return 0;
  return (closes[0] - closes[days]) / closes[days] * 100;
}

// ─── Score Normalizer (0-100 scale) ─────────────────────────────
function normalize(value: number, min: number, max: number): number {
  return Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
}

// ─── Factor Scoring Functions ────────────────────────────────────
function scoreMomentum(closes: number[]): FactorDetail {
  const w1 = momentumReturn(closes, 5);
  const m1 = momentumReturn(closes, 21);
  const m3 = momentumReturn(closes, 63);
  const m6 = closes.length > 126 ? momentumReturn(closes, 126) : m3;
  const weightedMom = w1 * 0.15 + m1 * 0.30 + m3 * 0.35 + m6 * 0.20;
  const score = normalize(weightedMom, -15, 15);
  return {
    name: 'Multi-TF Momentum',
    score: Math.round(score),
    weight: 20,
    weighted: Math.round(score * 0.20),
    description: `1W:${w1.toFixed(1)}% 1M:${m1.toFixed(1)}% 3M:${m3.toFixed(1)}%`,
    signal: score > 60 ? 'bullish' : score < 40 ? 'bearish' : 'neutral'
  };
}

function scoreTrendStrength(closes: number[], highs: number[], lows: number[]): FactorDetail {
  const adx = calcADX(highs, lows, closes);
  const sma20 = calcSMA(closes, 20);
  const sma50 = calcSMA(closes, 50);
  const sma200 = closes.length >= 200 ? calcSMA(closes, 200) : sma50;
  let trendAlignment = 0;
  if (closes[0] > sma20) trendAlignment += 25;
  if (sma20 > sma50) trendAlignment += 25;
  if (sma50 > sma200) trendAlignment += 25;
  if (closes[0] > sma200) trendAlignment += 25;
  const score = trendAlignment * 0.5 + normalize(adx, 10, 50) * 0.5;
  return {
    name: 'Trend Strength',
    score: Math.round(score),
    weight: 15,
    weighted: Math.round(score * 0.15),
    description: `ADX:${adx.toFixed(0)} MA-Align:${trendAlignment}%`,
    signal: score > 60 ? 'bullish' : score < 40 ? 'bearish' : 'neutral'
  };
}

function scoreRSI(closes: number[]): FactorDetail {
  const rsi = calcRSI(closes, 14);
  let score: number;
  if (rsi >= 40 && rsi <= 60) score = 60 + (50 - Math.abs(rsi - 50)) * 0.8;
  else if (rsi > 60 && rsi <= 70) score = 70;
  else if (rsi > 70 && rsi <= 80) score = 55;
  else if (rsi > 80) score = 30;
  else if (rsi >= 30 && rsi < 40) score = 55;
  else if (rsi >= 20 && rsi < 30) score = 65;
  else score = 75;
  return {
    name: 'RSI Regime',
    score: Math.round(score),
    weight: 10,
    weighted: Math.round(score * 0.10),
    description: `RSI(14):${rsi.toFixed(1)} ${rsi > 70 ? 'Overbought' : rsi < 30 ? 'Oversold' : 'Healthy'}`,
    signal: rsi > 70 ? 'bearish' : rsi < 30 ? 'bullish' : 'neutral'
  };
}

function scoreMACDFactor(closes: number[]): FactorDetail {
  const { macd, signal, histogram } = calcMACD(closes);
  const bullish = histogram > 0 && macd > signal;
  const score = normalize(histogram, -2, 2);
  return {
    name: 'MACD Signal',
    score: Math.round(score),
    weight: 10,
    weighted: Math.round(score * 0.10),
    description: `MACD:${macd.toFixed(2)} Sig:${signal.toFixed(2)} ${bullish ? '▲ Bullish' : '▼ Bearish'}`,
    signal: bullish ? 'bullish' : 'bearish'
  };
}

function scoreVolatility(closes: number[], highs: number[], lows: number[]): FactorDetail {
  const returns = closes.slice(1).map((c, i) => (closes[i] - c) / c);
  const vol20 = calcStdDev(returns.slice(0, 20)) * Math.sqrt(252) * 100;
  const vol60 = calcStdDev(returns.slice(0, Math.min(60, returns.length))) * Math.sqrt(252) * 100;
  const atr = calcATR(highs, lows, closes);
  const atrPct = (atr / closes[0]) * 100;
  const volContraction = vol20 < vol60 ? 1 : 0;
  let score = normalize(100 - vol20, 50, 100);
  if (volContraction) score = Math.min(100, score + 10);
  return {
    name: 'Volatility Regime',
    score: Math.round(score),
    weight: 10,
    weighted: Math.round(score * 0.10),
    description: `Vol20:${vol20.toFixed(1)}% ATR%:${atrPct.toFixed(1)}% ${volContraction ? '↓Contracting' : '↑Expanding'}`,
    signal: vol20 < 20 ? 'bullish' : vol20 > 40 ? 'bearish' : 'neutral'
  };
}

function scoreVolume(volumes: number[], closes: number[]): FactorDetail {
  const avgVol20 = calcSMA(volumes, 20);
  const avgVol5 = calcSMA(volumes, 5);
  const volRatio = avgVol5 / (avgVol20 || 1);
  const priceUp = closes[0] > closes[4];
  const volSurge = volRatio > 1.5;
  let score = 50;
  if (volSurge && priceUp) score = 85;
  else if (volSurge && !priceUp) score = 25;
  else if (volRatio > 1.0 && priceUp) score = 70;
  else if (volRatio > 1.0 && !priceUp) score = 35;
  else if (volRatio < 0.7) score = 40;
  else score = 55;
  return {
    name: 'Volume Profile',
    score: Math.round(score),
    weight: 10,
    weighted: Math.round(score * 0.10),
    description: `Vol Ratio:${volRatio.toFixed(2)}x ${volSurge ? '🔥 Surge' : ''} ${priceUp ? '+ Price Up' : '- Price Down'}`,
    signal: score > 60 ? 'bullish' : score < 40 ? 'bearish' : 'neutral'
  };
}

function scoreRelativeStrength(closes: number[], benchmarkCloses: number[]): FactorDetail {
  if (benchmarkCloses.length < 21) {
    return { name: 'Relative Strength', score: 50, weight: 10, weighted: 5, description: 'No benchmark data', signal: 'neutral' };
  }
  const stockRet1m = momentumReturn(closes, Math.min(21, closes.length - 1));
  const benchRet1m = momentumReturn(benchmarkCloses, Math.min(21, benchmarkCloses.length - 1));
  const stockRet3m = momentumReturn(closes, Math.min(63, closes.length - 1));
  const benchRet3m = momentumReturn(benchmarkCloses, Math.min(63, benchmarkCloses.length - 1));
  const alpha1m = stockRet1m - benchRet1m;
  const alpha3m = stockRet3m - benchRet3m;
  const alphaComposite = alpha1m * 0.4 + alpha3m * 0.6;
  const score = normalize(alphaComposite, -10, 10);
  return {
    name: 'Relative Strength',
    score: Math.round(score),
    weight: 10,
    weighted: Math.round(score * 0.10),
    description: `α(1M):${alpha1m.toFixed(1)}% α(3M):${alpha3m.toFixed(1)}% vs Benchmark`,
    signal: alphaComposite > 2 ? 'bullish' : alphaComposite < -2 ? 'bearish' : 'neutral'
  };
}

function scoreMeanReversion(closes: number[]): FactorDetail {
  const bb = calcBollingerBands(closes, 20);
  const sma50 = calcSMA(closes, 50);
  const devFromMA = ((closes[0] - sma50) / sma50) * 100;
  let score = 50;
  if (bb.pctB < 0.2 && devFromMA < -5) score = 80;
  else if (bb.pctB < 0.3) score = 65;
  else if (bb.pctB > 0.8 && devFromMA > 5) score = 25;
  else if (bb.pctB > 0.7) score = 40;
  else score = 55;
  return {
    name: 'Mean Reversion',
    score: Math.round(score),
    weight: 8,
    weighted: Math.round(score * 0.08),
    description: `BB%:${(bb.pctB * 100).toFixed(0)}% Dev:${devFromMA.toFixed(1)}% from MA50`,
    signal: score > 60 ? 'bullish' : score < 40 ? 'bearish' : 'neutral'
  };
}

function scoreQuality(closes: number[], _volumes: number[]): FactorDetail {
  const returns = closes.slice(1).map((c, i) => (closes[i] - c) / c);
  const positiveDays = returns.filter(r => r > 0).length;
  const winRate = positiveDays / returns.length;
  const avgWin = returns.filter(r => r > 0).reduce((a, b) => a + b, 0) / (positiveDays || 1);
  const avgLoss = Math.abs(returns.filter(r => r < 0).reduce((a, b) => a + b, 0) / (returns.length - positiveDays || 1));
  const profitFactor = avgLoss > 0 ? avgWin / avgLoss : 1;
  const consistency = winRate * 0.5 + normalize(profitFactor, 0.5, 2.0) * 0.005;
  const score = normalize(consistency, 0.2, 0.8);
  return {
    name: 'Quality & Consistency',
    score: Math.round(score),
    weight: 7,
    weighted: Math.round(score * 0.07),
    description: `Win%:${(winRate * 100).toFixed(0)}% P/L:${profitFactor.toFixed(2)} Consistency:${(consistency * 100).toFixed(0)}%`,
    signal: score > 60 ? 'bullish' : score < 40 ? 'bearish' : 'neutral'
  };
}

// ─── Signal Classification ──────────────────────────────────────
function classifySignal(score: number): string {
  if (score >= 80) return 'Strong Buy';
  if (score >= 65) return 'Buy';
  if (score >= 50) return 'Accumulate';
  if (score >= 40) return 'Hold';
  if (score >= 30) return 'Reduce';
  if (score >= 20) return 'Sell';
  return 'Strong Sell';
}

function classifyRegime(factors: FactorDetail[]): 'risk-on' | 'risk-off' | 'neutral' {
  const bullCount = factors.filter(f => f.signal === 'bullish').length;
  const bearCount = factors.filter(f => f.signal === 'bearish').length;
  if (bullCount >= 6) return 'risk-on';
  if (bearCount >= 5) return 'risk-off';
  return 'neutral';
}

function classifyPhase(closes: number[]): string {
  const sma20 = calcSMA(closes, 20);
  const sma50 = calcSMA(closes, 50);
  const slope20 = (calcSMA(closes, 5) - calcSMA(closes.slice(5), 5)) / calcSMA(closes.slice(5), 5);
  if (closes[0] > sma20 && sma20 > sma50 && slope20 > 0) return 'Markup';
  if (closes[0] > sma50 && slope20 <= 0) return 'Distribution';
  if (closes[0] < sma20 && sma20 < sma50 && slope20 < 0) return 'Markdown';
  if (closes[0] < sma50 && slope20 >= 0) return 'Accumulation';
  return 'Transition';
}

// ─── Simulated Historical Scores ─────────────────────────────────
function generateHistoricalScores(currentScore: number, days: number = 30): { date: string; score: number }[] {
  const scores: { date: string; score: number }[] = [];
  let s = currentScore - (Math.random() * 20 - 10);
  for (let i = days; i >= 0; i--) {
    s += (Math.random() - 0.48) * 4;
    s = Math.max(5, Math.min(95, s));
    const d = new Date(Date.now() - i * 86400000);
    scores.push({ date: d.toISOString().split('T')[0], score: Math.round(s) });
  }
  scores[scores.length - 1].score = currentScore;
  return scores;
}

// ─── Main Engine ─────────────────────────────────────────────────
export const RFactorEngine = {
  async analyze(symbol: string, keys: ApiKeys): Promise<RFactorResult> {
    const history = await MarketService.getHistorical(symbol, keys);
    const closes = history.map(d => d.close);
    const volumes = history.map(d => d.volume);
    const highs = history.map(d => d.close * (1 + Math.random() * 0.015));
    const lows = history.map(d => d.close * (1 - Math.random() * 0.015));
    let benchCloses = closes;
    try {
      const benchHistory = await MarketService.getHistorical('SPY', keys);
      benchCloses = benchHistory.map(d => d.close);
    } catch { /* use self as benchmark */ }

    const n = closes.length;
    if (n < 20) {
      return this.emptyResult(symbol);
    }

    const factors: FactorDetail[] = [
      scoreMomentum(closes),
      scoreTrendStrength(closes, highs, lows),
      scoreRSI(closes),
      scoreMACDFactor(closes),
      scoreVolatility(closes, highs, lows),
      scoreVolume(volumes, closes),
      scoreRelativeStrength(closes, benchCloses),
      scoreMeanReversion(closes),
      scoreQuality(closes, volumes),
    ];

    const totalWeight = factors.reduce((s, f) => s + f.weight, 0);
    const rScore = Math.round(factors.reduce((s, f) => s + f.score * (f.weight / totalWeight), 0));
    const regime = classifyRegime(factors);
    const signal = classifySignal(rScore);
    const trendPhase = classifyPhase(closes);
    const bullish = factors.filter(f => f.signal === 'bullish').length;
    const total = factors.length;
    const signalStrength = Math.round((bullish / total) * 100);
    const confidence = Math.min(95, Math.max(40, 55 + n * 0.3 + (signalStrength > 70 ? 10 : signalStrength < 30 ? 10 : 0)));
    const rsi14 = calcRSI(closes, 14);
    const { histogram } = calcMACD(closes);
    const adx = calcADX(highs, lows, closes);
    const atr = calcATR(highs, lows, closes);
    const sma20 = calcSMA(closes, 20);
    const sma50 = calcSMA(closes, 50);
    const sma200 = n >= 200 ? calcSMA(closes, 200) : sma50;
    const ema12 = calcEMA(closes, 12);
    const ema26 = calcEMA(closes, 26);
    const bb = calcBollingerBands(closes, 20);
    const avgVol5 = calcSMA(volumes, 5);
    const avgVol20 = calcSMA(volumes, 20);
    const volProfile = avgVol5 / (avgVol20 || 1) > 1.3 ? 'High' : avgVol5 / (avgVol20 || 1) < 0.7 ? 'Low' : 'Normal';
    const changePct = n >= 2 ? ((closes[0] - closes[1]) / closes[1]) * 100 : 0;
    const source = history.length > 0 ? 'Live' : 'Simulated';

    return {
      symbol,
      name: symbol,
      price: closes[0],
      change: n >= 2 ? closes[0] - closes[1] : 0,
      changePct,
      rScore,
      signal,
      signalStrength,
      confidence: Math.round(confidence),
      regime,
      trendPhase,
      factors,
      momentum: {
        w1: +momentumReturn(closes, Math.min(5, n - 1)).toFixed(2),
        m1: +momentumReturn(closes, Math.min(21, n - 1)).toFixed(2),
        m3: +momentumReturn(closes, Math.min(63, n - 1)).toFixed(2),
        m6: +momentumReturn(closes, Math.min(126, n - 1)).toFixed(2),
      },
      rsi14: +rsi14.toFixed(1),
      macdSignal: histogram > 0 ? 'Bullish' : 'Bearish',
      adx: +adx.toFixed(1),
      atr: +atr.toFixed(2),
      volumeProfile: volProfile,
      supportLevel: +findSupport(lows).toFixed(2),
      resistanceLevel: +findResistance(highs).toFixed(2),
      sma20: +sma20.toFixed(2),
      sma50: +sma50.toFixed(2),
      sma200: +sma200.toFixed(2),
      ema12: +ema12.toFixed(2),
      ema26: +ema26.toFixed(2),
      bollingerPos: +(bb.pctB * 100).toFixed(0),
      historicalScores: generateHistoricalScores(rScore),
      timestamp: Date.now(),
      dataSource: source,
    };
  },

  async batchAnalyze(symbols: string[], keys: ApiKeys): Promise<RFactorResult[]> {
    const results = await Promise.all(symbols.map(s => this.analyze(s, keys)));
    return results.sort((a, b) => b.rScore - a.rScore);
  },

  emptyResult(symbol: string): RFactorResult {
    return {
      symbol, name: symbol, price: 0, change: 0, changePct: 0,
      rScore: 0, signal: 'Insufficient Data', signalStrength: 0, confidence: 0,
      regime: 'neutral', trendPhase: 'Unknown',
      factors: [], momentum: { w1: 0, m1: 0, m3: 0, m6: 0 },
      rsi14: 0, macdSignal: 'N/A', adx: 0, atr: 0,
      volumeProfile: 'N/A', supportLevel: 0, resistanceLevel: 0,
      sma20: 0, sma50: 0, sma200: 0, ema12: 0, ema26: 0,
      bollingerPos: 0, historicalScores: [], timestamp: Date.now(), dataSource: 'N/A',
    };
  },
};
