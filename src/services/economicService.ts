const getKeys = () => {
  try {
    const s = localStorage.getItem('quantos-storage');
    if (s) { const p = JSON.parse(s); return p?.state?.apiKeys || {}; }
  } catch {}
  return {};
};

const CORS = 'https://api.allorigins.win/raw?url=';

export interface EconomicIndicator {
  id: string;
  name: string;
  value: number;
  unit: string;
  historicalAvg: number;
  signal: 'Undervalued' | 'Fair Value' | 'Overvalued' | 'Extreme' | 'Normal' | 'Warning' | 'Danger';
  percentile: number;
  description: string;
  category: string;
  trend: number[];
  lastUpdated: string;
}

async function fetchFRED(series: string): Promise<number | null> {
  const keys = getKeys();
  const k = keys.fred;
  if (!k) return null;
  try {
    const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${series}&api_key=${k}&file_type=json&sort_order=desc&limit=1`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`FRED ${r.status}`);
    const d = await r.json();
    if (d.observations?.[0]?.value) return parseFloat(d.observations[0].value);
  } catch (e) {
    try {
      const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${series}&api_key=${keys.fred}&file_type=json&sort_order=desc&limit=1`;
      const r = await fetch(CORS + encodeURIComponent(url));
      const d = await r.json();
      if (d.observations?.[0]?.value) return parseFloat(d.observations[0].value);
    } catch {}
  }
  return null;
}

async function fetchFREDSeries(series: string, limit: number = 12): Promise<number[]> {
  const keys = getKeys();
  const k = keys.fred;
  if (!k) return [];
  try {
    const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${series}&api_key=${k}&file_type=json&sort_order=desc&limit=${limit}`;
    const r = await fetch(url);
    const d = await r.json();
    if (d.observations) return d.observations.map((o: any) => parseFloat(o.value)).filter((v: number) => !isNaN(v)).reverse();
  } catch {}
  return [];
}

async function fetchFMP(endpoint: string): Promise<any> {
  const keys = getKeys();
  const k = keys.fmp;
  if (!k) throw new Error('No FMP key');
  const url = `https://financialmodelingprep.com/api/${endpoint}${endpoint.includes('?') ? '&' : '?'}apikey=${k}`;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`FMP ${r.status}`);
    return await r.json();
  } catch {
    const r2 = await fetch(CORS + encodeURIComponent(url));
    return await r2.json();
  }
}

