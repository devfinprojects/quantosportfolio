import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import RFactor from './pages/RFactor';
import RFactorScreener from './pages/RFactorScreener';
import TechnicalCharts from './pages/TechnicalCharts';
import Risk from './pages/Risk';
import Options from './pages/Options';
import GuruTrades from './pages/GuruTrades';
import EconomicIndicators from './pages/EconomicIndicators';
import SectorHeatmap from './pages/SectorHeatmap';
import Portfolio from './pages/Portfolio';
import AIAnalyst from './pages/AIAnalyst';
import Alerts from './pages/Alerts';
import Settings from './pages/Settings';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="r-factor" element={<RFactor />} />
          <Route path="screener" element={<RFactorScreener />} />
          <Route path="technicals" element={<TechnicalCharts />} />
          <Route path="options" element={<Options />} />
          <Route path="sectors" element={<SectorHeatmap />} />
          <Route path="risk" element={<Risk />} />
          <Route path="portfolio" element={<Portfolio />} />
          <Route path="guru-trades" element={<GuruTrades />} />
          <Route path="economy" element={<EconomicIndicators />} />
          <Route path="ai" element={<AIAnalyst />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
