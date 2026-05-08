import { useState, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  BarChart3,
  Bell,
  Shield,
  Gavel,
  Building2,
  Users,
  FileText,
  Store,
} from 'lucide-react';
import { QueryProvider } from './providers/QueryProvider';
import { ToastProvider } from './hooks/useToast';

// Pages
import FileUploadAndSummary from './pages/FileUploadAndSummary';
import Metrics from './pages/Metrics';
import DisputeResolution from './pages/DisputeResolution';
import NotificationConfig from './pages/NotificationConfig';


// Create View Context
const ViewContext = createContext({
  currentView: 'tenant',
  setCurrentView: () => {},
});

export const useView = () => useContext(ViewContext);

const getSidebarItems = (view) => {
  const items = [];

  // File Upload and Summary only in Ops View
  if (view === 'ops') {
    items.push({ path: '/file-upload-and-summary', label: 'File Upload and Summary', icon: Upload });
  }

  // File Summary visible to tenant and merchant views
  if (view !== 'ops') {
    items.push({ path: '/file-summary', label: 'File Summary', icon: FileText });
  }

  // Common items for all views
  items.push(
    { path: '/metrics', label: 'Metrics', icon: BarChart3 },
    { path: '/dispute-resolution', label: 'Dispute Resolution', icon: Gavel },
  );

  // Notification Config only in Ops View
  if (view === 'ops') {
    items.push({ path: '/notifications', label: 'Notification Config', icon: Bell });
  }

  return items;
};

function TopNavigation({ currentView, setCurrentView }) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="flex items-center justify-between px-6 py-3">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">Dispute Unified</h1>
            <p className="text-xs text-slate-500">Management Portal</p>
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex items-center bg-slate-100 rounded-xl p-1">
          <button
            onClick={() => setCurrentView('tenant')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              currentView === 'tenant'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Tenant View
          </button>
          <button
            onClick={() => setCurrentView('merchant')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              currentView === 'merchant'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="w-4 h-4" />
            Merchant View
          </button>
          <button
            onClick={() => setCurrentView('ops')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              currentView === 'ops'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            Ops View
          </button>
        </div>

        {/* User Info / System Status */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            <span className="text-emerald-600 font-medium">Operational</span>
          </div>
          <div className="h-6 w-px bg-slate-200"></div>
          <span className="text-xs text-slate-400">v2.0.0</span>
        </div>
      </div>
    </header>
  );
}

function Sidebar({ currentView }) {
  const sidebarItems = getSidebarItems(currentView);

  return (
    <aside className="w-64 bg-slate-900 text-white flex flex-col shadow-2xl shadow-slate-900/20">
      {/* Navigation */}
      <nav className="flex-1 py-6 px-3 space-y-1">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-slate-800">
        <div className="bg-slate-800/50 rounded-xl p-4">
          <p className="text-xs text-slate-400 mb-2">Current View</p>
          <div className="flex items-center gap-2">
            {currentView === 'tenant' && (
              <>
                <Building2 className="w-4 h-4 text-indigo-400" />
                <span className="text-sm font-medium text-indigo-400">Tenant View</span>
              </>
            )}
            {currentView === 'merchant' && (
              <>
                <Store className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-medium text-amber-400">Merchant View</span>
              </>
            )}
            {currentView === 'ops' && (
              <>
                <Users className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-medium text-emerald-400">Ops View</span>
              </>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="h-full"
      >
        <Routes location={location}>
          <Route
            path="/"
            element={<Navigate to="/metrics" replace />}
          />
          <Route path="/metrics/*" element={<Metrics />} />
          <Route path="/file-upload-and-summary/*" element={<FileUploadAndSummary />} />
          <Route path="/file-summary" element={<FileUploadAndSummary />} />
          <Route path="/dispute-resolution/*" element={<DisputeResolution />} />
          <Route path="/notifications" element={<NotificationConfig />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function AppContent() {
  const [currentView, setCurrentView] = useState('tenant');

  return (
    <ViewContext.Provider value={{ currentView, setCurrentView }}>
      <div className="min-h-screen bg-slate-50 flex flex-col">
        {/* Global Top Navigation */}
        <TopNavigation currentView={currentView} setCurrentView={setCurrentView} />

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden">
          <Sidebar currentView={currentView} />
          <main className="flex-1 p-8 overflow-auto">
            <AnimatedRoutes />
          </main>
        </div>
      </div>
    </ViewContext.Provider>
  );
}

function App() {
  return (
    <QueryProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </ToastProvider>
    </QueryProvider>
  );
}

export default App;