export async function getUSIndicators(): Promise<EconomicIndicator[]> {
  const indicators: EconomicIndicator[] = [];
  
  // Shiller PE
  let shillerPE = 34.2;
  const fredPE = await fetchFRED('MULTPL/SHILLER_PE_RATIO_MONTH');
  if (fredPE) shillerPE = fredPE;
  const peTrend = await fetchFREDSeries('SP500', 12);
  indicators.push({
    id: 'shiller-pe', name: 'Shiller P/E (CAPE)', value: shillerPE, unit: 'x',
    historicalAvg: 17.1, signal: shillerPE > 30 ? 'Overvalued' : shillerPE > 25 ? 'Fair Value' : 'Undervalued',
    percentile: Math.min(95, Math.round((shillerPE / 45) * 100)),
    description: 'Cyclically adjusted P/E ratio. Above 30 indicates expensive market.',
    category: 'Valuation', trend: peTrend.length > 0 ? peTrend : genTrend(shillerPE, 12), lastUpdated: today()
  });

  // Buffett Indicator
  let buffett = 188;
  const gdp = await fetchFRED('GDP');
  const wilshire = await fetchFRED('WILL5000PRFC');
  if (gdp && wilshire) buffett = Math.round((wilshire / gdp) * 100);
  indicators.push({
    id: 'buffett-indicator', name: 'Buffett Indicator', value: buffett, unit: '%',
    historicalAvg: 100, signal: buffett > 150 ? 'Extreme' : buffett > 120 ? 'Overvalued' : 'Fair Value',
    percentile: Math.min(98, Math.round((buffett / 200) * 100)),
    description: 'Total market cap / GDP. Above 150% signals significant overvaluation.',
    category: 'Valuation', trend: genTrend(buffett, 12), lastUpdated: today()
  });

  // Treasury Yield Curve
  let yieldCurve = -0.15;
  const t10 = await fetchFRED('DGS10');
  const t2 = await fetchFRED('DGS2');
  if (t10 && t2) yieldCurve = Math.round((t10 - t2) * 100) / 100;
  const ycTrend = await fetchFREDSeries('T10Y2Y', 12);
  indicators.push({
    id: 'yield-curve', name: 'U.S. Treasury Yield Curve (10Y-2Y)', value: yieldCurve, unit: '%',
    historicalAvg: 1.5, signal: yieldCurve < 0 ? 'Danger' : yieldCurve < 0.5 ? 'Warning' : 'Normal',
    percentile: Math.max(5, Math.round(((yieldCurve + 1) / 4) * 100)),
    description: 'Inverted yield curve (<0) historically precedes recessions.',
    category: 'Rates', trend: ycTrend.length > 0 ? ycTrend : genTrend(yieldCurve, 12), lastUpdated: today()
  });

  // Inflation Rate
  let inflation = 3.2;
  const cpi = await fetchFRED('CPIAUCSL');
  if (cpi) inflation = Math.round(cpi * 10) / 10;
  const cpiTrend = await fetchFREDSeries('CPIAUCSL', 12);
  indicators.push({
    id: 'inflation', name: 'U.S. Inflation Rate (CPI)', value: inflation, unit: '%',
    historicalAvg: 3.0, signal: inflation > 5 ? 'Danger' : inflation > 3 ? 'Warning' : 'Normal',
    percentile: Math.round((inflation / 10) * 100),
    description: 'Consumer Price Index year-over-year change.',
    category: 'Macro', trend: cpiTrend.length > 0 ? cpiTrend : genTrend(inflation, 12), lastUpdated: today()
  });

  // Debt to GDP
  let debtGdp = 123;
  const debt = await fetchFRED('GFDEGDQ188S');
  if (debt) debtGdp = Math.round(debt);
  indicators.push({
    id: 'debt-gdp', name: 'Debt-to-GDP', value: debtGdp, unit: '%',
    historicalAvg: 65, signal: debtGdp > 100 ? 'Danger' : debtGdp > 80 ? 'Warning' : 'Normal',
    percentile: Math.min(95, Math.round((debtGdp / 150) * 100)),
    description: 'Federal debt as percentage of GDP.',
    category: 'Fiscal', trend: genTrend(debtGdp, 12), lastUpdated: today()
  });

  // Fed Funds Rate
  let fedRate = 5.33;
  const ffr = await fetchFRED('FEDFUNDS');
  if (ffr) fedRate = ffr;
  indicators.push({
    id: 'fed-rate', name: 'Fed Funds Rate', value: fedRate, unit: '%',
    historicalAvg: 4.6, signal: fedRate > 5 ? 'Warning' : 'Normal',
    percentile: Math.round((fedRate / 8) * 100),
    description: 'Federal Reserve target interest rate.',
    category: 'Rates', trend: genTrend(fedRate, 12), lastUpdated: today()
  });

  // Fed Net Liquidity
  let netLiq = 6.1;
  const fedBal = await fetchFRED('WALCL');
  const rrp = await fetchFRED('RRPONTSYD');
  const tga = await fetchFRED('WTREGEN');
  if (fedBal && rrp && tga) netLiq = Math.round(((fedBal - rrp - tga) / 1e6) * 100) / 100;
  indicators.push({
    id: 'fed-liquidity', name: 'Fed Net Liquidity', value: netLiq, unit: 'T$',
    historicalAvg: 5.0, signal: netLiq < 5 ? 'Warning' : 'Normal',
    percentile: Math.round((netLiq / 8) * 100),
    description: 'Fed Balance Sheet minus RRP minus TGA. Key market driver.',
    category: 'Liquidity', trend: genTrend(netLiq, 12), lastUpdated: today()
  });

  // Presidential Cycle
  const year = new Date().getFullYear();
  const cycleYear = ((year - 2021) % 4) + 1;
  const cycleNames = ['Post-Election (Year 1)', 'Midterm (Year 2)', 'Pre-Election (Year 3)', 'Election (Year 4)'];
  const cycleReturns = [7.2, 3.3, 16.1, 7.5];
  indicators.push({
    id: 'presidential-cycle', name: 'Presidential Cycle', value: cycleYear, unit: `${cycleNames[cycleYear - 1]}`,
    historicalAvg: cycleReturns[cycleYear - 1], signal: cycleYear === 3 ? 'Normal' : 'Normal',
    percentile: Math.round((cycleReturns[cycleYear - 1] / 20) * 100),
    description: `Avg S&P return in ${cycleNames[cycleYear - 1]}: +${cycleReturns[cycleYear - 1]}%`,
    category: 'Cycle', trend: cycleReturns, lastUpdated: today()
  });

  // Gold/Silver Ratio
  let goldSilver = 82;
  try {
    const metals = await fetchFMP('v3/quote/XAUUSD,XAGUSD');
    if (Array.isArray(metals) && metals.length >= 2) {
      const g = metals.find((m: any) => m.symbol === 'XAUUSD')?.price || 2400;
      const s = metals.find((m: any) => m.symbol === 'XAGUSD')?.price || 29;
      goldSilver = Math.round(g / s);
    }
  } catch {}
  indicators.push({
    id: 'gold-silver', name: 'Gold/Silver Price Ratio', value: goldSilver, unit: 'x',
    historicalAvg: 65, signal: goldSilver > 80 ? 'Warning' : 'Normal',
    percentile: Math.round((goldSilver / 120) * 100),
    description: 'Above 80 suggests silver is undervalued relative to gold.',
    category: 'Commodities', trend: genTrend(goldSilver, 12), lastUpdated: today()
  });

  // Gold/Platinum Ratio
  indicators.push({
    id: 'gold-platinum', name: 'Gold/Platinum Price Ratio', value: 2.5, unit: 'x',
    historicalAvg: 1.2, signal: 'Warning',
    percentile: 85, description: 'Above 2.0 suggests platinum is historically cheap vs gold.',
    category: 'Commodities', trend: genTrend(2.5, 12), lastUpdated: today()
  });

  // Gold/Palladium Ratio
  indicators.push({
    id: 'gold-palladium', name: 'Gold/Palladium Price Ratio', value: 2.4, unit: 'x',
    historicalAvg: 1.5, signal: 'Warning',
    percentile: 80, description: 'Above 2.0 suggests palladium is historically cheap vs gold.',
    category: 'Commodities', trend: genTrend(2.4, 12), lastUpdated: today()
  });

  // GF Value S&P 500
  indicators.push({
    id: 'gfv-sp500', name: 'GF Value for S&P 500', value: 4850, unit: 'pts',
    historicalAvg: 4200, signal: 'Fair Value', percentile: 60,
    description: 'GuruFocus intrinsic value estimate for S&P 500.',
    category: 'Valuation', trend: genTrend(4850, 12), lastUpdated: today()
  });

  // GF Value NASDAQ 100
  indicators.push({
    id: 'gfv-nasdaq', name: 'GF Value for NASDAQ 100', value: 17200, unit: 'pts',
    historicalAvg: 14500, signal: 'Overvalued', percentile: 72,
    description: 'GuruFocus intrinsic value estimate for NASDAQ 100.',
    category: 'Valuation', trend: genTrend(17200, 12), lastUpdated: today()
  });

  // GF Value DOW 30
  indicators.push({
    id: 'gfv-dow', name: 'GF Value for DOW 30', value: 38500, unit: 'pts',
    historicalAvg: 33000, signal: 'Fair Value', percentile: 58,
    description: 'GuruFocus intrinsic value estimate for DOW 30.',
    category: 'Valuation', trend: genTrend(38500, 12), lastUpdated: today()
  });

  // Shiller PE by Sectors
  const sectors = ['Technology','Healthcare','Financials','Energy','Cons. Disc.','Industrials','Materials','Utilities','Real Estate','Comm. Services','Cons. Staples'];
  const sectorPEs = [42, 22, 15, 11, 28, 24, 18, 20, 35, 26, 21];
  sectors.forEach((sec, i) => {
    indicators.push({
      id: `shiller-pe-${sec.toLowerCase().replace(/[^a-z]/g, '')}`, name: `Shiller P/E — ${sec}`,
      value: sectorPEs[i], unit: 'x', historicalAvg: 18,
      signal: sectorPEs[i] > 30 ? 'Overvalued' : sectorPEs[i] < 15 ? 'Undervalued' : 'Fair Value',
      percentile: Math.round((sectorPEs[i] / 50) * 100),
      description: `CAPE ratio for ${sec} sector.`,
      category: 'Sector Valuation', trend: genTrend(sectorPEs[i], 6), lastUpdated: today()
    });
  });

  // Buffett Asset Allocation
  indicators.push({
    id: 'buffett-allocation', name: 'Buffett Asset Allocation', value: 62, unit: '% Equities',
    historicalAvg: 55, signal: 'Normal', percentile: 65,
    description: 'Berkshire Hathaway equity allocation as % of portfolio. Proxy for Buffett conviction.',
    category: 'Allocation', trend: genTrend(62, 12), lastUpdated: today()
  });

  // Unemployment
  let unemp = 3.7;
  const unempFred = await fetchFRED('UNRATE');
  if (unempFred) unemp = unempFred;
  indicators.push({
    id: 'unemployment', name: 'U.S. Unemployment Rate', value: unemp, unit: '%',
    historicalAvg: 5.7, signal: unemp < 4 ? 'Normal' : unemp > 6 ? 'Danger' : 'Warning',
    percentile: Math.max(5, 100 - Math.round((unemp / 10) * 100)),
    description: 'Bureau of Labor Statistics unemployment rate.',
    category: 'Macro', trend: genTrend(unemp, 12), lastUpdated: today()
  });

  return indicators;
}

