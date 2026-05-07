import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  FileText,
  BarChart3,
  Bell,
} from 'lucide-react';
import { QueryProvider } from './providers/QueryProvider';
import { ToastProvider } from './hooks/useToast';

// Pages
import FileUpload from './pages/FileUpload';
import ChargebackSummary from './pages/ChargebackSummary';
import Metrics from './pages/Metrics';
import NotificationConfig from './pages/NotificationConfig';

const sidebarItems = [
  { path: '/', label: 'Dispute File Upload', icon: Upload },
  { path: '/summary', label: 'Chargeback Summary', icon: FileText },
  { path: '/metrics', label: 'Metrics', icon: BarChart3 },
  { path: '/notifications', label: 'Notification Config', icon: Bell },
];

function Sidebar() {
  return (
    <aside className="w-64 bg-sidebar-bg text-white min-h-screen flex flex-col">
      <div className="p-6 border-b border-gray-700">
        <h1 className="text-xl font-semibold">Dispute Dashboard</h1>
      </div>
      <nav className="flex-1 py-4">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-6 py-3 mx-2 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-400 hover:bg-sidebar-hover hover:text-white'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
      <div className="p-4 border-t border-gray-700">
        <p className="text-xs text-gray-500">© 2025 Dispute Dashboard</p>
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
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className="h-full"
      >
        <Routes location={location}>
          <Route path="/" element={<FileUpload />} />
          <Route path="/summary" element={<ChargebackSummary />} />
          <Route path="/metrics/*" element={<Metrics />} />
          <Route path="/notifications" element={<NotificationConfig />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function AppContent() {
  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar />
      <main className="flex-1 p-8 overflow-auto">
        <AnimatedRoutes />
      </main>
    </div>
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
