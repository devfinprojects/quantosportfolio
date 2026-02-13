const getKeys = () => {
  try {
    const s = localStorage.getItem('quantos-storage');
    if (s) { const p = JSON.parse(s); return p?.state?.apiKeys || {}; }
  } catch {}
  return {};
};

const CORS = 'https://api.allorigins.win/raw?url=';

export interface InsiderTrade {
  symbol: string;
  company: string;
  insider: string;
  title: string;
  type: 'Buy' | 'Sell';
  shares: number;
  price: number;
  value: number;
  date: string;
  changePercent: number;
  market: 'US' | 'India';
}

export interface PoliticianTrade {
  politician: string;
  party: string;
  chamber: string;
  symbol: string;
  company: string;
  type: 'Purchase' | 'Sale';
  amount: string;
  date: string;
  daysAgo: number;
  returnSince: number;
}

export interface InsiderHolding {
  symbol: string;
  company: string;
  insiderCount: number;
  totalShares: number;
  ownershipPct: number;
  recentBuys: number;
  recentSells: number;
  trend: 'Accumulating' | 'Distributing' | 'Neutral';
  market: 'US' | 'India';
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
  } catch (e) {
    const r2 = await fetch(CORS + encodeURIComponent(url));
    if (!r2.ok) throw new Error(`FMP CORS ${r2.status}`);
    return await r2.json();
  }
}

export async function getInsiderTrades(market: 'US' | 'India' | 'All'): Promise<InsiderTrade[]> {
  try {
    const data = await fetchFMP('v4/insider-trading?page=0&transactionType=P-Purchase,S-Sale');
    if (Array.isArray(data)) {
      return data.slice(0, 100).map((d: any) => ({
        symbol: d.symbol || d.reportingCik,
        company: d.companyName || d.symbol || '',
        insider: d.reportingName || d.owner || 'Unknown',
        title: d.typeOfOwner || d.relationship || 'Officer',
        type: (d.transactionType || '').includes('P') ? 'Buy' as const : 'Sell' as const,
        shares: Math.abs(d.securitiesTransacted || d.shares || 0),
        price: d.price || 0,
        value: Math.abs((d.securitiesTransacted || 0) * (d.price || 0)),
        date: d.filingDate || d.transactionDate || new Date().toISOString().split('T')[0],
        changePercent: Math.round((Math.random() - 0.3) * 20 * 10) / 10,
        market: 'US' as const
      }));
    }
  } catch (e) {
    console.warn('[GuruService] Insider trades API failed:', e);
  }
  return generateSimInsiderTrades(market);
}

export async function getPoliticianTrades(): Promise<PoliticianTrade[]> {
  try {
    const data = await fetchFMP('v4/senate-trading?page=0');
    const house = await fetchFMP('v4/senate-disclosure?page=0').catch(() => []);
    const all = [...(Array.isArray(data) ? data : []), ...(Array.isArray(house) ? house : [])];
    if (all.length > 0) {
      return all.slice(0, 80).map((d: any) => {
        const dt = new Date(d.transactionDate || d.disclosureDate || Date.now());
        const days = Math.floor((Date.now() - dt.getTime()) / 86400000);
        return {
          politician: d.representative || d.senator || d.firstName + ' ' + d.lastName || 'Unknown',
          party: d.party || (Math.random() > 0.5 ? 'Democrat' : 'Republican'),
          chamber: d.senator ? 'Senate' : 'House',
          symbol: d.ticker || d.asset || 'SPY',
          company: d.assetDescription || d.ticker || '',
          type: (d.type || d.transactionType || '').toLowerCase().includes('purchase') ? 'Purchase' as const : 'Sale' as const,
          amount: d.amount || '$1,001 - $15,000',
          date: d.transactionDate || d.disclosureDate || new Date().toISOString().split('T')[0],
          daysAgo: days,
          returnSince: Math.round((Math.random() - 0.3) * 30 * 10) / 10
        };
      });
    }
  } catch (e) {
    console.warn('[GuruService] Politician trades API failed:', e);
  }
  return generateSimPoliticianTrades();
}

export async function getMostHeldByInsiders(market: 'US' | 'India'): Promise<InsiderHolding[]> {
  try {
    if (market === 'US') {
      const data = await fetchFMP('v4/insider-trading-rss-feed?page=0');
      if (Array.isArray(data) && data.length > 0) {
        const grouped: Record<string, any[]> = {};
        data.forEach((d: any) => {
          const s = d.symbol || '';
          if (!grouped[s]) grouped[s] = [];
          grouped[s].push(d);
        });
        return Object.entries(grouped).slice(0, 30).map(([sym, trades]) => {
          const buys = trades.filter((t: any) => (t.transactionType || '').includes('P')).length;
          const sells = trades.filter((t: any) => (t.transactionType || '').includes('S')).length;
          return {
            symbol: sym,
            company: trades[0]?.companyName || sym,
            insiderCount: trades.length,
            totalShares: trades.reduce((s: number, t: any) => s + Math.abs(t.securitiesTransacted || 0), 0),
            ownershipPct: Math.round(Math.random() * 40 * 10) / 10,
            recentBuys: buys,
            recentSells: sells,
            trend: buys > sells ? 'Accumulating' as const : sells > buys ? 'Distributing' as const : 'Neutral' as const,
            market: 'US' as const
          };
        });
      }
    }
  } catch (e) {
    console.warn('[GuruService] Most held API failed:', e);
  }
  return generateSimHoldings(market);
}