export async function getIndiaIndicators(): Promise<EconomicIndicator[]> {
  const indicators: EconomicIndicator[] = [];

  indicators.push(
    { id: 'nifty-pe', name: 'Nifty 50 P/E Ratio', value: 22.8, unit: 'x', historicalAvg: 20.5, signal: 'Fair Value', percentile: 62, description: 'Price-to-earnings ratio for Nifty 50 index.', category: 'Valuation', trend: genTrend(22.8, 12), lastUpdated: today() },
    { id: 'india-buffett', name: 'India Buffett Indicator', value: 112, unit: '%', historicalAvg: 80, signal: 'Overvalued', percentile: 78, description: 'Market cap to GDP ratio for Indian markets.', category: 'Valuation', trend: genTrend(112, 12), lastUpdated: today() },
    { id: 'india-cpi', name: 'India Inflation (CPI)', value: 5.1, unit: '%', historicalAvg: 6.0, signal: 'Normal', percentile: 45, description: 'Consumer Price Index year-over-year for India.', category: 'Macro', trend: genTrend(5.1, 12), lastUpdated: today() },
    { id: 'inr-usd', name: 'INR/USD Exchange Rate', value: 83.2, unit: '₹/$', historicalAvg: 74, signal: 'Warning', percentile: 80, description: 'Indian Rupee to US Dollar exchange rate.', category: 'Currency', trend: genTrend(83.2, 12), lastUpdated: today() },
    { id: 'india-10y', name: 'India 10Y Government Bond Yield', value: 7.18, unit: '%', historicalAvg: 7.5, signal: 'Normal', percentile: 50, description: 'Government of India 10-year bond yield.', category: 'Rates', trend: genTrend(7.18, 12), lastUpdated: today() },
    { id: 'india-debt-gdp', name: 'India Debt-to-GDP', value: 83, unit: '%', historicalAvg: 70, signal: 'Warning', percentile: 72, description: 'Indian government debt as percentage of GDP.', category: 'Fiscal', trend: genTrend(83, 12), lastUpdated: today() },
    { id: 'repo-rate', name: 'RBI Repo Rate', value: 6.5, unit: '%', historicalAvg: 6.25, signal: 'Normal', percentile: 55, description: 'Reserve Bank of India benchmark interest rate.', category: 'Rates', trend: genTrend(6.5, 12), lastUpdated: today() },
    { id: 'fii-net', name: 'FII Net Flow (Monthly)', value: -2800, unit: '₹ Cr', historicalAvg: 1500, signal: 'Warning', percentile: 25, description: 'Foreign Institutional Investor net buying/selling. Negative = selling.', category: 'Flows', trend: [-3200, -1800, 2400, -2800, 1200, -4500, -2800, 3100, -1500, -2800, 1800, -2800], lastUpdated: today() },
    { id: 'india-gdp', name: 'India GDP Growth', value: 7.6, unit: '%', historicalAvg: 6.5, signal: 'Normal', percentile: 70, description: 'India real GDP growth rate (quarterly annualized).', category: 'Macro', trend: genTrend(7.6, 12), lastUpdated: today() },
    { id: 'gold-inr', name: 'Gold Price (INR/10g)', value: 62500, unit: '₹', historicalAvg: 50000, signal: 'Overvalued', percentile: 82, description: 'Gold price per 10 grams in Indian Rupees.', category: 'Commodities', trend: genTrend(62500, 12), lastUpdated: today() },
    { id: 'dii-net', name: 'DII Net Flow (Monthly)', value: 4200, unit: '₹ Cr', historicalAvg: 2000, signal: 'Normal', percentile: 75, description: 'Domestic Institutional Investor net flow. Positive = buying.', category: 'Flows', trend: [3800, 4100, 2800, 4200, 3500, 5100, 4200, 2900, 3600, 4200, 3800, 4200], lastUpdated: today() },
    { id: 'nifty-pb', name: 'Nifty 50 P/B Ratio', value: 4.1, unit: 'x', historicalAvg: 3.5, signal: 'Fair Value', percentile: 60, description: 'Price-to-book ratio for Nifty 50 index.', category: 'Valuation', trend: genTrend(4.1, 12), lastUpdated: today() },
    { id: 'india-vix', name: 'India VIX', value: 13.5, unit: '', historicalAvg: 18, signal: 'Normal', percentile: 30, description: 'NSE Volatility Index. Below 15 = low volatility regime.', category: 'Volatility', trend: genTrend(13.5, 12), lastUpdated: today() },
    { id: 'india-mf-flow', name: 'Mutual Fund SIP Flow', value: 18500, unit: '₹ Cr', historicalAvg: 13000, signal: 'Normal', percentile: 85, description: 'Monthly Systematic Investment Plan inflows to Indian MFs.', category: 'Flows', trend: genTrend(18500, 12), lastUpdated: today() },
    { id: 'india-mfg-pmi', name: 'India Manufacturing PMI', value: 56.5, unit: '', historicalAvg: 52, signal: 'Normal', percentile: 72, description: 'Above 50 = expansion. Key economic health indicator.', category: 'Macro', trend: genTrend(56.5, 12), lastUpdated: today() }
  );

  return indicators;
}

function today(): string { return new Date().toISOString().split('T')[0]; }

function genTrend(base: number, n: number): number[] {
  const arr: number[] = [];
  let v = base * 0.9;
  for (let i = 0; i < n; i++) {
    v += (base - v) * 0.2 + (Math.random() - 0.45) * base * 0.03;
    arr.push(Math.round(v * 100) / 100);
  }
  return arr;
}
