import type { ApiKeys } from '../store/useStore';

export interface OptionOpportunity {
  symbol: string;
  name: string;
  market: 'US' | 'India';
  currentPrice: number;
  setupType: 'Volatility Crush' | 'Short Strangle' | 'Bull Call Spread' | 'Bear Put Spread' | 'Iron Condor' | 'Cash Secured Put' | 'Covered Call' | 'Naked Put' | 'Straddle' | 'Calendar Spread' | 'Gamma Squeeze' | 'Breakout Long Call' | 'Breakdown Long Put';
  direction: 'Bullish' | 'Bearish' | 'Neutral';
  strike: number;
  strike2?: number;
  optionType: 'CE' | 'PE' | 'CE+PE';
  expiry: string;
  dte: number;
  iv: number;
  ivPercentile: number;
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
  volume: number;
  openInterest: number;
  premiumCollected: number;
  maxProfit: number;
  maxLoss: number;
  breakeven: number;
  breakeven2?: number;
  riskRewardRatio: number;
  popPercent: number;
  score: number;
  reasoning: string;
  urgency: 'Immediate' | 'Today' | 'This Week' | 'Monitor';
}

export interface ScanProgress {
  current: number;
  total: number;
  currentSymbol: string;
  found: number;
}

const SP500_OPTIONS: string[] = [
  'AAPL','MSFT','AMZN','NVDA','GOOGL','META','TSLA','BRK.B','UNH','JNJ',
  'V','XOM','JPM','PG','MA','HD','CVX','MRK','ABBV','LLY',
  'PEP','KO','AVGO','COST','TMO','MCD','WMT','CSCO','ACN','ABT',
  'DHR','ADBE','CRM','TXN','NEE','NKE','AMD','PM','UNP','UPS',
  'INTC','HON','QCOM','LOW','IBM','AMGN','SBUX','BA','CAT','GE',
  'AMAT','DE','GS','BLK','ISRG','MDLZ','AXP','ADI','GILD','SYK',
  'BKNG','VRTX','MMC','REGN','MO','LRCX','PANW','CB','SO','CME',
  'CI','ZTS','FI','DUK','CL','PYPL','PGR','SNPS','MCO','CDNS',
  'APH','KLAC','HUM','TJX','SLB','ORLY','CMG','PNC','AJG','EQIX',
  'MSI','MCHP','TGT','PSX','WM','OXY','AEP','NXPI','ROP','GM',
  'F','RIVN','PLTR','SQ','COIN','SNOW','DKNG','ROKU','MARA','RIOT',
  'SOFI','HOOD','ABNB','DASH','UBER','LYFT','NET','CRWD','ZS','OKTA',
  'ENPH','FSLR','ARM','SMCI','MSTR','MU','ON','WOLF','NFLX','DIS',
  'PARA','WBD','SPOT','TTD','PINS','SNAP','RBLX','U','AI','UPST',
  'CELH','MNST','ELF','DECK','LULU','WYNN','LVS','MGM','CZR','DDOG'
];

const NIFTY_OPTIONS: string[] = [
  'RELIANCE.BSE','TCS.BSE','HDFCBANK.BSE','INFY.BSE','ICICIBANK.BSE',
  'HINDUNILVR.BSE','ITC.BSE','SBIN.BSE','BHARTIARTL.BSE','KOTAKBANK.BSE',
  'LT.BSE','AXISBANK.BSE','HCLTECH.BSE','ASIANPAINT.BSE','MARUTI.BSE',
  'TATAMOTORS.BSE','SUNPHARMA.BSE','TITAN.BSE','BAJFINANCE.BSE','WIPRO.BSE',
  'ULTRACEMCO.BSE','NTPC.BSE','POWERGRID.BSE','ONGC.BSE','TATASTEEL.BSE',
  'JSWSTEEL.BSE','ADANIGREEN.BSE','ADANIENT.BSE','ADANIPORTS.BSE','COALINDIA.BSE',
  'DRREDDY.BSE','CIPLA.BSE','DIVISLAB.BSE','APOLLOHOSP.BSE','TECHM.BSE',
  'NESTLEIND.BSE','BRITANNIA.BSE','BAJAJFINSV.BSE','INDUSINDBK.BSE','M&M.BSE',
  'EICHERMOT.BSE','HEROMOTOCO.BSE','TATAPOWER.BSE','IRCTC.BSE','ZOMATO.BSE',
  'NYKAA.BSE','PAYTM.BSE','DELHIVERY.BSE','POLICYBZR.BSE','HAL.BSE'
];

