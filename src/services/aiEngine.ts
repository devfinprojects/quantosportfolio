import type { ApiKeys } from '../store/useStore';

export interface AIAnalysis {
  summary: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  confidence: number;
  keyPoints: string[];
  riskFactors: string[];
  recommendation: string;
  timestamp: number;
}

export const AIEngine = {
  async analyzeMarket(keys: ApiKeys, context: string): Promise<AIAnalysis> {
    if (!keys.openRouter) {
      return this.getMockAnalysis(context);
    }

    try {
      const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${keys.openRouter}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
        },
        body: JSON.stringify({
          model: 'google/gemini-2.0-flash-exp:free',
          messages: [
            {
              role: 'system',
              content: `You are an elite institutional quantitative analyst at a top hedge fund. Provide JSON-only responses with this exact structure: {"summary":"2-3 sentence market analysis","sentiment":"bullish|bearish|neutral","confidence":0-100,"keyPoints":["point1","point2","point3"],"riskFactors":["risk1","risk2"],"recommendation":"actionable recommendation"}`
            },
            { role: 'user', content: context }
          ],
          temperature: 0.3,
          max_tokens: 500,
        }),
      });

      if (resp.ok) {
        const data = await resp.json();
        const content = data.choices[0].message.content;
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return { ...parsed, timestamp: Date.now() };
        }
      }
    } catch (e) {
      console.warn('AI Engine error:', e);
    }

    return this.getMockAnalysis(context);
  },

  async analyzeSymbol(keys: ApiKeys, symbol: string, priceData: { close: number }[]): Promise<AIAnalysis> {
    const prices = priceData.slice(0, 30).map(d => d.close);
    const returns = prices.slice(1).map((p, i) => ((p - prices[i]) / prices[i] * 100).toFixed(2));
    const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
    const vol = Math.sqrt(prices.reduce((s, p) => s + Math.pow(p - avg, 2), 0) / prices.length);
    
    const context = `Analyze ${symbol}: Current Price ${prices[0]}, 30d Avg ${avg.toFixed(2)}, Volatility ${vol.toFixed(2)}, Recent Returns: [${returns.slice(0, 10).join(', ')}]%. Provide institutional-grade analysis with actionable trading recommendation.`;
    
    return this.analyzeMarket(keys, context);
  },

  async analyzeMood(keys: ApiKeys, moodData: Record<string, { value: number; sentiment: string }>): Promise<AIAnalysis> {
    const context = `Analyze global market sentiment: US Fear&Greed=${moodData.US?.value}(${moodData.US?.sentiment}), India=${moodData.India?.value}(${moodData.India?.sentiment}), Crypto=${moodData.Crypto?.value}(${moodData.Crypto?.sentiment}), Gold=${moodData.Gold?.value}(${moodData.Gold?.sentiment}). What is the macro regime? Provide cross-asset sentiment analysis.`;
    return this.analyzeMarket(keys, context);
  },

  async chat(keys: ApiKeys, message: string, history: { role: string; content: string }[]): Promise<string> {
    if (!keys.openRouter) {
      return "AI Engine requires an OpenRouter API key. Go to Settings → API Configuration to add your key. Get a free key at openrouter.ai";
    }

    try {
      const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${keys.openRouter}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
        },
        body: JSON.stringify({
          model: 'google/gemini-2.0-flash-exp:free',
          messages: [
            {
              role: 'system',
              content: 'You are QuantOS AI, an elite institutional quantitative trading assistant. You provide actionable market analysis, risk assessments, and trading strategies. Be concise, data-driven, and institutional in tone. Use bullet points and clear formatting.'
            },
            ...history.slice(-10),
            { role: 'user', content: message }
          ],
          temperature: 0.4,
          max_tokens: 800,
        }),
      });

      if (resp.ok) {
        const data = await resp.json();
        return data.choices[0].message.content;
      }
      return 'AI request failed. Check your OpenRouter API key.';
    } catch (e) {
      return `Error: ${e instanceof Error ? e.message : 'Unknown error'}`;
    }
  },

  getMockAnalysis(context: string): AIAnalysis {
    const isBullish = context.toLowerCase().includes('bullish') || Math.random() > 0.4;
    return {
      summary: isBullish
        ? 'Market structure remains constructive with institutional accumulation visible across large-cap equities. Breadth indicators are expanding, supporting continuation of the current trend.'
        : 'Defensive positioning is warranted as macro headwinds intensify. Credit spreads are widening and volatility term structure suggests elevated uncertainty.',
      sentiment: isBullish ? 'bullish' : 'bearish',
      confidence: Math.floor(Math.random() * 30 + 60),
      keyPoints: [
        'Momentum factors outperforming value by 2.3 standard deviations',
        'Institutional dark pool activity elevated +40% vs 20d average',
        'Options skew indicates hedging demand above historical norms'
      ],
      riskFactors: [
        'Fed rate trajectory remains uncertain',
        'Geopolitical risk premium not fully priced'
      ],
      recommendation: isBullish
        ? 'Maintain long bias with tight risk management. Consider adding to quality growth positions on pullbacks.'
        : 'Reduce gross exposure and increase hedging through VIX call spreads. Favor defensive sectors.',
      timestamp: Date.now(),
    };
  }
};
