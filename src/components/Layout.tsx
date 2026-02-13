import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import SpotTicker from './SpotTicker';

export default function Layout() {
  return (
    <div className="flex h-screen bg-[#0a0e17] text-white font-sans overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <SpotTicker />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
