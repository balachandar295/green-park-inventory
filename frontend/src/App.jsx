import React, { useState } from 'react';
import { InventoryProvider } from './context/InventoryContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import StockIn from './components/StockIn';
import StockOut from './components/StockOut';
import LowStockAlerts from './components/LowStockAlerts';
import Suppliers from './components/Suppliers';
import Reports from './components/Reports';
import ExpiryManagement from './components/ExpiryManagement';
import Settings from './components/Settings';
import BillScanner from './components/BillScanner';
import StockPriceTracker from './components/StockPriceTracker';
import Attendance from './components/Attendance';

const MainLayout = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Quick modals triggers
  const [openStockInModal, setOpenStockInModal] = useState(false);
  const [openStockOutModal, setOpenStockOutModal] = useState(false);

  const renderActiveModule = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard
            setActiveTab={setActiveTab}
            onOpenStockIn={() => {
              setActiveTab('stock-in');
              setOpenStockInModal(true);
            }}
            onOpenStockOut={() => {
              setActiveTab('stock-out');
              setOpenStockOutModal(true);
            }}
          />
        );
      case 'inventory':
        return (
          <Inventory
            onOpenStockIn={() => {
              setActiveTab('stock-in');
              setOpenStockInModal(true);
            }}
            onOpenStockOut={() => {
              setActiveTab('stock-out');
              setOpenStockOutModal(true);
            }}
          />
        );
      case 'stock-in':
        return (
          <StockIn
            isOpenNewModal={openStockInModal}
            onCloseNewModal={() => setOpenStockInModal(false)}
          />
        );
      case 'stock-out':
        return (
          <StockOut
            isOpenNewModal={openStockOutModal}
            onCloseNewModal={() => setOpenStockOutModal(false)}
          />
        );
      case 'low-stock':
        return <LowStockAlerts />;
      case 'suppliers':
        return <Suppliers />;
      case 'reports':
        return <Reports />;
      case 'expiry':
        return (
          <ExpiryManagement
            onOpenStockOut={() => {
              setActiveTab('stock-out');
              setOpenStockOutModal(true);
            }}
          />
        );
      case 'settings':
        return <Settings />;
      case 'bill-scanner':
        return <BillScanner />;
      case 'stock-prices':
        return <StockPriceTracker />;
      case 'attendance':
        return <Attendance />;
      default:
        return <Dashboard setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F1FBF4] via-[#F6FCF8] to-[#E6F8EC] flex overflow-x-hidden">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        isMobileOpen={isMobileMenuOpen}
        setIsMobileOpen={setIsMobileMenuOpen}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
          isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'
        }`}
      >
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenStockIn={() => {
            setActiveTab('stock-in');
            setOpenStockInModal(true);
          }}
          onOpenStockOut={() => {
            setActiveTab('stock-out');
            setOpenStockOutModal(true);
          }}
        />

        <main className="p-3 sm:p-5 lg:p-8 flex-1 max-w-7xl w-full mx-auto">
          {renderActiveModule()}
        </main>

        <footer className="py-4 px-4 sm:px-6 border-t border-emerald-200/70 text-center text-xs text-emerald-800/70 bg-white/80 backdrop-blur-sm">
          <p>
            &copy; {new Date().getFullYear()} <strong className="text-[#1E824C]">Green Park Restaurant</strong> — Smart Store Inventory Management System. All rights reserved.
          </p>
        </footer>
      </div>
    </div>
  );
};

function App() {
  return (
    <InventoryProvider>
      <MainLayout />
    </InventoryProvider>
  );
}

export default App;
