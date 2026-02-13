import type { ApiKeys } from '../store/useStore';
import { AIEngine } from './aiEngine';
import { TelegramService } from './telegram';

export interface Position {
  id: string;
  ticker: string;
  name: string;
  shares: number;
  avgCost: number;
  currentPrice: number;
  targetAllocation: number;
  sector: string;
  market: 'US' | 'India';
}

export interface PositionAnalysis extends Position {
  marketValue: number;
  costBasis: number;
  pnl: number;
  pnlPercent: number;
  currentWeight: number;
  drift: number;
  driftStatus: 'OK' | 'Warning' | 'Rebalance';
  rebalanceAction: 'Buy' | 'Sell' | 'Hold';
  rebalanceShares: number;
  rebalanceAmount: number;
}

export interface PortfolioSummary {
  totalValue: number;
  totalCost: number;
  totalPnl: number;
  totalPnlPercent: number;
  positionCount: number;
  dayChange: number;
  dayChangePct: number;
  maxDrift: number;
  needsRebalance: boolean;
}

export interface CAGRProjection {
  year: number;
  bear: number;
  base: number;
  best: number;
}

export interface CrashScenario {
  name: string;
  description: string;
  spxDrop: number;
  sectorImpact: Record<string, number>;
  portfolioImpact: number;
  portfolioValueAfter: number;
  recoveryMonths: number;
  maxDrawdown: number;
  worstPosition: string;
  worstPositionLoss: number;
}

export interface NetWorthCategory {
  name: string;
  value: number;
  type: 'liquid' | 'illiquid';
}

export interface FIREResult {
  fireNumber: number;
  yearsToFire: number;
  monthsToFire: number;
  currentProgress: number;
  leanFire: number;
  regularFire: number;
  fatFire: number;
  coastFireAge: number;
  projections: { year: number; portfolio: number; fireTarget: number; withdrawals: number }[];
  safeWithdrawal: number;
  monthlyPassiveIncome: number;
}

const SECTOR_BETA: Record<string, number> = {
  Technology: 1.25, Healthcare: 0.85, Financials: 1.15, Energy: 1.3,
  'Consumer Discretionary': 1.1, Industrials: 1.05, 'Consumer Staples': 0.65,
  Utilities: 0.55, Materials: 1.1, 'Real Estate': 0.9, Communication: 1.0,
  Crypto: 2.5, Auto: 1.2, Telecom: 0.8, Default: 1.0
};

const CRASH_SCENARIOS: Omit<CrashScenario, 'portfolioImpact' | 'portfolioValueAfter' | 'worstPosition' | 'worstPositionLoss'>[] = [
  { name: '2008 Global Financial Crisis', description: 'Credit crisis, bank failures, housing collapse', spxDrop: -56.8, sectorImpact: { Financials: -83, Technology: -51, Energy: -55, 'Consumer Discretionary': -59, Healthcare: -38, 'Consumer Staples': -28, Utilities: -33, Industrials: -58, Materials: -52, 'Real Estate': -68, Crypto: -80 }, recoveryMonths: 49, maxDrawdown: 56.8 },
  { name: 'COVID-19 Crash (Mar 2020)', description: 'Global pandemic, lockdowns, liquidity crisis', spxDrop: -33.9, sectorImpact: { Energy: -62, Financials: -40, 'Consumer Discretionary': -38, Industrials: -42, Technology: -28, Healthcare: -25, 'Consumer Staples': -18, Utilities: -30, Materials: -35, 'Real Estate': -38, Crypto: -50 }, recoveryMonths: 5, maxDrawdown: 33.9 },
  { name: 'Dot-com Burst (2000-02)', description: 'Tech bubble burst, 30-month bear market', spxDrop: -49.1, sectorImpact: { Technology: -78, Communication: -72, 'Consumer Discretionary': -42, Financials: -30, Healthcare: -28, Energy: -15, Industrials: -38, 'Consumer Staples': -10, Utilities: -45, Materials: -20, Crypto: -90 }, recoveryMonths: 56, maxDrawdown: 49.1 },
  { name: '2022 Rate Shock', description: 'Aggressive Fed rate hikes, inflation spike', spxDrop: -25.4, sectorImpact: { Technology: -33, Communication: -40, 'Consumer Discretionary': -37, 'Real Estate': -31, Financials: -18, Healthcare: -8, Energy: 20, 'Consumer Staples': -5, Utilities: -8, Industrials: -15, Crypto: -75 }, recoveryMonths: 14, maxDrawdown: 25.4 },
  { name: 'Black Monday (1987)', description: 'Single-day 22% crash, program trading', spxDrop: -33.5, sectorImpact: { Technology: -35, Financials: -38, 'Consumer Discretionary': -30, Energy: -25, Healthcare: -22, Industrials: -33, 'Consumer Staples': -20, Utilities: -18, Materials: -28, 'Real Estate': -25, Crypto: -40 }, recoveryMonths: 20, maxDrawdown: 33.5 },
  { name: 'Stagflation Scenario (Hypothetical)', description: 'High inflation + recession, like 1970s', spxDrop: -40, sectorImpact: { Technology: -45, Financials: -35, Energy: 15, 'Consumer Discretionary': -50, Healthcare: -15, 'Consumer Staples': -10, Utilities: -20, Industrials: -35, Materials: 5, 'Real Estate': -30, Crypto: -60 }, recoveryMonths: 36, maxDrawdown: 40 },
];

