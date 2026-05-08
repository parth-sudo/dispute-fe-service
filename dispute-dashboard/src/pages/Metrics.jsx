import { useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, BarChart3, Ticket, List } from 'lucide-react';

import Timeseries from './metrics/Timeseries';
import MetricsView from './metrics/MetricsView';
import TicketsView from './metrics/TicketsView';
import DisputeOpenCounts from './DisputeOpenCounts';

const subTabs = [
  { path: '/metrics/timeseries', label: 'Timeseries', icon: LineChart },
  { path: '/metrics/open-counts', label: 'Dispute Open Counts', icon: List },
  { path: '/metrics/metrics', label: 'Metrics', icon: BarChart3 },
  { path: '/metrics/tickets', label: 'Tickets', icon: Ticket },
];

export default function Metrics() {
  const location = useLocation();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Inner Tab Bar */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-1">
        <div className="flex space-x-1">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = location.pathname === tab.path ||
              (tab.path === '/metrics/timeseries' && location.pathname === '/metrics');

            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-primary-50 text-primary-600'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </NavLink>
            );
          })}
        </div>
      </div>

      {/* Routes */}
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
        >
          <Routes>
            <Route path="/" element={<Timeseries />} />
            <Route path="/timeseries" element={<Timeseries />} />
            <Route path="/open-counts" element={<DisputeOpenCounts />} />
            <Route path="/metrics" element={<MetricsView />} />
            <Route path="/tickets" element={<TicketsView />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