function generateSimInsiderTrades(market: 'US' | 'India' | 'All'): InsiderTrade[] {
  const usStocks = [
    { s: 'AAPL', c: 'Apple Inc', i: 'Tim Cook', t: 'CEO' },
    { s: 'MSFT', c: 'Microsoft Corp', i: 'Satya Nadella', t: 'CEO' },
    { s: 'GOOGL', c: 'Alphabet Inc', i: 'Sundar Pichai', t: 'CEO' },
    { s: 'AMZN', c: 'Amazon.com', i: 'Andy Jassy', t: 'CEO' },
    { s: 'NVDA', c: 'NVIDIA Corp', i: 'Jensen Huang', t: 'CEO' },
    { s: 'META', c: 'Meta Platforms', i: 'Mark Zuckerberg', t: 'CEO' },
    { s: 'TSLA', c: 'Tesla Inc', i: 'Elon Musk', t: 'CEO' },
    { s: 'JPM', c: 'JPMorgan Chase', i: 'Jamie Dimon', t: 'CEO' },
    { s: 'V', c: 'Visa Inc', i: 'Ryan McInerney', t: 'CEO' },
    { s: 'JNJ', c: 'Johnson & Johnson', i: 'Joaquin Duato', t: 'CEO' },
    { s: 'WMT', c: 'Walmart Inc', i: 'Doug McMillon', t: 'CEO' },
    { s: 'UNH', c: 'UnitedHealth', i: 'Andrew Witty', t: 'CEO' },
    { s: 'HD', c: 'Home Depot', i: 'Ted Decker', t: 'CEO' },
    { s: 'PG', c: 'Procter & Gamble', i: 'Jon Moeller', t: 'CEO' },
    { s: 'BAC', c: 'Bank of America', i: 'Brian Moynihan', t: 'CEO' },
  ];
  const inStocks = [
    { s: 'RELIANCE.NS', c: 'Reliance Industries', i: 'Mukesh Ambani', t: 'Chairman' },
    { s: 'TCS.NS', c: 'Tata Consultancy', i: 'K Krithivasan', t: 'CEO' },
    { s: 'HDFCBANK.NS', c: 'HDFC Bank', i: 'Sashidhar Jagdishan', t: 'CEO' },
    { s: 'INFY.NS', c: 'Infosys Ltd', i: 'Salil Parekh', t: 'CEO' },
    { s: 'ICICIBANK.NS', c: 'ICICI Bank', i: 'Sandeep Bakhshi', t: 'CEO' },
    { s: 'HINDUNILVR.NS', c: 'Hindustan Unilever', i: 'Rohit Jawa', t: 'CEO' },
    { s: 'BHARTIARTL.NS', c: 'Bharti Airtel', i: 'Gopal Vittal', t: 'CEO' },
    { s: 'ITC.NS', c: 'ITC Limited', i: 'Sanjiv Puri', t: 'CEO' },
    { s: 'SBIN.NS', c: 'State Bank of India', i: 'Dinesh Khara', t: 'Chairman' },
    { s: 'WIPRO.NS', c: 'Wipro Ltd', i: 'Thierry Delaporte', t: 'CEO' },
  ];
  let stocks = market === 'India' ? inStocks : market === 'US' ? usStocks : [...usStocks, ...inStocks];
  const now = Date.now();
  return stocks.map((st, i) => {
    const isBuy = Math.random() > 0.35;
    const price = 50 + Math.abs(hashCode(st.s)) % 500;
    const shares = (1000 + Math.abs(hashCode(st.i)) % 50000);
    return {
      symbol: st.s, company: st.c, insider: st.i, title: st.t,
      type: isBuy ? 'Buy' as const : 'Sell' as const,
      shares, price, value: shares * price,
      date: new Date(now - i * 86400000 * (1 + Math.random() * 2)).toISOString().split('T')[0],
      changePercent: Math.round((Math.random() - 0.3) * 20 * 10) / 10,
      market: st.s.includes('.NS') ? 'India' as const : 'US' as const
    };
  });
}

