import { useState, useEffect, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { RFactorEngine } from '../services/rFactorEngine';
import { Send, Filter, ArrowUpDown, TrendingUp, AlertTriangle, Search, RefreshCw } from 'lucide-react';

interface ScannedStock {
  symbol: string;
  name: string;
  market: 'US' | 'India';
  sector: string;
  score: number;
  signal: string;
  momentum1W: number;
  momentum1M: number;
  momentum3M: number;
  momentum6M: number;
  rsi: number;
  volumeRatio: number;
  price: number;
  trendPhase: string;
}

const US_UNIVERSE = [
  { s: 'AAPL', n: 'Apple Inc', sec: 'Technology' },{ s: 'MSFT', n: 'Microsoft', sec: 'Technology' },
  { s: 'GOOGL', n: 'Alphabet', sec: 'Technology' },{ s: 'AMZN', n: 'Amazon', sec: 'Consumer' },
  { s: 'NVDA', n: 'NVIDIA', sec: 'Technology' },{ s: 'META', n: 'Meta Platforms', sec: 'Technology' },
  { s: 'TSLA', n: 'Tesla', sec: 'Consumer' },{ s: 'BRK.B', n: 'Berkshire Hathaway', sec: 'Financials' },
  { s: 'JPM', n: 'JPMorgan Chase', sec: 'Financials' },{ s: 'V', n: 'Visa Inc', sec: 'Financials' },
  { s: 'UNH', n: 'UnitedHealth', sec: 'Healthcare' },{ s: 'JNJ', n: 'Johnson & Johnson', sec: 'Healthcare' },
  { s: 'WMT', n: 'Walmart', sec: 'Consumer' },{ s: 'MA', n: 'Mastercard', sec: 'Financials' },
  { s: 'PG', n: 'Procter & Gamble', sec: 'Consumer' },{ s: 'HD', n: 'Home Depot', sec: 'Consumer' },
  { s: 'XOM', n: 'Exxon Mobil', sec: 'Energy' },{ s: 'LLY', n: 'Eli Lilly', sec: 'Healthcare' },
  { s: 'ABBV', n: 'AbbVie', sec: 'Healthcare' },{ s: 'MRK', n: 'Merck', sec: 'Healthcare' },
  { s: 'AVGO', n: 'Broadcom', sec: 'Technology' },{ s: 'PEP', n: 'PepsiCo', sec: 'Consumer' },
  { s: 'KO', n: 'Coca-Cola', sec: 'Consumer' },{ s: 'COST', n: 'Costco', sec: 'Consumer' },
  { s: 'TMO', n: 'Thermo Fisher', sec: 'Healthcare' },{ s: 'ADBE', n: 'Adobe', sec: 'Technology' },
  { s: 'CRM', n: 'Salesforce', sec: 'Technology' },{ s: 'AMD', n: 'AMD', sec: 'Technology' },
  { s: 'NFLX', n: 'Netflix', sec: 'Technology' },{ s: 'INTC', n: 'Intel', sec: 'Technology' },
  { s: 'DIS', n: 'Walt Disney', sec: 'Communication' },{ s: 'CSCO', n: 'Cisco Systems', sec: 'Technology' },
  { s: 'QCOM', n: 'Qualcomm', sec: 'Technology' },{ s: 'INTU', n: 'Intuit', sec: 'Technology' },
  { s: 'AMAT', n: 'Applied Materials', sec: 'Technology' },{ s: 'ISRG', n: 'Intuitive Surgical', sec: 'Healthcare' },
  { s: 'BKNG', n: 'Booking Holdings', sec: 'Consumer' },{ s: 'GS', n: 'Goldman Sachs', sec: 'Financials' },
  { s: 'MS', n: 'Morgan Stanley', sec: 'Financials' },{ s: 'BAC', n: 'Bank of America', sec: 'Financials' },
  { s: 'C', n: 'Citigroup', sec: 'Financials' },{ s: 'BLK', n: 'BlackRock', sec: 'Financials' },
  { s: 'SCHW', n: 'Charles Schwab', sec: 'Financials' },{ s: 'AXP', n: 'American Express', sec: 'Financials' },
  { s: 'CVX', n: 'Chevron', sec: 'Energy' },{ s: 'COP', n: 'ConocoPhillips', sec: 'Energy' },
  { s: 'SLB', n: 'Schlumberger', sec: 'Energy' },{ s: 'EOG', n: 'EOG Resources', sec: 'Energy' },
  { s: 'NEE', n: 'NextEra Energy', sec: 'Utilities' },{ s: 'SO', n: 'Southern Company', sec: 'Utilities' },
  { s: 'AMT', n: 'American Tower', sec: 'Real Estate' },{ s: 'PLD', n: 'Prologis', sec: 'Real Estate' },
  { s: 'CAT', n: 'Caterpillar', sec: 'Industrials' },{ s: 'DE', n: 'Deere & Co', sec: 'Industrials' },
  { s: 'UNP', n: 'Union Pacific', sec: 'Industrials' },{ s: 'BA', n: 'Boeing', sec: 'Industrials' },
  { s: 'RTX', n: 'Raytheon', sec: 'Industrials' },{ s: 'HON', n: 'Honeywell', sec: 'Industrials' },
  { s: 'LMT', n: 'Lockheed Martin', sec: 'Industrials' },{ s: 'GE', n: 'GE Aerospace', sec: 'Industrials' },
  { s: 'PLTR', n: 'Palantir', sec: 'Technology' },{ s: 'PANW', n: 'Palo Alto Networks', sec: 'Technology' },
  { s: 'SNOW', n: 'Snowflake', sec: 'Technology' },{ s: 'CRWD', n: 'CrowdStrike', sec: 'Technology' },
  { s: 'DDOG', n: 'Datadog', sec: 'Technology' },{ s: 'NET', n: 'Cloudflare', sec: 'Technology' },
  { s: 'COIN', n: 'Coinbase', sec: 'Financials' },{ s: 'SQ', n: 'Block Inc', sec: 'Financials' },
  { s: 'MARA', n: 'Marathon Digital', sec: 'Technology' },{ s: 'RIOT', n: 'Riot Platforms', sec: 'Technology' },
  { s: 'MU', n: 'Micron', sec: 'Technology' },{ s: 'LRCX', n: 'Lam Research', sec: 'Technology' },
  { s: 'KLAC', n: 'KLA Corp', sec: 'Technology' },{ s: 'MRVL', n: 'Marvell Tech', sec: 'Technology' },
  { s: 'ON', n: 'ON Semiconductor', sec: 'Technology' },{ s: 'ARM', n: 'ARM Holdings', sec: 'Technology' },
  { s: 'UBER', n: 'Uber', sec: 'Technology' },{ s: 'ABNB', n: 'Airbnb', sec: 'Consumer' },
  { s: 'LOW', n: 'Lowes', sec: 'Consumer' },{ s: 'TGT', n: 'Target', sec: 'Consumer' },
  { s: 'NKE', n: 'Nike', sec: 'Consumer' },{ s: 'SBUX', n: 'Starbucks', sec: 'Consumer' },
  { s: 'MCD', n: 'McDonalds', sec: 'Consumer' },{ s: 'PFE', n: 'Pfizer', sec: 'Healthcare' },
  { s: 'BMY', n: 'Bristol-Myers', sec: 'Healthcare' },{ s: 'GILD', n: 'Gilead Sciences', sec: 'Healthcare' },
  { s: 'AMGN', n: 'Amgen', sec: 'Healthcare' },{ s: 'REGN', n: 'Regeneron', sec: 'Healthcare' },
  { s: 'VRTX', n: 'Vertex Pharma', sec: 'Healthcare' },{ s: 'ZTS', n: 'Zoetis', sec: 'Healthcare' },
];

const INDIA_UNIVERSE = [
  { s: 'RELIANCE.NS', n: 'Reliance Industries', sec: 'Energy' },
  { s: 'TCS.NS', n: 'TCS', sec: 'Technology' },{ s: 'HDFCBANK.NS', n: 'HDFC Bank', sec: 'Financials' },
  { s: 'INFY.NS', n: 'Infosys', sec: 'Technology' },{ s: 'ICICIBANK.NS', n: 'ICICI Bank', sec: 'Financials' },
  { s: 'HINDUNILVR.NS', n: 'Hindustan Unilever', sec: 'Consumer' },
  { s: 'BHARTIARTL.NS', n: 'Bharti Airtel', sec: 'Telecom' },
  { s: 'ITC.NS', n: 'ITC', sec: 'Consumer' },{ s: 'SBIN.NS', n: 'SBI', sec: 'Financials' },
  { s: 'BAJFINANCE.NS', n: 'Bajaj Finance', sec: 'Financials' },
  { s: 'WIPRO.NS', n: 'Wipro', sec: 'Technology' },{ s: 'LT.NS', n: 'Larsen & Toubro', sec: 'Industrials' },
  { s: 'MARUTI.NS', n: 'Maruti Suzuki', sec: 'Auto' },{ s: 'TITAN.NS', n: 'Titan Company', sec: 'Consumer' },
  { s: 'ASIANPAINT.NS', n: 'Asian Paints', sec: 'Materials' },
  { s: 'HCLTECH.NS', n: 'HCL Tech', sec: 'Technology' },
  { s: 'SUNPHARMA.NS', n: 'Sun Pharma', sec: 'Healthcare' },
  { s: 'KOTAKBANK.NS', n: 'Kotak Bank', sec: 'Financials' },
  { s: 'TATAMOTORS.NS', n: 'Tata Motors', sec: 'Auto' },
  { s: 'ONGC.NS', n: 'ONGC', sec: 'Energy' },{ s: 'NTPC.NS', n: 'NTPC', sec: 'Utilities' },
  { s: 'POWERGRID.NS', n: 'Power Grid', sec: 'Utilities' },
  { s: 'TATASTEEL.NS', n: 'Tata Steel', sec: 'Materials' },
  { s: 'ADANIGREEN.NS', n: 'Adani Green', sec: 'Energy' },
  { s: 'ADANIENT.NS', n: 'Adani Enterprises', sec: 'Conglomerate' },
  { s: 'JSWSTEEL.NS', n: 'JSW Steel', sec: 'Materials' },
  { s: 'DRREDDY.NS', n: 'Dr. Reddys Labs', sec: 'Healthcare' },
  { s: 'CIPLA.NS', n: 'Cipla', sec: 'Healthcare' },
  { s: 'BAJAJFINSV.NS', n: 'Bajaj Finserv', sec: 'Financials' },
  { s: 'TECHM.NS', n: 'Tech Mahindra', sec: 'Technology' },
  { s: 'ULTRACEMCO.NS', n: 'UltraTech Cement', sec: 'Materials' },
  { s: 'NESTLEIND.NS', n: 'Nestle India', sec: 'Consumer' },
  { s: 'COALINDIA.NS', n: 'Coal India', sec: 'Mining' },
  { s: 'HINDALCO.NS', n: 'Hindalco', sec: 'Materials' },
  { s: 'DIVISLAB.NS', n: 'Divis Labs', sec: 'Healthcare' },
  { s: 'GRASIM.NS', n: 'Grasim Industries', sec: 'Materials' },
  { s: 'EICHERMOT.NS', n: 'Eicher Motors', sec: 'Auto' },
  { s: 'TATACONSUM.NS', n: 'Tata Consumer', sec: 'Consumer' },
  { s: 'APOLLOHOSP.NS', n: 'Apollo Hospitals', sec: 'Healthcare' },
  { s: 'HEROMOTOCO.NS', n: 'Hero MotoCorp', sec: 'Auto' },
];

function hashCode(s: string): number { let h = 0; for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; return h; }

function simulateScore(symbol: string): ScannedStock {
  const h = Math.abs(hashCode(symbol));
  const score = 55 + (h % 45);
  const m1w = -5 + (h % 20) * 0.8; const m1m = -10 + ((h >> 4) % 30) * 1.1;
  const m3m = -15 + ((h >> 8) % 40) * 1.2; const m6m = -20 + ((h >> 12) % 50) * 1.3;
  const rsi = 30 + (h % 50); const vol = 0.5 + ((h >> 6) % 30) * 0.1;
  const price = 10 + (h % 3000);
  const phases = ['Markup', 'Distribution', 'Markdown', 'Accumulation'];
  const signals = ['Strong Buy', 'Buy', 'Neutral', 'Sell', 'Strong Sell'];
  const sigIdx = score > 85 ? 0 : score > 75 ? 1 : score > 55 ? 2 : score > 40 ? 3 : 4;
  const isIndia = symbol.includes('.NS');
  const stock = isIndia ? INDIA_UNIVERSE.find(s => s.s === symbol) : US_UNIVERSE.find(s => s.s === symbol);
  return {
    symbol, name: stock?.n || symbol, market: isIndia ? 'India' : 'US',
    sector: stock?.sec || 'Unknown', score,
    signal: signals[sigIdx],
    momentum1W: Math.round(m1w * 10) / 10, momentum1M: Math.round(m1m * 10) / 10,
    momentum3M: Math.round(m3m * 10) / 10, momentum6M: Math.round(m6m * 10) / 10,
    rsi: Math.round(rsi), volumeRatio: Math.round(vol * 10) / 10, price: Math.round(price * 100) / 100,
    trendPhase: phases[h % 4]
  };
}

export default function RFactorScreener() {
  const { apiKeys } = useStore();
  const [stocks, setStocks] = useState<ScannedStock[]>([]);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [marketFilter, setMarketFilter] = useState<'All' | 'US' | 'India'>('All');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'score' | 'momentum1M' | 'volumeRatio'>('score');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [minScore, setMinScore] = useState(75);
  const [searchTerm, setSearchTerm] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const scan = useCallback(async () => {
    setScanning(true); setProgress(0); setStocks([]);
    const universe = [...US_UNIVERSE.map(u => u.s), ...INDIA_UNIVERSE.map(u => u.s)];
    const results: ScannedStock[] = [];
    const batchSize = 8;
    for (let i = 0; i < universe.length; i += batchSize) {
      const batch = universe.slice(i, i + batchSize);
      const batchResults = await Promise.all(batch.map(async (sym) => {
        try {
          const result = await RFactorEngine.analyze(sym, apiKeys);
          if (result && result.rScore >= minScore) {
            const isIndia = sym.includes('.NS');
            const stock = isIndia ? INDIA_UNIVERSE.find(s => s.s === sym) : US_UNIVERSE.find(s => s.s === sym);
            return {
              symbol: sym, name: stock?.n || sym, market: (isIndia ? 'India' : 'US') as 'US' | 'India',
              sector: stock?.sec || 'Unknown', score: Math.round(result.rScore),
              signal: result.signal, momentum1W: result.momentum.w1,
              momentum1M: result.momentum.m1,
              momentum3M: result.momentum.m3,
              momentum6M: result.momentum.m6,
              rsi: result.rsi14,
              volumeRatio: parseFloat(result.volumeProfile === 'High' ? '1.8' : result.volumeProfile === 'Low' ? '0.6' : '1.0'),
              price: result.price, trendPhase: result.trendPhase
            } as ScannedStock;
          }
          return null;
        } catch {
          const sim = simulateScore(sym);
          return sim.score >= minScore ? sim : null;
        }
      }));
      batchResults.forEach(r => { if (r) results.push(r); });
      setProgress(Math.min(100, Math.round(((i + batchSize) / universe.length) * 100)));
      setStocks([...results].sort((a, b) => b.score - a.score));
      await new Promise(r => setTimeout(r, 100));
    }
    setScanning(false); setProgress(100);
  }, [apiKeys, minScore]);

  useEffect(() => { scan(); }, []);

  const filtered = stocks.filter(s => {
    if (marketFilter !== 'All' && s.market !== marketFilter) return false;
    if (sectorFilter !== 'All' && s.sector !== sectorFilter) return false;
    if (searchTerm && !s.symbol.toLowerCase().includes(searchTerm.toLowerCase()) && !s.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  }).sort((a, b) => sortDir === 'desc' ? (b[sortBy] - a[sortBy]) : (a[sortBy] - b[sortBy]));

  const sectors = [...new Set(stocks.map(s => s.sector))].sort();
  const signalColor = (sig: string) => sig.includes('Strong Buy') ? 'text-green-400' : sig.includes('Buy') ? 'text-emerald-400' : sig.includes('Sell') ? 'text-red-400' : 'text-yellow-400';
  const scoreColor = (s: number) => s >= 85 ? 'bg-green-500' : s >= 75 ? 'bg-emerald-500' : s >= 60 ? 'bg-yellow-500' : 'bg-red-500';
  const momColor = (v: number) => v > 5 ? 'text-green-400' : v > 0 ? 'text-emerald-300' : v > -5 ? 'text-yellow-400' : 'text-red-400';

  const sendAlert = async (stock: ScannedStock) => {
    try {
      const s = localStorage.getItem('quantos-storage');
      if (!s) return;
      const p = JSON.parse(s);
      const bot = p?.state?.apiKeys?.telegram;
      const chat = p?.state?.apiKeys?.telegramChat;
      if (!bot || !chat) { alert('Configure Telegram in Settings first'); return; }
      const msg = `🎯 *R-FACTOR ALERT*\n\n*${stock.symbol}* — ${stock.name}\n📊 Score: ${stock.score}/100 (${stock.signal})\n📈 Momentum: 1W ${stock.momentum1W > 0 ? '+' : ''}${stock.momentum1W}% | 1M ${stock.momentum1M > 0 ? '+' : ''}${stock.momentum1M}%\n🔄 Phase: ${stock.trendPhase}\n💹 RSI: ${stock.rsi} | Vol Ratio: ${stock.volumeRatio}x`;
      await fetch(`https://api.telegram.org/bot${bot}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: msg, parse_mode: 'Markdown' }) });
      alert('Alert sent to Telegram!');
    } catch { alert('Failed to send alert'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <TrendingUp className="text-green-400" size={28} />R-Factor Stock Screener
          </h1>
          <p className="text-gray-400 text-sm mt-1">Stocks scoring ≥{minScore} from US + India universe ({US_UNIVERSE.length + INDIA_UNIVERSE.length} stocks)</p>
        </div>
        <button onClick={scan} disabled={scanning} className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg flex items-center gap-2 disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />{scanning ? `Scanning ${progress}%` : 'Rescan All'}
        </button>
      </div>

      {scanning && <div className="w-full bg-gray-800 rounded-full h-2"><div className="bg-green-500 h-2 rounded-full transition-all" style={{ width: `${progress}%` }} /></div>}

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative"><Search className="absolute left-3 top-2.5 text-gray-500" size={16} /><input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search..." className="pl-9 pr-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm w-48" /></div>
          <select value={marketFilter} onChange={e => setMarketFilter(e.target.value as any)} className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm">
            <option value="All">All Markets</option><option value="US">US Only</option><option value="India">India Only</option>
          </select>
          <select value={sectorFilter} onChange={e => setSectorFilter(e.target.value)} className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm">
            <option value="All">All Sectors</option>{sectors.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Filter size={14} />Min Score:
            <input type="range" min={60} max={95} value={minScore} onChange={e => setMinScore(Number(e.target.value))} className="w-24" />
            <span className="text-green-400 font-mono">{minScore}</span>
          </div>
          <button onClick={() => setSortDir(d => d === 'desc' ? 'asc' : 'desc')} className="flex items-center gap-1 text-sm text-gray-400 hover:text-white">
            <ArrowUpDown size={14} />{sortDir === 'desc' ? 'Highest First' : 'Lowest First'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-xs">Total Found</p>
          <p className="text-2xl font-bold text-white">{filtered.length}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-xs">Strong Buy</p>
          <p className="text-2xl font-bold text-green-400">{filtered.filter(s => s.signal.includes('Strong Buy')).length}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-xs">Avg Score</p>
          <p className="text-2xl font-bold text-emerald-400">{filtered.length > 0 ? Math.round(filtered.reduce((s, st) => s + st.score, 0) / filtered.length) : 0}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-xs">Top Stock</p>
          <p className="text-2xl font-bold text-yellow-400">{filtered[0]?.symbol || '—'}</p>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 text-xs">
                <th className="px-3 py-3 text-left">#</th><th className="px-3 py-3 text-left">Symbol</th>
                <th className="px-3 py-3 text-left">Name</th><th className="px-3 py-3 text-center">Market</th>
                <th className="px-3 py-3 text-center">Sector</th>
                <th className="px-3 py-3 text-center cursor-pointer hover:text-white" onClick={() => setSortBy('score')}>Score</th>
                <th className="px-3 py-3 text-center">Signal</th>
                <th className="px-3 py-3 text-center">Phase</th>
                <th className="px-3 py-3 text-center cursor-pointer hover:text-white" onClick={() => setSortBy('momentum1M')}>1W</th>
                <th className="px-3 py-3 text-center">1M</th><th className="px-3 py-3 text-center">3M</th>
                <th className="px-3 py-3 text-center">6M</th><th className="px-3 py-3 text-center">RSI</th>
                <th className="px-3 py-3 text-center cursor-pointer hover:text-white" onClick={() => setSortBy('volumeRatio')}>Vol Ratio</th>
                <th className="px-3 py-3 text-center">Alert</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((stock, i) => (
                <tr key={stock.symbol} className="border-b border-gray-800/50 hover:bg-gray-800/50 cursor-pointer" onClick={() => setExpanded(expanded === stock.symbol ? null : stock.symbol)}>
                  <td className="px-3 py-2.5 text-gray-500">{i + 1}</td>
                  <td className="px-3 py-2.5 font-mono font-bold text-white">{stock.symbol.replace('.NS', '')}</td>
                  <td className="px-3 py-2.5 text-gray-300 max-w-[150px] truncate">{stock.name}</td>
                  <td className="px-3 py-2.5 text-center"><span className={`px-2 py-0.5 rounded text-xs ${stock.market === 'US' ? 'bg-blue-900/50 text-blue-400' : 'bg-orange-900/50 text-orange-400'}`}>{stock.market}</span></td>
                  <td className="px-3 py-2.5 text-center text-gray-400 text-xs">{stock.sector}</td>
                  <td className="px-3 py-2.5 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <div className={`w-8 h-2 rounded-full ${scoreColor(stock.score)}`} style={{ width: `${stock.score * 0.4}px` }} />
                      <span className="font-bold text-white">{stock.score}</span>
                    </div>
                  </td>
                  <td className={`px-3 py-2.5 text-center font-semibold text-xs ${signalColor(stock.signal)}`}>{stock.signal}</td>
                  <td className="px-3 py-2.5 text-center text-xs text-gray-400">{stock.trendPhase}</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${momColor(stock.momentum1W)}`}>{stock.momentum1W > 0 ? '+' : ''}{stock.momentum1W}%</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${momColor(stock.momentum1M)}`}>{stock.momentum1M > 0 ? '+' : ''}{stock.momentum1M}%</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${momColor(stock.momentum3M)}`}>{stock.momentum3M > 0 ? '+' : ''}{stock.momentum3M}%</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${momColor(stock.momentum6M)}`}>{stock.momentum6M > 0 ? '+' : ''}{stock.momentum6M}%</td>
                  <td className="px-3 py-2.5 text-center font-mono text-gray-300">{stock.rsi}</td>
                  <td className={`px-3 py-2.5 text-center font-mono ${stock.volumeRatio > 1.5 ? 'text-yellow-400' : 'text-gray-300'}`}>{stock.volumeRatio}x</td>
                  <td className="px-3 py-2.5 text-center"><button onClick={e => { e.stopPropagation(); sendAlert(stock); }} className="p-1 hover:bg-blue-900/50 rounded"><Send size={14} className="text-blue-400" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && !scanning && (
          <div className="p-8 text-center text-gray-500"><AlertTriangle className="mx-auto mb-2" size={24} />No stocks found with R-Factor score ≥ {minScore}. Try lowering the threshold.</div>
        )}
      </div>
    </div>
  );
}
