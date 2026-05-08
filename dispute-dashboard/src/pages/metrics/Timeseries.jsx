import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Calendar,
  Loader2,
  Filter,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  Scale,
} from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import api from '../../services/api';

// Generate dummy timeseries data for visualization
const generateDummyTimeseriesData = () => {
  const data = [];
  const today = new Date();

  for (let i = 29; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // Generate realistic-looking trend data with some randomness
    const baseChargeback = 150 + Math.sin(i * 0.3) * 30;
    const basePreArb = 45 + Math.sin(i * 0.4 + 1) * 15;
    const baseArb = 12 + Math.sin(i * 0.5 + 2) * 5;

    data.push({
      txn_date: dateStr,
      dispute_type: 'Chargebacks',
      open_counts: Math.max(50, Math.round(baseChargeback + Math.random() * 40 - 20)),
    });
    data.push({
      txn_date: dateStr,
      dispute_type: 'PreArbitration',
      open_counts: Math.max(10, Math.round(basePreArb + Math.random() * 20 - 10)),
    });
    data.push({
      txn_date: dateStr,
      dispute_type: 'Arbitration',
      open_counts: Math.max(2, Math.round(baseArb + Math.random() * 8 - 4)),
    });
  }

  return {
    status: true,
    data: {
      data,
      counts: [
        {
          acquirer: 'YBA',
          mid: 'jpcld',
          chargeback_count: 4200,
          pre_arbitration_count: 1250,
          arbitration_count: 320,
          complaints_count: 890,
        },
        {
          acquirer: 'ICICI',
          mid: 'm_one_plus',
          chargeback_count: 3100,
          pre_arbitration_count: 890,
          arbitration_count: 210,
          complaints_count: 650,
        },
        {
          acquirer: 'HDFC',
          mid: 'hyperpgqaSandbox',
          chargeback_count: 2800,
          pre_arbitration_count: 720,
          arbitration_count: 180,
          complaints_count: 540,
        },
        {
          acquirer: 'SBI',
          mid: 'jpads',
          chargeback_count: 2100,
          pre_arbitration_count: 580,
          arbitration_count: 140,
          complaints_count: 420,
        },
        {
          acquirer: 'AXIS',
          mid: 'ecadmin',
          chargeback_count: 1800,
          pre_arbitration_count: 450,
          arbitration_count: 110,
          complaints_count: 380,
        },
        {
          acquirer: 'KOTAK',
          mid: 'whatsapp',
          chargeback_count: 1500,
          pre_arbitration_count: 320,
          arbitration_count: 80,
          complaints_count: 290,
        },
      ],
    },
  };
};

// Fetch timeseries data from the disputes API
const fetchDisputeTimeseries = async (params) => {
  // TODO: Uncomment when API is ready
  // const response = await api.get('/recon/settlements/v2/disputes/chargebacks/analytics/timeseries', { params });
  // return response.data;

  // Return dummy data for now
  await new Promise((resolve) => setTimeout(resolve, 500));
  return generateDummyTimeseriesData();
};

const StatCard = ({ title, value, icon: Icon, color }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="card-static"
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="text-3xl font-bold text-slate-900 mt-1">{value.toLocaleString()}</p>
      </div>
      <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </motion.div>
);

export default function Timeseries() {
  const { error: showError } = useToast();
  const [startDate, setStartDate] = useState('2026-05-01');
  const [endDate, setEndDate] = useState('2026-05-07');
  const [filters, setFilters] = useState({
    start_date: '2026-05-01',
    end_date: '2026-05-07',
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['dispute-timeseries', filters],
    queryFn: () => fetchDisputeTimeseries(filters),
    onError: (err) => showError(err.message || 'Failed to fetch timeseries data'),
  });

  const handleApplyFilters = () => {
    setFilters({
      start_date: startDate,
      end_date: endDate,
    });
  };

  const handleClearFilters = () => {
    setStartDate('2026-05-01');
    setEndDate('2026-05-07');
    setFilters({
      start_date: '2026-05-01',
      end_date: '2026-05-07',
    });
  };

  // Extract data from response
  const countsData = data?.data?.counts || [];
  const timeseriesData = data?.data?.data || [];

  // Process timeseries data for charts - group by dispute_type
  const chartData = timeseriesData.reduce((acc, item) => {
    const date = item.txn_date;
    if (!acc[date]) acc[date] = { date };
    acc[date][item.dispute_type] = item.open_counts;
    return acc;
  }, {});

  const chartDataArray = Object.values(chartData).sort((a, b) => new Date(a.date) - new Date(b.date));

  // Calculate totals for summary cards
  const totals = countsData.reduce(
    (acc, item) => ({
      chargebacks: acc.chargebacks + (item.chargeback_count || 0),
      preArbitration: acc.preArbitration + (item.pre_arbitration_count || 0),
      arbitration: acc.arbitration + (item.arbitration_count || 0),
      complaints: acc.complaints + (item.complaints_count || 0),
    }),
    { chargebacks: 0, preArbitration: 0, arbitration: 0, complaints: 0 }
  );

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Chargebacks"
          value={totals.chargebacks}
          icon={TrendingUp}
          color="bg-blue-500"
        />
        <StatCard
          title="Pre-Arbitration"
          value={totals.preArbitration}
          icon={AlertTriangle}
          color="bg-amber-500"
        />
        <StatCard
          title="Arbitration"
          value={totals.arbitration}
          icon={Scale}
          color="bg-rose-500"
        />
        <StatCard
          title="Complaints"
          value={totals.complaints}
          icon={TrendingUp}
          color="bg-emerald-500"
        />
      </div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card-static">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-slate-700">
            <Filter className="w-4 h-4" />
            <h3 className="font-semibold text-sm">Filters</h3>
          </div>
          <button onClick={() => refetch()} className="btn-ghost text-xs">
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative max-w-xs">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <div className="relative max-w-xs">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <div className="flex gap-2">
            <button onClick={handleApplyFilters} className="btn-primary">
              Apply
            </button>
            <button onClick={handleClearFilters} className="btn-secondary">
              Clear
            </button>
          </div>
        </div>
      </motion.div>

      {isLoading ? (
        <div className="h-96 flex items-center justify-center card-static">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            <p className="text-sm text-slate-500">Loading timeseries data...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Graphs Row - 2 per row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chargebacks Graph */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card-static"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-900">Chargebacks - Open Count Trend</h3>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartDataArray}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'white',
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="Chargebacks"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Pre-Arbitration Graph */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card-static"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                </div>
                <h3 className="font-semibold text-slate-900">Pre-Arbitration - Open Count Trend</h3>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartDataArray}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'white',
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="PreArbitration"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>

          {/* Arbitration Graph - Full width */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card-static"
          >
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-rose-100 rounded-lg flex items-center justify-center">
                <Scale className="w-4 h-4 text-rose-600" />
              </div>
              <h3 className="font-semibold text-slate-900">Arbitration - Open Count Trend</h3>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartDataArray}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Arbitration"
                    stroke="#f43f5e"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