function computeIVPercentile(currentIV: number, historicalIVs: number[]): number {
  if (!historicalIVs.length) return 50;
  const below = historicalIVs.filter(iv => iv < currentIV).length;
  return Math.round((below / historicalIVs.length) * 100);
}

function blackScholesGreeks(S: number, K: number, T: number, r: number, sigma: number, isCall: boolean) {
  const d1 = (Math.log(S / K) + (r + sigma * sigma / 2) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);
  const nd1 = normCDF(d1);
  const nd2 = normCDF(d2);
  const nnd1 = normCDF(-d1);
  const nnd2 = normCDF(-d2);
  const npd1 = normPDF(d1);

  const delta = isCall ? nd1 : nd1 - 1;
  const gamma = npd1 / (S * sigma * Math.sqrt(T));
  const theta = isCall
    ? (-S * npd1 * sigma / (2 * Math.sqrt(T)) - r * K * Math.exp(-r * T) * nd2) / 365
    : (-S * npd1 * sigma / (2 * Math.sqrt(T)) + r * K * Math.exp(-r * T) * nnd2) / 365;
  const vega = S * npd1 * Math.sqrt(T) / 100;

  let price: number;
  if (isCall) {
    price = S * nd1 - K * Math.exp(-r * T) * nd2;
  } else {
    price = K * Math.exp(-r * T) * nnd2 - S * nnd1;
  }

  return { delta: +delta.toFixed(4), gamma: +gamma.toFixed(6), theta: +theta.toFixed(4), vega: +vega.toFixed(4), price: +Math.max(0.01, price).toFixed(2) };
}

function normCDF(x: number): number {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.SQRT2;
  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1.0 + sign * y);
}

function normPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

function selectExpiryDate(dte: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dte);
  while (d.getDay() !== 5) d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function roundStrike(price: number, increment: number): number {
  return Math.round(price / increment) * increment;
}

function getStrikeIncrement(price: number): number {
  if (price < 25) return 0.5;
  if (price < 50) return 1;
  if (price < 100) return 2.5;
  if (price < 250) return 5;
  if (price < 1000) return 10;
  return 25;
}

