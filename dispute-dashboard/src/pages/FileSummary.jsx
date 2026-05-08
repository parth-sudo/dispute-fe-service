import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Filter,
  RefreshCw,
} from 'lucide-react';
import { useToast } from '../hooks/useToast';
import api from '../services/api';

const DISPUTE_TABS = [
  { id: 'chargeback', label: 'Chargeback', color: 'blue' },
  { id: 'pre_arbitration', label: 'Pre-Arb', color: 'amber' },
  { id: 'arbitration', label: 'Arb', color: 'rose' },
];

// Mock data generator for development
const generateMockData = (disputeType, page, pageSize) => {
  const total = 125;
  const data = [];

  const statuses = ['OPEN', 'ACCEPTED', 'REJECTED', 'PENDING'];
  const merchants = ['jpcld', 'm_one_plus', 'hyperpgqaSandbox', 'jpads', 'ecadmin', 'whatsapp'];
  const acquirers = ['YBA', 'ICICI', 'HDFC', 'SBI', 'AXIS', 'KOTAK'];

  for (let i = 0; i < pageSize; i++) {
    const idx = (page - 1) * pageSize + i;
    if (idx >= total) break;

    data.push({
      id: `${disputeType.toUpperCase()}${String(idx + 1).padStart(6, '0')}`,
      txn_id: `TXN${String(Math.floor(Math.random() * 999999)).padStart(6, '0')}`,
      merchant_id: merchants[idx % merchants.length],
      acquirer: acquirers[idx % acquirers.length],
      amount: (Math.random() * 50000 + 1000).toFixed(2),
      status: statuses[idx % statuses.length],
      created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      tat_days: Math.floor(Math.random() * 30),
      reason_code: `CODE${Math.floor(Math.random() * 99)}`,
    });
  }

  return {
    data,
    total,
    page,
    page_size: pageSize,
    total_pages: Math.ceil(total / pageSize),
  };
};

// Fetch disputes from API
const fetchDisputes = async (params) => {
  const { dispute_type, page, page_size, current_date } = params;

  // Build query params
  const queryParams = {
    dispute_type,
    page,
    page_size,
  };

  if (current_date) queryParams.current_date = current_date;
  // tenant_id and mid will be taken from auth headers automatically

  // TODO: Replace with actual API endpoint when available
  // const response = await api.get('/recon/settlements/v2/disputes/files', { params: queryParams });
  // return response.data;

  // Mock data for now
  await new Promise((resolve) => setTimeout(resolve, 500));
  return generateMockData(dispute_type, page, page_size);
};

const StatusBadge = ({ status }) => {
  const styles = {
    OPEN: 'bg-blue-50 text-blue-600 border-blue-200',
    ACCEPTED: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    REJECTED: 'bg-rose-50 text-rose-600 border-rose-200',
    PENDING: 'bg-amber-50 text-amber-600 border-amber-200',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${styles[status] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>
      {status}
    </span>
  );
};

export default function FileSummary() {
  const { error: showError } = useToast();
  const [activeTab, setActiveTab] = useState('chargeback');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState({
    current_date: new Date().toISOString().split('T')[0],
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['file-summary', activeTab, page, pageSize, filters],
    queryFn: () =>
      fetchDisputes({
        dispute_type: activeTab,
        page,
        page_size: pageSize,
        ...filters,
      }),
    onError: (err) => showError(err.message || 'Failed to fetch data'),
  });

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setPage(1); // Reset to first page on tab change
  };

  const handleApplyFilters = () => {
    setPage(1);
    refetch();
  };

  const handleClearFilters = () => {
    setFilters({
      current_date: new Date().toISOString().split('T')[0],
    });
    setPage(1);
    refetch();
  };

  const disputes = data?.data || [];
  const totalRecords = data?.total || 0;
  const totalPages = data?.total_pages || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="section-title flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-600" />
            File Summary
          </h2>
          <p className="section-subtitle">View disputed transactions by type</p>
        </div>
        <button onClick={() => refetch()} className="btn-ghost">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card-static">
        <div className="flex items-center gap-2 mb-4 text-slate-700">
          <Filter className="w-4 h-4" />
          <h3 className="font-semibold text-sm">Filters</h3>
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 max-w-xs">
            <label className="block text-xs font-medium text-slate-500 mb-1">Current Date</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="date"
                value={filters.current_date}
                onChange={(e) => setFilters({ ...filters, current_date: e.target.value })}
                className="input-field pl-10"
              />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <button onClick={handleApplyFilters} className="btn-primary">
              Apply
            </button>
            <button onClick={handleClearFilters} className="btn-secondary">
              Clear
            </button>
          </div>
        </div>
      </motion.div>

      {/* Dispute Type Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex gap-1">
          {DISPUTE_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-all duration-200 ${
                activeTab === tab.id
                  ? `border-${tab.color}-600 text-${tab.color}-600`
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="table-container"
        >
          {/* Toolbar */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/50">
            <div className="text-sm text-slate-600">
              Showing <span className="font-semibold text-slate-900">{Math.min((page - 1) * pageSize + 1, totalRecords)}</span> -{' '}
              <span className="font-semibold text-slate-900">{Math.min(page * pageSize, totalRecords)}</span> of{' '}
              <span className="font-semibold text-slate-900">{totalRecords}</span> records
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-500">Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                className="input-field py-1.5 w-20 text-sm"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="h-64 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="table-header">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">ID</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Txn ID</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Merchant</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Acquirer</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Reason Code</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Created</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">TAT (Days)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {disputes.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                          No records found
                        </td>
                      </tr>
                    ) : (
                      disputes.map((item, i) => (
                        <motion.tr
                          key={item.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.02 }}
                          className="table-row"
                        >
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-indigo-600">{item.id}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 font-mono">{item.txn_id}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-slate-900">{item.merchant_id}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600">{item.acquirer}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-semibold text-slate-900">
                            ₹{Number(item.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600">{item.reason_code}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600">
                            {new Date(item.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-right">
                            <span className={item.tat_days > 20 ? 'text-rose-600 font-semibold' : 'text-slate-600'}>
                              {item.tat_days}
                            </span>
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50/50">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum = totalPages <= 5
                      ? i + 1
                      : page <= 3
                      ? i + 1
                      : page >= totalPages - 2
                      ? totalPages - 4 + i
                      : page - 2 + i;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                          page === pageNum
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
