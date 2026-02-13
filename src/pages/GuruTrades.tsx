import { useState, useEffect } from 'react';
import { getInsiderTrades, getPoliticianTrades, getMostHeldByInsiders, sendInsiderAlert, sendPoliticianAlert } from '../services/guruService';
import type { InsiderTrade, PoliticianTrade, InsiderHolding } from '../services/guruService';
import { Send, RefreshCw, TrendingUp, TrendingDown, Users, Building, Filter, AlertTriangle } from 'lucide-react';

type Tab = 'insider' | 'politician' | 'mostheld';

export default function GuruTrades() {
  const [tab, setTab] = useState<Tab>('insider');
  const [market, setMarket] = useState<'US' | 'India'>('US');
  const [insiderTrades, setInsiderTrades] = useState<InsiderTrade[]>([]);
  const [politicianTrades, setPoliticianTrades] = useState<PoliticianTrade[]>([]);
  const [holdings, setHoldings] = useState<InsiderHolding[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<'All' | 'Buy' | 'Sell'>('All');
  const [alertSent, setAlertSent] = useState<Set<string>>(new Set());

  const load = async () => {
    setLoading(true);
    try {
      const [ins, pol, held] = await Promise.all([
        getInsiderTrades(market),
        getPoliticianTrades(),
        getMostHeldByInsiders(market)
      ]);
      setInsiderTrades(ins);
      setPoliticianTrades(pol);
      setHoldings(held);
    } catch (e) { console.error('GuruTrades load error:', e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [market]);

  useEffect(() => {
    const interval = setInterval(load, 120000);
    return () => clearInterval(interval);
  }, [market]);

  const filteredInsider = insiderTrades.filter(t => {
    if (market !== 'US' && market !== 'India') return true;
    if (t.market !== market) return false;
    if (typeFilter === 'Buy' && t.type !== 'Buy') return false;
    if (typeFilter === 'Sell' && t.type !== 'Sell') return false;
    return true;
  });

  const handleInsiderAlert = async (trade: InsiderTrade) => {
    const ok = await sendInsiderAlert(trade);
    if (ok) { setAlertSent(prev => new Set(prev).add(trade.symbol + trade.date)); }
    else { alert('Configure Telegram bot token and chat ID in Settings first.'); }
  };

  const handlePolAlert = async (trade: PoliticianTrade) => {
    const ok = await sendPoliticianAlert(trade);
    if (ok) { setAlertSent(prev => new Set(prev).add(trade.politician + trade.date)); }
    else { alert('Configure Telegram bot token and chat ID in Settings first.'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="text-purple-400" size={28} />Guru Trades & Insider Activity
          </h1>
          <p className="text-gray-400 text-sm mt-1">Real-time insider trades, US politician picks, and institutional holdings</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-gray-800 rounded-lg overflow-hidden">
            <button onClick={() => setMarket('US')} className={`px-4 py-2 text-sm font-medium ${market === 'US' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}>🇺🇸 US</button>
            <button onClick={() => setMarket('India')} className={`px-4 py-2 text-sm font-medium ${market === 'India' ? 'bg-orange-600 text-white' : 'text-gray-400 hover:text-white'}`}>🇮🇳 India</button>
          </div>
          <button onClick={load} disabled={loading} className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg flex items-center gap-2 disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />Refresh
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        {(['insider', 'politician', 'mostheld'] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'}`}>
            {t === 'insider' ? '🔍 Insider Trades' : t === 'politician' ? '🏛️ Politician Picks' : '📊 Most Held by Insiders'}
          </button>
        ))}
      </div>

      {tab === 'insider' && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Filter size={14} className="text-gray-500" />
            {(['All', 'Buy', 'Sell'] as const).map(f => (
              <button key={f} onClick={() => setTypeFilter(f)} className={`px-3 py-1.5 rounded text-xs font-medium ${typeFilter === f ? (f === 'Buy' ? 'bg-green-600 text-white' : f === 'Sell' ? 'bg-red-600 text-white' : 'bg-gray-600 text-white') : 'bg-gray-800 text-gray-400'}`}>{f}</button>
            ))}
            <span className="text-gray-500 text-xs ml-auto">{filteredInsider.length} trades found</span>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {loading ? (
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center text-gray-500">
                <RefreshCw className="animate-spin mx-auto mb-2" size={24} />Loading insider trades...
              </div>
            ) : filteredInsider.length === 0 ? (
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center text-gray-500">
                <AlertTriangle className="mx-auto mb-2" size={24} />No trades found for selected filters.
              </div>
            ) : filteredInsider.map((trade, i) => (
              <div key={i} className={`bg-gray-900 border rounded-xl p-4 flex items-center gap-4 ${trade.type === 'Buy' ? 'border-green-800/50' : 'border-red-800/50'}`}>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-lg font-bold ${trade.type === 'Buy' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                  {trade.type === 'Buy' ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-lg">{trade.symbol}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${trade.type === 'Buy' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>{trade.type.toUpperCase()}</span>
                    <span className={`px-2 py-0.5 rounded text-xs ${trade.market === 'US' ? 'bg-blue-900/30 text-blue-400' : 'bg-orange-900/30 text-orange-400'}`}>{trade.market}</span>
                  </div>
                  <p className="text-gray-400 text-sm truncate">{trade.company}</p>
                  <p className="text-gray-500 text-xs">👤 {trade.insider} ({trade.title})</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-mono font-bold">${trade.value >= 1e6 ? (trade.value / 1e6).toFixed(1) + 'M' : (trade.value / 1e3).toFixed(0) + 'K'}</p>
                  <p className="text-gray-400 text-xs">{trade.shares.toLocaleString()} shares @ ${trade.price.toFixed(2)}</p>
                  <p className={`text-xs font-mono ${trade.changePercent > 0 ? 'text-green-400' : 'text-red-400'}`}>Since: {trade.changePercent > 0 ? '+' : ''}{trade.changePercent}%</p>
                </div>
                <div className="text-right text-xs text-gray-500 min-w-[70px]">
                  <p>{trade.date}</p>
                </div>
                <button onClick={() => handleInsiderAlert(trade)} className={`p-2 rounded-lg transition-colors ${alertSent.has(trade.symbol + trade.date) ? 'bg-green-900/50 text-green-400' : 'bg-gray-800 text-gray-400 hover:text-blue-400 hover:bg-blue-900/30'}`} title="Send Telegram Alert">
                  <Send size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'politician' && (
        <div className="space-y-3">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 flex items-center gap-3">
            <Building size={16} className="text-purple-400" />
            <span className="text-gray-400 text-sm">Source: US Congressional trading disclosures (STOCK Act)</span>
            <span className="text-gray-500 text-xs ml-auto">{politicianTrades.length} trades</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {loading ? (
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center text-gray-500">
                <RefreshCw className="animate-spin mx-auto mb-2" size={24} />Loading politician trades...
              </div>
            ) : politicianTrades.map((trade, i) => (
              <div key={i} className={`bg-gray-900 border rounded-xl p-4 flex items-center gap-4 ${trade.type === 'Purchase' ? 'border-green-800/30' : 'border-red-800/30'}`}>
                <div className="w-12 h-12 rounded-lg bg-gray-800 flex items-center justify-center">
                  <span className="text-2xl">{trade.party === 'Democrat' ? '🔵' : '🔴'}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{trade.politician}</span>
                    <span className="text-xs text-gray-500">{trade.chamber}</span>
                    <span className={`px-2 py-0.5 rounded text-xs ${trade.party === 'Democrat' ? 'bg-blue-900/50 text-blue-400' : 'bg-red-900/50 text-red-400'}`}>{trade.party}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-mono text-yellow-400 font-bold">{trade.symbol}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${trade.type === 'Purchase' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>{trade.type}</span>
                    <span className="text-gray-400 text-sm">{trade.amount}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-mono font-bold ${trade.returnSince > 0 ? 'text-green-400' : 'text-red-400'}`}>{trade.returnSince > 0 ? '+' : ''}{trade.returnSince}%</p>
                  <p className="text-gray-500 text-xs">since trade</p>
                  <p className="text-gray-500 text-xs">{trade.daysAgo}d ago · {trade.date}</p>
                </div>
                <button onClick={() => handlePolAlert(trade)} className={`p-2 rounded-lg transition-colors ${alertSent.has(trade.politician + trade.date) ? 'bg-green-900/50 text-green-400' : 'bg-gray-800 text-gray-400 hover:text-blue-400 hover:bg-blue-900/30'}`} title="Send Telegram Alert">
                  <Send size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'mostheld' && (
        <div className="space-y-3">
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400 text-xs">
                  <th className="px-4 py-3 text-left">#</th>
                  <th className="px-4 py-3 text-left">Symbol</th>
                  <th className="px-4 py-3 text-left">Company</th>
                  <th className="px-4 py-3 text-center">Insiders</th>
                  <th className="px-4 py-3 text-center">Ownership %</th>
                  <th className="px-4 py-3 text-center">Recent Buys</th>
                  <th className="px-4 py-3 text-center">Recent Sells</th>
                  <th className="px-4 py-3 text-center">Trend</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="text-center py-12 text-gray-500"><RefreshCw className="animate-spin inline mr-2" size={16} />Loading...</td></tr>
                ) : holdings.map((h, i) => (
                  <tr key={h.symbol} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                    <td className="px-4 py-3 font-mono font-bold text-white">{h.symbol.replace('.NS', '')}</td>
                    <td className="px-4 py-3 text-gray-300">{h.company}</td>
                    <td className="px-4 py-3 text-center text-gray-300">{h.insiderCount}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                          <div className="h-full bg-purple-500 rounded-full" style={{ width: `${Math.min(100, h.ownershipPct * 2.5)}%` }} />
                        </div>
                        <span className="text-white font-mono">{h.ownershipPct}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center text-green-400 font-mono">{h.recentBuys}</td>
                    <td className="px-4 py-3 text-center text-red-400 font-mono">{h.recentSells}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${h.trend === 'Accumulating' ? 'bg-green-900/50 text-green-400' : h.trend === 'Distributing' ? 'bg-red-900/50 text-red-400' : 'bg-gray-700 text-gray-400'}`}>{h.trend}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
