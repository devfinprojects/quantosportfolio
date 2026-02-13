import { useState, useRef, useEffect } from 'react';
import { BrainCircuit, Send, Sparkles, AlertCircle } from 'lucide-react';
import { useStore } from '../store/useStore';
import { AIEngine, type AIAnalysis } from '../services/aiEngine';
import { MarketService } from '../services/marketData';
import { TelegramService } from '../services/telegram';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export default function AIAnalyst() {
  const { apiKeys, addAlert } = useStore();
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: 'Welcome to QuantOS AI. I am your institutional-grade quantitative analyst. Ask me about market conditions, risk analysis, portfolio strategy, or any ticker analysis.\n\nTry: "Analyze NVDA" or "What is the current macro regime?"', timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [quickAnalysis, setQuickAnalysis] = useState<AIAnalysis | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg: ChatMessage = { role: 'user', content: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const history = messages.map(m => ({ role: m.role, content: m.content }));
    const reply = await AIEngine.chat(apiKeys, input, history);
    const aiMsg: ChatMessage = { role: 'assistant', content: reply, timestamp: Date.now() };
    setMessages(prev => [...prev, aiMsg]);
    setLoading(false);
  };

  const runQuickAnalysis = async () => {
    setLoading(true);
    const moodData: Record<string, { value: number; sentiment: string }> = {};
    for (const market of ['US', 'India', 'Crypto', 'Gold']) {
      const fg = await MarketService.getFearGreed(market, apiKeys);
      moodData[market] = { value: fg.value, sentiment: fg.sentiment };
    }
    const analysis = await AIEngine.analyzeMood(apiKeys, moodData);
    setQuickAnalysis(analysis);

    if (analysis.sentiment === 'bearish' && analysis.confidence > 70) {
      addAlert({ type: 'ai', title: 'AI: Bearish Regime', message: analysis.summary, severity: 'warning' });
      TelegramService.sendAlert(apiKeys, 'AI Macro Alert', analysis.summary, 'warning');
    }
    setLoading(false);
  };

  const hasKey = !!apiKeys.openRouter;

  return (
    <div className="space-y-4 animate-fade-up h-full flex flex-col">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-purple-400" /> AI Quantitative Analyst
        </h2>
        <button onClick={runQuickAnalysis} disabled={loading}
          className="px-3 py-1.5 bg-purple-600/20 border border-purple-500/30 text-purple-400 rounded-lg text-xs font-semibold hover:bg-purple-600/30 transition-colors flex items-center gap-1.5 disabled:opacity-50">
          <Sparkles className="w-3.5 h-3.5" /> Quick Macro Scan
        </button>
      </div>

      {!hasKey && (
        <div className="metric-card rounded-xl p-4 border-amber-500/30 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-400">OpenRouter API Key Required</p>
            <p className="text-xs text-slate-400 mt-1">Go to Settings and add your OpenRouter API key for live AI analysis. Get a free key at <span className="text-indigo-400">openrouter.ai</span></p>
          </div>
        </div>
      )}

      {quickAnalysis && (
        <div className={`metric-card rounded-xl p-4 border-l-4 ${quickAnalysis.sentiment === 'bullish' ? 'border-l-emerald-500' : quickAnalysis.sentiment === 'bearish' ? 'border-l-red-500' : 'border-l-amber-500'}`}>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-bold text-slate-400 uppercase">AI Macro Analysis</span>
            <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded ${quickAnalysis.sentiment === 'bullish' ? 'bg-emerald-500/20 text-emerald-400' : quickAnalysis.sentiment === 'bearish' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>
              {quickAnalysis.sentiment.toUpperCase()} ({quickAnalysis.confidence}%)
            </span>
          </div>
          <p className="text-sm text-slate-300 mb-3">{quickAnalysis.summary}</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase mb-1.5">Key Points</p>
              {quickAnalysis.keyPoints.map((p, i) => <p key={i} className="text-[11px] text-slate-400 flex items-start gap-1 mb-1">• {p}</p>)}
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase mb-1.5">Risk Factors</p>
              {quickAnalysis.riskFactors.map((r, i) => <p key={i} className="text-[11px] text-red-400/80 flex items-start gap-1 mb-1">⚠ {r}</p>)}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-800">
            <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Recommendation</p>
            <p className="text-xs text-indigo-400">{quickAnalysis.recommendation}</p>
          </div>
        </div>
      )}

      {/* Chat Area */}
      <div className="flex-1 metric-card rounded-xl flex flex-col overflow-hidden min-h-[400px]">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-xl px-4 py-3 text-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
                <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed">{msg.content}</pre>
                <p className="text-[9px] mt-2 opacity-50">{new Date(msg.timestamp).toLocaleTimeString()}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-800 rounded-xl px-4 py-3 text-sm text-slate-400">
                <div className="flex items-center gap-2"><BrainCircuit className="w-4 h-4 animate-pulse text-purple-400" /> Analyzing...</div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="p-3 border-t border-slate-800">
          <div className="flex gap-2">
            <input type="text" value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Ask about markets, risk, or any ticker..."
              className="flex-1 bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <button onClick={sendMessage} disabled={loading || !input.trim()}
              className="px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
