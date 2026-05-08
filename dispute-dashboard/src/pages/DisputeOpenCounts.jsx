import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Loader2,
  Filter,
  RefreshCw,
  Building2,
} from 'lucide-react';
import { useToast } from '../hooks/useToast';
import api from '../services/api';

// Generate dummy data for Dispute Open Counts
const generateDummyDisputeData = () => {
  const merchants = [
    { mid: 'jpcld', acquirer: 'YBA' },
    { mid: 'm_one_plus', acquirer: 'ICICI' },
    { mid: 'hyperpgqaSandbox', acquirer: 'HDFC' },
    { mid: 'jpads', acquirer: 'SBI' },
    { mid: 'ecadmin', acquirer: 'AXIS' },
    { mid: 'whatsapp', acquirer: 'KOTAK' },
  ];

  const counts = merchants.map((m) => ({
    mid: m.mid,
    acquirer: m.acquirer,
    chargeback_count: Math.floor(Math.random() * 500) + 50,
    complaints_count: Math.floor(Math.random() * 200) + 20,
    pre_arbitration_count: Math.floor(Math.random() * 150) + 10,
    arbitration_count: Math.floor(Math.random() * 80) + 5,
    tat_count: Math.floor(Math.random() * 100),
    ops_action_req_count: Math.floor(Math.random() * 60),
  }));

  return {
    status: true,
    data: {
      counts,
    },
  };
};

// Fetch timeseries data from the API
const fetchDisputeTimeseries = async (params) => {
  // TODO: Uncomment when API is ready
  // const response = await api.get('/recon/settlements/v2/disputes/chargebacks/analytics/timeseries', { params });
  // return response.data;

  // Return dummy data for now
  await new Promise((resolve) => setTimeout(resolve, 500));
  return generateDummyDisputeData();
};

export default function DisputeOpenCounts() {
  const { error: showError } = useToast();
  const [merchantName, setMerchantName] = useState('');
  const [filters, setFilters] = useState({
    start_date: '2026-05-01',
    end_date: '2026-05-07',
    merchant_id: 'ALL',
    acquirer: 'ALL',
    pmt: '',
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['dispute-resolution', filters],
    queryFn: () => fetchDisputeTimeseries(filters),
    onError: (err) => showError(err.message || 'Failed to fetch data'),
  });

  const handleApplyFilter = () => {
    setFilters({
      start_date: '2026-05-01',
      end_date: '2026-05-07',
      merchant_id: merchantName || 'ALL',
      acquirer: 'ALL',
      pmt: '',
    });
  };

  const handleClearFilter = () => {
    setMerchantName('');
    setFilters({
      start_date: '2026-05-01',
      end_date: '2026-05-07',
      merchant_id: 'ALL',
      acquirer: 'ALL',
      pmt: '',
    });
  };

  // Extract data from response
  const countsData = data?.data?.counts || [];

  // Calculate totals
  const totals = countsData.reduce(
    (acc, item) => ({
      chargebacks: acc.chargebacks + (item.chargeback_count || 0),
      preArbitration: acc.preArbitration + (item.pre_arbitration_count || 0),
      arbitration: acc.arbitration + (item.arbitration_count || 0),
      complaints: acc.complaints + (item.complaints_count || 0),
      opsAction: acc.opsAction + (item.ops_action_req_count || 0),
      tat: acc.tat + (item.tat_count || 0),
    }),
    { chargebacks: 0, preArbitration: 0, arbitration: 0, complaints: 0, opsAction: 0, tat: 0 }
  );

  const StatCard = ({ title, value, color }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-static"
    >
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{value.toLocaleString()}</p>
    </motion.div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="section-title">Dispute Open Counts</h2>
          <p className="section-subtitle">View dispute counts by merchant</p>
        </div>
        <button onClick={() => refetch()} className="btn-ghost">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Open Chargebacks" value={totals.chargebacks} color="text-blue-600" />
        <StatCard title="Open Complaints" value={totals.complaints} color="text-emerald-600" />
        <StatCard title="Open Pre-Arb" value={totals.preArbitration} color="text-amber-600" />
        <StatCard title="Open Arbitration" value={totals.arbitration} color="text-rose-600" />
        <StatCard title="TAT < 3" value={totals.tat} color="text-purple-600" />
        <StatCard title="Ops Action Req" value={totals.opsAction} color="text-indigo-600" />
      </div>

      {/* Merchant Filter */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card-static">
        <div className="flex items-center gap-2 mb-4 text-slate-700">
          <Filter className="w-4 h-4" />
          <h3 className="font-semibold text-sm">Filter by Merchant</h3>
        </div>
        <div className="flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              placeholder="Enter merchant Id..."
              className="input-field pl-10"
            />
          </div>
          <button onClick={handleApplyFilter} className="btn-primary">
            Search
          </button>
          <button onClick={handleClearFilter} className="btn-secondary">
            Clear
          </button>
        </div>
      </motion.div>

      {/* Counts Table */}
      <div className="table-container">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          {isLoading && <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="table-header">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Merchant</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Open Chargebacks</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Open Complaints</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Open Pre Arbitration</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Open Arbitration</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">TAT &lt; 3</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Ops Action Required</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
                    Loading data...
                  </td>
                </tr>
              ) : countsData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No data found
                  </td>
                </tr>
              ) : (
                countsData.map((item, i) => (
                  <motion.tr
                    key={`${item.acquirer}-${item.mid}-${i}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.01 }}
                    className="table-row"
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                      <span className="font-semibold text-slate-900">{item.mid}</span>
                      <span className="text-xs text-slate-400 ml-2">({item.acquirer})</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-semibold text-blue-600">{item.chargeback_count}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-right text-emerald-600">{item.complaints_count}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-semibold text-amber-600">{item.pre_arbitration_count}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-semibold text-rose-600">{item.arbitration_count}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-right">
                      <span className={`${item.tat_count > 0 ? 'text-purple-600 font-semibold' : 'text-slate-400'}`}>
                        {item.tat_count}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-right">
                      <span className={`${item.ops_action_req_count > 0 ? 'text-indigo-600 font-semibold' : 'text-slate-400'}`}>
                        {item.ops_action_req_count}
                      </span>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
