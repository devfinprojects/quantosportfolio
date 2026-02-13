import { useState, useEffect } from 'react';
import { getUSIndicators, getIndiaIndicators } from '../services/economicService';
import type { EconomicIndicator } from '../services/economicService';
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';
import { RefreshCw, Globe, TrendingUp, TrendingDown, AlertTriangle, ArrowUpDown } from 'lucide-react';

export default function EconomicIndicators() {
  const [region, setRegion] = useState<'US' | 'India'>('US');
  const [indicators, setIndicators] = useState<EconomicIndicator[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'percentile' | 'signal'>('name');

  const load = async () => {
    setLoading(true);
    try {
      const data = region === 'US' ? await getUSIndicators() : await getIndiaIndicators();
      setIndicators(data);
    } catch (e) { console.error('Economic indicators error:', e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [region]);

  const categories = ['All', ...new Set(indicators.map(i => i.category))];

  const filtered = indicators
    .filter(i => categoryFilter === 'All' || i.category === categoryFilter)
    .sort((a, b) => {
      if (sortBy === 'percentile') return b.percentile - a.percentile;
      if (sortBy === 'signal') return signalOrder(a.signal) - signalOrder(b.signal);
      return a.name.localeCompare(b.name);
    });

  const signalColor = (s: string) => {
    if (s === 'Undervalued' || s === 'Normal') return 'bg-green-900/50 text-green-400 border-green-800/50';
    if (s === 'Fair Value') return 'bg-blue-900/50 text-blue-400 border-blue-800/50';
    if (s === 'Overvalued' || s === 'Warning') return 'bg-yellow-900/50 text-yellow-400 border-yellow-800/50';
    if (s === 'Extreme' || s === 'Danger') return 'bg-red-900/50 text-red-400 border-red-800/50';
    return 'bg-gray-700 text-gray-400 border-gray-600';
  };

  const percentileBarColor = (p: number) => {
    if (p >= 80) return 'bg-red-500';
    if (p >= 60) return 'bg-yellow-500';
    if (p >= 40) return 'bg-blue-500';
    return 'bg-green-500';
  };

  const overviewStats = () => {
    const danger = indicators.filter(i => i.signal === 'Danger' || i.signal === 'Extreme').length;
    const warning = indicators.filter(i => i.signal === 'Warning' || i.signal === 'Overvalued').length;
    const normal = indicators.filter(i => i.signal === 'Normal' || i.signal === 'Fair Value' || i.signal === 'Undervalued').length;
    const avgPercentile = indicators.length > 0 ? Math.round(indicators.reduce((s, i) => s + i.percentile, 0) / indicators.length) : 0;
    return { danger, warning, normal, avgPercentile };
  };

  const stats = overviewStats();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Globe className="text-cyan-400" size={28} />Economic Indicators
          </h1>
          <p className="text-gray-400 text-sm mt-1">Macro valuation, rates, liquidity, and commodities — institutional grade</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-gray-800 rounded-lg overflow-hidden">
            <button onClick={() => setRegion('US')} className={`px-4 py-2 text-sm font-medium ${region === 'US' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}>🇺🇸 United States</button>
            <button onClick={() => setRegion('India')} className={`px-4 py-2 text-sm font-medium ${region === 'India' ? 'bg-orange-600 text-white' : 'text-gray-400 hover:text-white'}`}>🇮🇳 India</button>
          </div>
          <button onClick={load} disabled={loading} className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg flex items-center gap-2 disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-xs">Total Indicators</p>
          <p className="text-2xl font-bold text-white">{indicators.length}</p>
        </div>
        <div className="bg-gray-900 border border-green-900/50 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-xs">Normal / Undervalued</p>
          <p className="text-2xl font-bold text-green-400">{stats.normal}</p>
        </div>
        <div className="bg-gray-900 border border-yellow-900/50 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-xs">Warning / Overvalued</p>
          <p className="text-2xl font-bold text-yellow-400">{stats.warning}</p>
        </div>
        <div className="bg-gray-900 border border-red-900/50 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-xs">Danger / Extreme</p>
          <p className="text-2xl font-bold text-red-400">{stats.danger}</p>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-gray-400 text-sm">Category:</span>
          {categories.map(c => (
            <button key={c} onClick={() => setCategoryFilter(c)} className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${categoryFilter === c ? 'bg-cyan-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>{c}</button>
          ))}
          <div className="ml-auto flex items-center gap-2">
            <ArrowUpDown size={14} className="text-gray-500" />
            <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} className="bg-gray-800 border border-gray-700 rounded text-white text-xs px-2 py-1.5">
              <option value="name">Name</option>
              <option value="percentile">Percentile</option>
              <option value="signal">Signal</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-16 text-center text-gray-500">
          <RefreshCw className="animate-spin mx-auto mb-3" size={28} />
          <p>Loading {region} economic indicators...</p>
          <p className="text-xs mt-1">Fetching from FRED, FMP, and macro data sources</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map(ind => (
            <div key={ind.id} className="bg-gray-900 border border-gray-800 rounded-xl p-4 hover:border-gray-700 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-semibold text-sm truncate">{ind.name}</h3>
                  <span className="text-gray-500 text-xs">{ind.category}</span>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-bold border ${signalColor(ind.signal)}`}>{ind.signal}</span>
              </div>

              <div className="flex items-end justify-between mb-3">
                <div>
                  <p className="text-3xl font-bold text-white font-mono">
                    {typeof ind.value === 'number' && ind.value > 1000 ? ind.value.toLocaleString() : ind.value}
                    <span className="text-gray-400 text-sm ml-1">{ind.unit}</span>
                  </p>
                  <p className="text-gray-500 text-xs mt-0.5">
                    Historical avg: {typeof ind.historicalAvg === 'number' && ind.historicalAvg > 1000 ? ind.historicalAvg.toLocaleString() : ind.historicalAvg} {ind.unit}
                    {ind.value > ind.historicalAvg ? (
                      <TrendingUp className="inline ml-1 text-red-400" size={12} />
                    ) : (
                      <TrendingDown className="inline ml-1 text-green-400" size={12} />
                    )}
                  </p>
                </div>
                {ind.trend.length > 0 && (
                  <div className="w-20 h-10">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={ind.trend.map((v, i) => ({ i, v }))}>
                        <defs>
                          <linearGradient id={`grad-${ind.id}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={ind.signal === 'Danger' || ind.signal === 'Extreme' ? '#ef4444' : ind.signal === 'Warning' || ind.signal === 'Overvalued' ? '#eab308' : '#22c55e'} stopOpacity={0.3} />
                            <stop offset="100%" stopColor="transparent" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <Tooltip content={() => null} />
                        <Area type="monotone" dataKey="v" stroke={ind.signal === 'Danger' || ind.signal === 'Extreme' ? '#ef4444' : ind.signal === 'Warning' || ind.signal === 'Overvalued' ? '#eab308' : '#22c55e'} fill={`url(#grad-${ind.id})`} strokeWidth={1.5} dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="mb-2">
                <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                  <span>Percentile</span>
                  <span className="font-mono">{ind.percentile}%</span>
                </div>
                <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${percentileBarColor(ind.percentile)}`} style={{ width: `${ind.percentile}%` }} />
                </div>
              </div>

              <p className="text-gray-500 text-xs leading-relaxed">{ind.description}</p>
              <p className="text-gray-600 text-xs mt-1">Updated: {ind.lastUpdated}</p>
            </div>
          ))}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center text-gray-500">
          <AlertTriangle className="mx-auto mb-2" size={24} />No indicators found for selected category.
        </div>
      )}
    </div>
  );
}

function signalOrder(signal: string): number {
  const order: Record<string, number> = { 'Danger': 0, 'Extreme': 1, 'Warning': 2, 'Overvalued': 3, 'Fair Value': 4, 'Normal': 5, 'Undervalued': 6 };
  return order[signal] ?? 4;
}
