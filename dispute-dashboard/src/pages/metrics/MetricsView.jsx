import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Calendar,
  ChevronDown,
  Clock,
  FileText,
  Scale,
  AlertTriangle,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { getChargebackSummary } from '../../services/api';
import { useToast } from '../../hooks/useToast';

const DISPUTE_TABS = [
  { id: 'chargebacks', label: 'Chargebacks', icon: FileText },
  { id: 'pre-arbitration', label: 'Pre-Arbitration', icon: AlertTriangle },
  { id: 'arbitration', label: 'Arbitration', icon: Scale },
];

const SUMMARY_CATEGORIES = {
  chargebacks: [
    { key: 'accepted', label: 'Accepted Chargebacks', color: 'text-emerald-600' },
    { key: 'deemed_accepted', label: 'Deemed Accepted Chargebacks', color: 'text-amber-600' },
    { key: 'rejected', label: 'Rejected Chargebacks', color: 'text-rose-600' },
    { key: 'pending', label: 'Pending Chargebacks', color: 'text-blue-600' },
  ],
  'pre-arbitration': [
    { key: 'accepted', label: 'Accepted Pre-Arbitration', color: 'text-emerald-600' },
    { key: 'rejected', label: 'Rejected Pre-Arbitration', color: 'text-rose-600' },
    { key: 'pending', label: 'Pending Pre-Arbitration', color: 'text-amber-600' },
  ],
  arbitration: [
    { key: 'accepted', label: 'Accepted Arbitration', color: 'text-emerald-600' },
    { key: 'rejected', label: 'Rejected Arbitration', color: 'text-rose-600' },
    { key: 'pending', label: 'Pending Arbitration', color: 'text-amber-600' },
  ],
};

// Mock data generator
const generateMockSummary = (type) => {
  const baseCount = Math.floor(Math.random() * 50) + 10;
  return {
    count: baseCount,
    average_tat: -(Math.floor(Math.random() * 2000) + 100),
    total_txn: Math.random() > 0.5 ? baseCount * 2 : 'NA',
    breakdown: {
      accepted: Math.floor(Math.random() * baseCount * 0.2),
      deemed_accepted: Math.floor(Math.random() * baseCount * 0.1),
      rejected: Math.floor(Math.random() * baseCount * 0.4),
      pending: Math.floor(Math.random() * baseCount * 0.3),
    },
  };
};

export default function MetricsView() {
  const { error: showError } = useToast();
  const [activeTab, setActiveTab] = useState('chargebacks');
  const [dateRange, setDateRange] = useState({
    start: '2024-04-01',
    end: '2024-04-30',
  });
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Fetch summary data
  const { data: summaryData, isLoading } = useQuery({
    queryKey: ['metrics-summary', activeTab, dateRange],
    queryFn: () => getChargebackSummary({
      start_date: dateRange.start,
      end_date: dateRange.end,
      type: 'Metrics',
    }),
    onError: (err) => showError(err.message),
  });

  // Use mock data for now (fallback)
  const data = summaryData?.data || generateMockSummary(activeTab);
  const categories = SUMMARY_CATEGORIES[activeTab] || SUMMARY_CATEGORIES.chargebacks;

  const formatDateDisplay = () => {
    const start = new Date(dateRange.start);
    const end = new Date(dateRange.end);
    return `${start.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })} → ${end.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}`;
  };

  return (
    <div className="space-y-6">
      {/* Main Summary Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
      >
        <div className="flex flex-col lg:flex-row">
          {/* Left Sidebar - Tabs */}
          <div className="lg:w-64 bg-slate-50/50 border-r border-slate-200 p-4">
            {/* Date Picker */}
            <div className="mb-6">
              <button
                onClick={() => setShowDatePicker(!showDatePicker)}
                className="w-full flex items-center justify-between px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 hover:border-indigo-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span>{formatDateDisplay()}</span>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showDatePicker ? 'rotate-180' : ''}`} />
              </button>

              {/* Date Picker Dropdown */}
              {showDatePicker && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 p-4 bg-white border border-slate-200 rounded-xl shadow-lg"
                >
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-medium text-slate-500 mb-1 block">Start Date</label>
                      <input
                        type="date"
                        value={dateRange.start}
                        onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                        className="input-field text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-500 mb-1 block">End Date</label>
                      <input
                        type="date"
                        value={dateRange.end}
                        onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                        className="input-field text-sm"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Tab Navigation */}
            <nav className="space-y-1">
              {DISPUTE_TABS.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                        : 'text-slate-600 hover:bg-white hover:shadow-sm'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-indigo-600' : 'text-slate-400'}`} />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Main Content */}
          <div className="flex-1 p-6">
            {isLoading ? (
              <div className="h-96 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              </div>
            ) : (
              <>
                {/* Header with Stats */}
                <div className="flex flex-wrap items-center gap-4 mb-8 pb-6 border-b border-slate-100">
                  <h2 className="text-2xl font-bold text-slate-900 capitalize">
                    {activeTab.replace('-', ' ')}
                  </h2>
                  <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Count:</span>
                      <span className="font-semibold text-slate-900">{data.count || 0}</span>
                    </div>
                    <div className="h-4 w-px bg-slate-200"></div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-500">Average TAT:</span>
                      <span className={`font-semibold ${data.average_tat < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {data.average_tat || 0} Days
                      </span>
                    </div>
                    <div className="h-4 w-px bg-slate-200"></div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Total Txn:</span>
                      <span className="font-semibold text-slate-900">{data.total_txn || 'NA'}</span>
                    </div>
                  </div>
                </div>

                {/* Categories Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {categories.map((category, index) => (
                    <motion.div
                      key={category.key}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex items-center justify-between p-5 rounded-xl border border-slate-100 bg-slate-50/30 hover:bg-slate-50 hover:border-slate-200 transition-all"
                    >
                      <span className="font-medium text-slate-700">{category.label}</span>
                      <span className={`text-lg font-bold ${category.color}`}>
                        {data.breakdown?.[category.key] || 0}
                      </span>
                    </motion.div>
                  ))}
                </div>

                {/* View History Link */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="mt-8 pt-6 border-t border-slate-100"
                >
                  <button className="group flex items-center gap-2 text-indigo-600 hover:text-indigo-700 font-medium transition-colors">
                    <span className="bg-indigo-50 px-3 py-1.5 rounded-lg group-hover:bg-indigo-100 transition-colors">
                      click here
                    </span>
                    <span className="text-slate-600 group-hover:text-slate-700">
                      to view all {activeTab.replace('-', ' ')} history
                    </span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                </motion.div>
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* Additional Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-static"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Resolved</p>
              <p className="text-2xl font-bold text-slate-900">
                {(data.breakdown?.accepted || 0) + (data.breakdown?.rejected || 0)}
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-static"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Pending Actions</p>
              <p className="text-2xl font-bold text-slate-900">{data.breakdown?.pending || 0}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card-static"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-rose-100 rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-rose-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Critical Alerts</p>
              <p className="text-2xl font-bold text-slate-900">{data.breakdown?.deemed_accepted || 0}</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