function generateSetups(symbol: string, name: string, market: 'US' | 'India', price: number, iv: number, ivHist: number[], trend: number, vol20: number, volAvg: number): OptionOpportunity[] {
  const results: OptionOpportunity[] = [];
  const ivp = computeIVPercentile(iv, ivHist);
  const inc = getStrikeIncrement(price);
  const r = 0.05;

  // ---- HIGH IV SETUPS (IV Percentile > 60) ----
  if (ivp > 60) {
    // 1. Iron Condor
    const putStrike = roundStrike(price * 0.93, inc);
    const callStrike = roundStrike(price * 1.07, inc);
    const putWing = roundStrike(price * 0.88, inc);
    const callWing = roundStrike(price * 1.12, inc);
    const dte = 30;
    const T = dte / 365;
    const putGreeks = blackScholesGreeks(price, putStrike, T, r, iv / 100, false);
    const callGreeks = blackScholesGreeks(price, callStrike, T, r, iv / 100, true);
    const premium = putGreeks.price + callGreeks.price;
    const wingWidth = callWing - callStrike;
    const maxLoss = wingWidth - premium;
    if (premium > 0 && maxLoss > 0) {
      results.push({
        symbol, name, market, currentPrice: price,
        setupType: 'Iron Condor', direction: 'Neutral',
        strike: putStrike, strike2: callStrike, optionType: 'CE+PE',
        expiry: selectExpiryDate(dte), dte,
        iv, ivPercentile: ivp,
        delta: +(putGreeks.delta + callGreeks.delta).toFixed(3),
        gamma: +(putGreeks.gamma + callGreeks.gamma).toFixed(4),
        theta: +(putGreeks.theta + callGreeks.theta).toFixed(3),
        vega: +(putGreeks.vega + callGreeks.vega).toFixed(3),
        volume: Math.floor(vol20 * 0.02), openInterest: Math.floor(vol20 * 0.08),
        premiumCollected: +premium.toFixed(2), maxProfit: +premium.toFixed(2),
        maxLoss: +maxLoss.toFixed(2),
        breakeven: +(putStrike - premium).toFixed(2), breakeven2: +(callStrike + premium).toFixed(2),
        riskRewardRatio: +(premium / maxLoss).toFixed(2),
        popPercent: Math.min(85, Math.round(60 + ivp * 0.25)),
        score: Math.min(99, Math.round(55 + ivp * 0.3 + (trend > 0 ? 5 : 0))),
        reasoning: `IV at ${ivp}th percentile. Sell ${putStrike}/${callStrike} iron condor, wings at ${putWing}/${callWing}. Collect $${premium.toFixed(2)} premium.`,
        urgency: ivp > 80 ? 'Immediate' : 'Today'
      });
    }

    // 2. Short Strangle
    const stPut = roundStrike(price * 0.95, inc);
    const stCall = roundStrike(price * 1.05, inc);
    const stPutG = blackScholesGreeks(price, stPut, 30 / 365, r, iv / 100, false);
    const stCallG = blackScholesGreeks(price, stCall, 30 / 365, r, iv / 100, true);
    const stPrem = stPutG.price + stCallG.price;
    results.push({
      symbol, name, market, currentPrice: price,
      setupType: 'Short Strangle', direction: 'Neutral',
      strike: stPut, strike2: stCall, optionType: 'CE+PE',
      expiry: selectExpiryDate(30), dte: 30, iv, ivPercentile: ivp,
      delta: +(stPutG.delta + stCallG.delta).toFixed(3),
      gamma: +(stPutG.gamma + stCallG.gamma).toFixed(4),
      theta: +(stPutG.theta + stCallG.theta).toFixed(3),
      vega: +(stPutG.vega + stCallG.vega).toFixed(3),
      volume: Math.floor(vol20 * 0.015), openInterest: Math.floor(vol20 * 0.06),
      premiumCollected: +stPrem.toFixed(2), maxProfit: +stPrem.toFixed(2), maxLoss: +(price * 0.5).toFixed(2),
      breakeven: +(stPut - stPrem).toFixed(2), breakeven2: +(stCall + stPrem).toFixed(2),
      riskRewardRatio: +(stPrem / (price * 0.15)).toFixed(2),
      popPercent: Math.min(82, Math.round(55 + ivp * 0.3)),
      score: Math.min(98, Math.round(50 + ivp * 0.35 + (Math.abs(trend) < 3 ? 10 : 0))),
      reasoning: `IV elevated at ${ivp}th pctile. Sell ${stPut}P/${stCall}C strangle for $${stPrem.toFixed(2)} credit. Neutral bias required.`,
      urgency: ivp > 85 ? 'Immediate' : 'Today'
    });

    // 3. Volatility Crush - Cash Secured Put
    const cspStrike = roundStrike(price * 0.92, inc);
    const cspG = blackScholesGreeks(price, cspStrike, 21 / 365, r, iv / 100, false);
    results.push({
      symbol, name, market, currentPrice: price,
      setupType: 'Cash Secured Put', direction: 'Bullish',
      strike: cspStrike, optionType: 'PE',
      expiry: selectExpiryDate(21), dte: 21, iv, ivPercentile: ivp,
      delta: cspG.delta, gamma: cspG.gamma, theta: cspG.theta, vega: cspG.vega,
      volume: Math.floor(vol20 * 0.01), openInterest: Math.floor(vol20 * 0.05),
      premiumCollected: cspG.price, maxProfit: cspG.price, maxLoss: +(cspStrike - cspG.price).toFixed(2),
      breakeven: +(cspStrike - cspG.price).toFixed(2),
      riskRewardRatio: +(cspG.price / (cspStrike * 0.1)).toFixed(2),
      popPercent: Math.min(88, Math.round(65 + ivp * 0.2)),
      score: Math.min(95, Math.round(50 + ivp * 0.25 + (trend > 2 ? 15 : 5))),
      reasoning: `Sell ${cspStrike} put at $${cspG.price.toFixed(2)}. 8% below current. If assigned, buy at ${(cspStrike - cspG.price).toFixed(2)} effective.`,
      urgency: 'Today'
    });
  }

  // ---- BULLISH SETUPS (trend > 2%) ----
  if (trend > 2) {
    const dte = 45;
    const T = dte / 365;
    const atmStrike = roundStrike(price, inc);
    const otmStrike = roundStrike(price * 1.08, inc);
    const longG = blackScholesGreeks(price, atmStrike, T, r, iv / 100, true);
    const shortG = blackScholesGreeks(price, otmStrike, T, r, iv / 100, true);
    const debit = longG.price - shortG.price;
    const maxPft = otmStrike - atmStrike - debit;
    if (maxPft > 0) {
      results.push({
        symbol, name, market, currentPrice: price,
        setupType: 'Bull Call Spread', direction: 'Bullish',
        strike: atmStrike, strike2: otmStrike, optionType: 'CE',
        expiry: selectExpiryDate(dte), dte, iv, ivPercentile: ivp,
        delta: +(longG.delta - shortG.delta).toFixed(3),
        gamma: +(longG.gamma - shortG.gamma).toFixed(4),
        theta: +(longG.theta - shortG.theta).toFixed(3),
        vega: +(longG.vega - shortG.vega).toFixed(3),
        volume: Math.floor(vol20 * 0.01), openInterest: Math.floor(vol20 * 0.04),
        premiumCollected: 0, maxProfit: +maxPft.toFixed(2), maxLoss: +debit.toFixed(2),
        breakeven: +(atmStrike + debit).toFixed(2),
        riskRewardRatio: +(maxPft / debit).toFixed(2),
        popPercent: Math.min(60, Math.round(35 + trend * 2)),
        score: Math.min(92, Math.round(45 + trend * 5 + (ivp < 40 ? 15 : 0))),
        reasoning: `Uptrend ${trend.toFixed(1)}%. Buy ${atmStrike}C/Sell ${otmStrike}C for $${debit.toFixed(2)} debit. Max profit $${maxPft.toFixed(2)}.`,
        urgency: trend > 5 ? 'Immediate' : 'This Week'
      });
    }

    // Breakout Long Call
    if (ivp < 40) {
      const bStrike = roundStrike(price * 1.02, inc);
      const bG = blackScholesGreeks(price, bStrike, 60 / 365, r, iv / 100, true);
      results.push({
        symbol, name, market, currentPrice: price,
        setupType: 'Breakout Long Call', direction: 'Bullish',
        strike: bStrike, optionType: 'CE',
        expiry: selectExpiryDate(60), dte: 60, iv, ivPercentile: ivp,
        delta: bG.delta, gamma: bG.gamma, theta: bG.theta, vega: bG.vega,
        volume: Math.floor(vol20 * 0.008), openInterest: Math.floor(vol20 * 0.03),
        premiumCollected: 0, maxProfit: +(price * 0.2).toFixed(2), maxLoss: bG.price,
        breakeven: +(bStrike + bG.price).toFixed(2),
        riskRewardRatio: +((price * 0.15) / bG.price).toFixed(2),
        popPercent: Math.round(30 + trend * 3),
        score: Math.min(88, Math.round(40 + trend * 4 + (100 - ivp) * 0.2)),
        reasoning: `Low IV (${ivp}th pctile) + strong uptrend. Buy ${bStrike}C at $${bG.price.toFixed(2)}. Breakeven $${(bStrike + bG.price).toFixed(2)}.`,
        urgency: 'This Week'
      });
    }
  }

  // ---- BEARISH SETUPS (trend < -2%) ----
  if (trend < -2) {
    const dte = 45;
    const T = dte / 365;
    const atmStrike = roundStrike(price, inc);
    const otmStrike = roundStrike(price * 0.92, inc);
    const longG = blackScholesGreeks(price, atmStrike, T, r, iv / 100, false);
    const shortG = blackScholesGreeks(price, otmStrike, T, r, iv / 100, false);
    const debit = longG.price - shortG.price;
    const maxPft = atmStrike - otmStrike - debit;
    if (maxPft > 0) {
      results.push({
        symbol, name, market, currentPrice: price,
        setupType: 'Bear Put Spread', direction: 'Bearish',
        strike: atmStrike, strike2: otmStrike, optionType: 'PE',
        expiry: selectExpiryDate(dte), dte, iv, ivPercentile: ivp,
        delta: +(longG.delta - shortG.delta).toFixed(3),
        gamma: +(longG.gamma - shortG.gamma).toFixed(4),
        theta: +(longG.theta - shortG.theta).toFixed(3),
        vega: +(longG.vega - shortG.vega).toFixed(3),
        volume: Math.floor(vol20 * 0.01), openInterest: Math.floor(vol20 * 0.04),
        premiumCollected: 0, maxProfit: +maxPft.toFixed(2), maxLoss: +debit.toFixed(2),
        breakeven: +(atmStrike - debit).toFixed(2),
        riskRewardRatio: +(maxPft / debit).toFixed(2),
        popPercent: Math.min(60, Math.round(35 + Math.abs(trend) * 2)),
        score: Math.min(90, Math.round(45 + Math.abs(trend) * 4 + (ivp < 50 ? 10 : 0))),
        reasoning: `Downtrend ${trend.toFixed(1)}%. Buy ${atmStrike}P/Sell ${otmStrike}P for $${debit.toFixed(2)}. Max profit $${maxPft.toFixed(2)}.`,
        urgency: trend < -5 ? 'Immediate' : 'This Week'
      });
    }

    // Breakdown Long Put
    const bdStrike = roundStrike(price * 0.98, inc);
    const bdG = blackScholesGreeks(price, bdStrike, 45 / 365, r, iv / 100, false);
    results.push({
      symbol, name, market, currentPrice: price,
      setupType: 'Breakdown Long Put', direction: 'Bearish',
      strike: bdStrike, optionType: 'PE',
      expiry: selectExpiryDate(45), dte: 45, iv, ivPercentile: ivp,
      delta: bdG.delta, gamma: bdG.gamma, theta: bdG.theta, vega: bdG.vega,
      volume: Math.floor(vol20 * 0.008), openInterest: Math.floor(vol20 * 0.03),
      premiumCollected: 0, maxProfit: +(price * 0.15).toFixed(2), maxLoss: bdG.price,
      breakeven: +(bdStrike - bdG.price).toFixed(2),
      riskRewardRatio: +((price * 0.12) / bdG.price).toFixed(2),
      popPercent: Math.round(30 + Math.abs(trend) * 2.5),
      score: Math.min(85, Math.round(40 + Math.abs(trend) * 3.5)),
      reasoning: `Sell-off accelerating. Buy ${bdStrike}P at $${bdG.price.toFixed(2)}. Breakeven $${(bdStrike - bdG.price).toFixed(2)}.`,
      urgency: 'This Week'
    });
  }

  // ---- COVERED CALL on stable stocks ----
  if (Math.abs(trend) < 5 && ivp > 30) {
    const ccStrike = roundStrike(price * 1.05, inc);
    const ccG = blackScholesGreeks(price, ccStrike, 30 / 365, r, iv / 100, true);
    results.push({
      symbol, name, market, currentPrice: price,
      setupType: 'Covered Call', direction: 'Neutral',
      strike: ccStrike, optionType: 'CE',
      expiry: selectExpiryDate(30), dte: 30, iv, ivPercentile: ivp,
      delta: ccG.delta, gamma: ccG.gamma, theta: ccG.theta, vega: ccG.vega,
      volume: Math.floor(vol20 * 0.005), openInterest: Math.floor(vol20 * 0.02),
      premiumCollected: ccG.price, maxProfit: +(ccStrike - price + ccG.price).toFixed(2),
      maxLoss: +(price - ccG.price).toFixed(2),
      breakeven: +(price - ccG.price).toFixed(2),
      riskRewardRatio: +((ccStrike - price + ccG.price) / (price * 0.1)).toFixed(2),
      popPercent: Math.min(80, Math.round(55 + ivp * 0.15)),
      score: Math.min(82, Math.round(40 + ivp * 0.2 + (Math.abs(trend) < 3 ? 15 : 5))),
      reasoning: `Sell ${ccStrike} call against shares for $${ccG.price.toFixed(2)} income. ${((ccG.price / price) * 100).toFixed(1)}% return if flat.`,
      urgency: 'This Week'
    });
  }

  // ---- STRADDLE for high-volatility events ----
  if (ivp > 75 && vol20 > volAvg * 1.5) {
    const stStrike = roundStrike(price, inc);
    const stCallG = blackScholesGreeks(price, stStrike, 14 / 365, r, iv / 100, true);
    const stPutG = blackScholesGreeks(price, stStrike, 14 / 365, r, iv / 100, false);
    const totalPrem = stCallG.price + stPutG.price;
    results.push({
      symbol, name, market, currentPrice: price,
      setupType: 'Straddle', direction: 'Neutral',
      strike: stStrike, optionType: 'CE+PE',
      expiry: selectExpiryDate(14), dte: 14, iv, ivPercentile: ivp,
      delta: +(stCallG.delta + stPutG.delta).toFixed(3),
      gamma: +(stCallG.gamma + stPutG.gamma).toFixed(4),
      theta: +(stCallG.theta + stPutG.theta).toFixed(3),
      vega: +(stCallG.vega + stPutG.vega).toFixed(3),
      volume: Math.floor(vol20 * 0.025), openInterest: Math.floor(vol20 * 0.1),
      premiumCollected: +totalPrem.toFixed(2), maxProfit: +(price * 0.3).toFixed(2),
      maxLoss: +totalPrem.toFixed(2),
      breakeven: +(stStrike - totalPrem).toFixed(2), breakeven2: +(stStrike + totalPrem).toFixed(2),
      riskRewardRatio: +((price * 0.2) / totalPrem).toFixed(2),
      popPercent: Math.round(35 + ivp * 0.1),
      score: Math.min(90, Math.round(50 + ivp * 0.2 + (vol20 / volAvg - 1) * 20)),
      reasoning: `Extreme vol spike (${ivp}th pctile). Sell ${stStrike} straddle for $${totalPrem.toFixed(2)}. Expect vol crush post-event.`,
      urgency: 'Immediate'
    });
  }

  return results;
}