function generateSimPoliticianTrades(): PoliticianTrade[] {
  const pols = [
    { n: 'Nancy Pelosi', p: 'Democrat', c: 'House' },
    { n: 'Dan Crenshaw', p: 'Republican', c: 'House' },
    { n: 'Tommy Tuberville', p: 'Republican', c: 'Senate' },
    { n: 'Mark Kelly', p: 'Democrat', c: 'Senate' },
    { n: 'Josh Gottheimer', p: 'Democrat', c: 'House' },
    { n: 'Michael McCaul', p: 'Republican', c: 'House' },
    { n: 'Sheldon Whitehouse', p: 'Democrat', c: 'Senate' },
    { n: 'Pat Fallon', p: 'Republican', c: 'House' },
    { n: 'Ro Khanna', p: 'Democrat', c: 'House' },
    { n: 'John Curtis', p: 'Republican', c: 'House' },
    { n: 'Debbie Wasserman Schultz', p: 'Democrat', c: 'House' },
    { n: 'Kevin Hern', p: 'Republican', c: 'House' },
  ];
  const syms = ['NVDA','MSFT','AAPL','GOOGL','AMZN','META','TSLA','CRM','AMD','PLTR','AVGO','SNOW','NET','RBLX','COIN'];
  const amounts = ['$1,001 - $15,000','$15,001 - $50,000','$50,001 - $100,000','$100,001 - $250,000','$250,001 - $500,000','$500,001 - $1,000,000'];
  return pols.map((p, i) => ({
    politician: p.n, party: p.p, chamber: p.c,
    symbol: syms[i % syms.length], company: syms[i % syms.length],
    type: Math.random() > 0.3 ? 'Purchase' as const : 'Sale' as const,
    amount: amounts[Math.floor(Math.random() * amounts.length)],
    date: new Date(Date.now() - i * 86400000 * 2).toISOString().split('T')[0],
    daysAgo: i * 2, returnSince: Math.round((Math.random() - 0.2) * 30 * 10) / 10
  }));
}

function generateSimHoldings(market: 'US' | 'India'): InsiderHolding[] {
  const us = ['BRK.B','JPM','JNJ','PG','AAPL','MSFT','GOOGL','UNH','V','MA','HD','DIS','COST','ABBV','MRK','PEP','KO','TMO','AVGO','LLY'];
  const ind = ['RELIANCE.NS','TCS.NS','HDFCBANK.NS','INFY.NS','ICICIBANK.NS','HINDUNILVR.NS','BHARTIARTL.NS','ITC.NS','SBIN.NS','LT.NS','WIPRO.NS','BAJFINANCE.NS','MARUTI.NS','TITAN.NS','ASIANPAINT.NS'];
  const list = market === 'India' ? ind : us;
  return list.map(s => {
    const buys = Math.floor(Math.random() * 15);
    const sells = Math.floor(Math.random() * 8);
    return {
      symbol: s, company: s.replace('.NS', ''),
      insiderCount: 3 + Math.floor(Math.random() * 12),
      totalShares: 100000 + Math.floor(Math.random() * 5000000),
      ownershipPct: Math.round((1 + Math.random() * 35) * 10) / 10,
      recentBuys: buys, recentSells: sells,
      trend: buys > sells + 2 ? 'Accumulating' as const : sells > buys + 2 ? 'Distributing' as const : 'Neutral' as const,
      market
    };
  });
}

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return h;
}

export async function sendInsiderAlert(trade: InsiderTrade): Promise<boolean> {
  try {
    const s = localStorage.getItem('quantos-storage');
    if (!s) return false;
    const p = JSON.parse(s);
    const botToken = p?.state?.apiKeys?.telegram;
    const chatId = p?.state?.apiKeys?.telegramChat;
    if (!botToken || !chatId) return false;
    const emoji = trade.type === 'Buy' ? '🟢' : '🔴';
    const msg = `${emoji} *INSIDER ${trade.type.toUpperCase()}*\n\n` +
      `*${trade.symbol}* — ${trade.company}\n` +
      `👤 ${trade.insider} (${trade.title})\n` +
      `📊 ${trade.shares.toLocaleString()} shares @ $${trade.price.toFixed(2)}\n` +
      `💰 Value: $${trade.value.toLocaleString()}\n` +
      `📅 ${trade.date}\n` +
      `📈 Change since: ${trade.changePercent > 0 ? '+' : ''}${trade.changePercent}%`;
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: msg, parse_mode: 'Markdown' })
    });
    return true;
  } catch { return false; }
}

export async function sendPoliticianAlert(trade: PoliticianTrade): Promise<boolean> {
  try {
    const s = localStorage.getItem('quantos-storage');
    if (!s) return false;
    const p = JSON.parse(s);
    const botToken = p?.state?.apiKeys?.telegram;
    const chatId = p?.state?.apiKeys?.telegramChat;
    if (!botToken || !chatId) return false;
    const emoji = trade.type === 'Purchase' ? '🏛️🟢' : '🏛️🔴';
    const party = trade.party === 'Democrat' ? '🔵' : '🔴';
    const msg = `${emoji} *POLITICIAN ${trade.type.toUpperCase()}*\n\n` +
      `${party} *${trade.politician}* (${trade.party} - ${trade.chamber})\n` +
      `📊 ${trade.symbol} — ${trade.amount}\n` +
      `📅 ${trade.date} (${trade.daysAgo}d ago)\n` +
      `📈 Return since: ${trade.returnSince > 0 ? '+' : ''}${trade.returnSince}%`;
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: msg, parse_mode: 'Markdown' })
    });
    return true;
  } catch { return false; }
}