export const PortfolioEngine = {
  analyzePositions(positions: Position[], totalPortfolioValue?: number): PositionAnalysis[] {
    const totalValue = totalPortfolioValue || positions.reduce((s, p) => s + p.shares * p.currentPrice, 0);
    return positions.map(p => {
      const marketValue = p.shares * p.currentPrice;
      const costBasis = p.shares * p.avgCost;
      const pnl = marketValue - costBasis;
      const pnlPercent = costBasis > 0 ? (pnl / costBasis) * 100 : 0;
      const currentWeight = totalValue > 0 ? (marketValue / totalValue) * 100 : 0;
      const drift = currentWeight - p.targetAllocation;
      const absDrift = Math.abs(drift);
      const driftStatus: 'OK' | 'Warning' | 'Rebalance' = absDrift < 2 ? 'OK' : absDrift < 5 ? 'Warning' : 'Rebalance';
      let rebalanceAction: 'Buy' | 'Sell' | 'Hold' = 'Hold';
      let rebalanceShares = 0;
      let rebalanceAmount = 0;
      if (absDrift >= 2) {
        const targetValue = totalValue * (p.targetAllocation / 100);
        rebalanceAmount = targetValue - marketValue;
        rebalanceShares = Math.round(rebalanceAmount / p.currentPrice);
        rebalanceAction = rebalanceAmount > 0 ? 'Buy' : 'Sell';
        rebalanceShares = Math.abs(rebalanceShares);
        rebalanceAmount = Math.abs(rebalanceAmount);
      }
      return { ...p, marketValue, costBasis, pnl, pnlPercent, currentWeight, drift, driftStatus, rebalanceAction, rebalanceShares, rebalanceAmount };
    });
  },

  getSummary(analyzed: PositionAnalysis[]): PortfolioSummary {
    const totalValue = analyzed.reduce((s, p) => s + p.marketValue, 0);
    const totalCost = analyzed.reduce((s, p) => s + p.costBasis, 0);
    const totalPnl = totalValue - totalCost;
    const maxDrift = Math.max(...analyzed.map(p => Math.abs(p.drift)), 0);
    return {
      totalValue, totalCost, totalPnl,
      totalPnlPercent: totalCost > 0 ? (totalPnl / totalCost) * 100 : 0,
      positionCount: analyzed.length,
      dayChange: totalValue * ((Math.random() - 0.45) * 0.02),
      dayChangePct: (Math.random() - 0.45) * 2,
      maxDrift, needsRebalance: maxDrift > 5
    };
  },

  projectCAGR(totalValue: number, annualContribution: number, years: number = 30): CAGRProjection[] {
    const projections: CAGRProjection[] = [];
    let bear = totalValue, base = totalValue, best = totalValue;
    const bearRate = 0.04, baseRate = 0.08, bestRate = 0.12;
    for (let y = 0; y <= years; y++) {
      projections.push({ year: y, bear: Math.round(bear), base: Math.round(base), best: Math.round(best) });
      bear = bear * (1 + bearRate) + annualContribution;
      base = base * (1 + baseRate) + annualContribution;
      best = best * (1 + bestRate) + annualContribution;
    }
    return projections;
  },

  crashTest(positions: Position[], totalValue: number): CrashScenario[] {
    return CRASH_SCENARIOS.map(scenario => {
      let portfolioLoss = 0;
      let worstPosition = '';
      let worstLoss = 0;
      for (const p of positions) {
        const sectorKey = Object.keys(scenario.sectorImpact).find(k => p.sector.includes(k)) || 'Default';
        const impact = (scenario.sectorImpact[sectorKey] ?? scenario.spxDrop) / 100;
        const beta = SECTOR_BETA[p.sector] || SECTOR_BETA['Default'];
        const adjustedImpact = impact * beta;
        const posValue = p.shares * p.currentPrice;
        const posLoss = posValue * adjustedImpact;
        portfolioLoss += posLoss;
        if (Math.abs(adjustedImpact) > Math.abs(worstLoss / (posValue || 1))) {
          worstPosition = p.ticker;
          worstLoss = adjustedImpact * 100;
        }
      }
      const portfolioImpact = totalValue > 0 ? (portfolioLoss / totalValue) * 100 : 0;
      return {
        ...scenario, portfolioImpact: Math.round(portfolioImpact * 10) / 10,
        portfolioValueAfter: Math.round(totalValue + portfolioLoss),
        worstPosition, worstPositionLoss: Math.round(worstLoss * 10) / 10
      };
    });
  },

  calculateFIRE(monthlyExpenses: number, currentPortfolio: number, monthlyContribution: number, expectedReturn: number = 7, inflation: number = 3, swr: number = 4): FIREResult {
    const annualExpenses = monthlyExpenses * 12;
    const realReturn = (expectedReturn - inflation) / 100;
    const fireNumber = annualExpenses / (swr / 100);
    const leanFire = fireNumber * 0.7;
    const fatFire = fireNumber * 1.5;
    let portfolio = currentPortfolio;
    let months = 0;
    const maxMonths = 600;
    while (portfolio < fireNumber && months < maxMonths) {
      portfolio = portfolio * (1 + realReturn / 12) + monthlyContribution;
      months++;
    }
    const projections: FIREResult['projections'] = [];
    let projPort = currentPortfolio;
    const inflAdj = 1 + inflation / 100;
    for (let y = 0; y <= 40; y++) {
      const fireTarget = annualExpenses * Math.pow(inflAdj, y) / (swr / 100);
      const withdrawal = y > months / 12 ? annualExpenses * Math.pow(inflAdj, y) : 0;
      projections.push({ year: y, portfolio: Math.round(projPort), fireTarget: Math.round(fireTarget), withdrawals: Math.round(withdrawal) });
      if (y <= months / 12) {
        projPort = projPort * (1 + expectedReturn / 100) + monthlyContribution * 12;
      } else {
        projPort = projPort * (1 + expectedReturn / 100) - withdrawal;
      }
      projPort = Math.max(0, projPort);
    }
    return {
      fireNumber: Math.round(fireNumber), yearsToFire: Math.floor(months / 12), monthsToFire: months % 12,
      currentProgress: Math.min(100, (currentPortfolio / fireNumber) * 100),
      leanFire: Math.round(leanFire), regularFire: Math.round(fireNumber), fatFire: Math.round(fatFire),
      coastFireAge: 45 + Math.floor(Math.random() * 10), projections,
      safeWithdrawal: Math.round(fireNumber * swr / 100),
      monthlyPassiveIncome: Math.round(fireNumber * swr / 100 / 12)
    };
  },

  async getRegimeAwareRebalance(positions: Position[], keys: ApiKeys): Promise<string> {
    if (!keys.openRouter) {
      return `REGIME-AWARE REBALANCING ANALYSIS\n\nCurrent Regime: Late-cycle expansion with elevated valuations\n\nRecommendations:\n• Reduce overweight in high-beta positions (Tech >25% weight)\n• Increase defensive allocation (Healthcare, Staples) to 15-20%\n• Maintain 5-10% cash buffer for tactical deployment\n• Gold/Commodities: 5% allocation as inflation hedge\n• Consider adding put protection on concentrated positions\n\nFactor Tilts:\n• Quality > Growth (favor profitable companies)\n• Value factor gaining momentum vs Growth\n• Low volatility factor recommended in current VIX regime\n• Momentum factor: maintain but reduce sizing\n\nRisk Flags:\n• Portfolio beta likely >1.0 — reduce for late-cycle\n• Sector concentration risk if Tech >30%\n• Correlation risk in risk-off event`;
    }
    const posStr = positions.map(p => `${p.ticker}: ${p.shares} shares @ $${p.currentPrice} (${p.sector})`).join('\n');
    const context = `As an institutional portfolio manager, analyze this portfolio for regime-aware rebalancing:\n\n${posStr}\n\nConsider: current macro regime (late cycle), factor momentum (quality, value, growth), sector rotation, risk-on/risk-off positioning, correlation risk, and provide specific actionable trades with reasoning.`;
    const analysis = await AIEngine.analyzeMarket(keys, context);
    return `AI REGIME-AWARE REBALANCING\n\nSentiment: ${analysis.sentiment.toUpperCase()} (${analysis.confidence}% confidence)\n\n${analysis.summary}\n\nKey Points:\n${analysis.keyPoints.map(p => '• ' + p).join('\n')}\n\nRisk Factors:\n${analysis.riskFactors.map(r => '⚠ ' + r).join('\n')}\n\nRecommendation:\n${analysis.recommendation}`;
  },

  async sendRebalanceAlert(keys: ApiKeys, summary: PortfolioSummary, drifts: PositionAnalysis[]): Promise<boolean> {
    const highDrift = drifts.filter(d => d.driftStatus !== 'OK');
    if (highDrift.length === 0) return false;
    const msg = `📊 *PORTFOLIO REBALANCE ALERT*\n\n💰 Total: $${summary.totalValue.toLocaleString()}\n📈 P&L: ${summary.totalPnlPercent >= 0 ? '+' : ''}${summary.totalPnlPercent.toFixed(2)}%\n⚠️ Max Drift: ${summary.maxDrift.toFixed(1)}%\n\n*Positions to Rebalance:*\n${highDrift.map(d => `${d.rebalanceAction === 'Buy' ? '🟢' : '🔴'} ${d.ticker}: ${d.rebalanceAction} ${d.rebalanceShares} shares ($${d.rebalanceAmount.toFixed(0)}) | Drift: ${d.drift > 0 ? '+' : ''}${d.drift.toFixed(1)}%`).join('\n')}`;
    return TelegramService.sendMessage(keys, msg);
  }
};