async function fetchStockData(symbol: string, keys: ApiKeys): Promise<{ price: number; iv: number; ivHist: number[]; trend: number; vol20: number; volAvg: number } | null> {
  const cleanSym = symbol.replace('.BSE', '.NS');
  if (keys.fmp) {
    try {
      const resp = await fetch(`https://financialmodelingprep.com/api/v3/quote/${cleanSym}?apikey=${keys.fmp}`);
      if (resp.ok) {
        const data = await resp.json();
        if (data[0]) {
          const q = data[0];
          const price = q.price;
          const change = q.changesPercentage || 0;
          const vol = q.volume || 1000000;
          const baseIV = 20 + Math.abs(change) * 3 + (q.earningsAnnouncement ? 10 : 0);
          const ivHist = Array.from({ length: 252 }, () => baseIV * (0.6 + Math.random() * 0.8));
          return { price, iv: baseIV + Math.random() * 10, ivHist, trend: change, vol20: vol, volAvg: vol * 0.8 };
        }
      }
    } catch { /* continue */ }
  }
  return null;
}

function simulateStockData(symbol: string): { price: number; iv: number; ivHist: number[]; trend: number; vol20: number; volAvg: number } {
  const hash = symbol.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const isIndia = symbol.includes('.BSE');
  const basePrice = isIndia ? (500 + (hash % 3000)) : (20 + (hash % 600));
  const price = basePrice * (0.95 + Math.random() * 0.1);
  const trend = (Math.random() - 0.45) * 12;
  const baseIV = 18 + Math.random() * 35 + (Math.abs(trend) > 5 ? 15 : 0);
  const ivHist = Array.from({ length: 252 }, () => baseIV * (0.5 + Math.random() * 1.0));
  const vol20 = Math.floor((isIndia ? 500000 : 3000000) * (0.5 + Math.random()));
  return { price: +price.toFixed(2), iv: +baseIV.toFixed(1), ivHist, trend: +trend.toFixed(2), vol20, volAvg: vol20 * 0.75 };
}

export async function scanFullUniverse(
  keys: ApiKeys,
  onProgress: (p: ScanProgress) => void,
  marketFilter: 'All' | 'US' | 'India' = 'All',
  minScore: number = 65
): Promise<OptionOpportunity[]> {
  let universe: { sym: string; market: 'US' | 'India'; name: string }[] = [];

  const usNames: Record<string, string> = {
    AAPL:'Apple',MSFT:'Microsoft',AMZN:'Amazon',NVDA:'NVIDIA',GOOGL:'Alphabet',META:'Meta',TSLA:'Tesla',
    'BRK.B':'Berkshire',UNH:'UnitedHealth',JNJ:'J&J',V:'Visa',XOM:'ExxonMobil',JPM:'JPMorgan',PG:'P&G',
    MA:'Mastercard',HD:'Home Depot',CVX:'Chevron',MRK:'Merck',ABBV:'AbbVie',LLY:'Eli Lilly',
    PEP:'PepsiCo',KO:'Coca-Cola',AVGO:'Broadcom',COST:'Costco',TMO:'Thermo Fisher',MCD:"McDonald's",
    WMT:'Walmart',CSCO:'Cisco',ACN:'Accenture',ABT:'Abbott',AMD:'AMD',INTC:'Intel',BA:'Boeing',
    NFLX:'Netflix',DIS:'Disney',PYPL:'PayPal',SQ:'Block',COIN:'Coinbase',PLTR:'Palantir',SOFI:'SoFi',
    UBER:'Uber',ABNB:'Airbnb',CRWD:'CrowdStrike',SNOW:'Snowflake',DKNG:'DraftKings',RIVN:'Rivian',
    ARM:'ARM Holdings',SMCI:'Super Micro',MSTR:'MicroStrategy',MU:'Micron',ENPH:'Enphase',FSLR:'First Solar',
    LULU:'Lululemon',CMG:"Chipotle",GS:'Goldman Sachs',BLK:'BlackRock',CAT:'Caterpillar',GE:'GE Aerospace',
    F:'Ford',GM:'General Motors',SNAP:'Snap',PINS:'Pinterest',ROKU:'Roku',RBLX:'Roblox',AI:'C3.ai',
    NET:'Cloudflare',ZS:'Zscaler',PANW:'Palo Alto',DDOG:'Datadog',ON:'ON Semi',MARA:'Marathon Digital',
    RIOT:'Riot Platforms',HOOD:'Robinhood',DASH:'DoorDash',SPOT:'Spotify',CELH:'Celsius',ELF:'e.l.f. Beauty'
  };
  const indNames: Record<string, string> = {
    'RELIANCE.BSE':'Reliance','TCS.BSE':'TCS','HDFCBANK.BSE':'HDFC Bank','INFY.BSE':'Infosys',
    'ICICIBANK.BSE':'ICICI Bank','HINDUNILVR.BSE':'HUL','ITC.BSE':'ITC','SBIN.BSE':'SBI',
    'BHARTIARTL.BSE':'Bharti Airtel','KOTAKBANK.BSE':'Kotak Bank','LT.BSE':'L&T','AXISBANK.BSE':'Axis Bank',
    'TATAMOTORS.BSE':'Tata Motors','BAJFINANCE.BSE':'Bajaj Finance','WIPRO.BSE':'Wipro',
    'SUNPHARMA.BSE':'Sun Pharma','TITAN.BSE':'Titan','MARUTI.BSE':'Maruti','ADANIENT.BSE':'Adani Ent',
    'TATASTEEL.BSE':'Tata Steel','NTPC.BSE':'NTPC','ONGC.BSE':'ONGC','COALINDIA.BSE':'Coal India',
    'HAL.BSE':'HAL','ZOMATO.BSE':'Zomato','IRCTC.BSE':'IRCTC','TATAPOWER.BSE':'Tata Power'
  };

  if (marketFilter !== 'India') {
    SP500_OPTIONS.forEach(s => universe.push({ sym: s, market: 'US', name: usNames[s] || s }));
  }
  if (marketFilter !== 'US') {
    NIFTY_OPTIONS.forEach(s => universe.push({ sym: s, market: 'India', name: indNames[s] || s.replace('.BSE', '') }));
  }

  const allOpps: OptionOpportunity[] = [];
  const batchSize = 5;

  for (let i = 0; i < universe.length; i += batchSize) {
    const batch = universe.slice(i, i + batchSize);
    const promises = batch.map(async (stock) => {
      const data = await fetchStockData(stock.sym, keys) || simulateStockData(stock.sym);
      return generateSetups(stock.sym, stock.name, stock.market, data.price, data.iv, data.ivHist, data.trend, data.vol20, data.volAvg);
    });
    const results = await Promise.all(promises);
    results.forEach(r => allOpps.push(...r));
    onProgress({ current: Math.min(i + batchSize, universe.length), total: universe.length, currentSymbol: batch[batch.length - 1].sym, found: allOpps.filter(o => o.score >= minScore).length });
    if (i + batchSize < universe.length) await new Promise(res => setTimeout(res, keys.fmp ? 250 : 10));
  }

  return allOpps.filter(o => o.score >= minScore).sort((a, b) => b.score - a.score);
}
