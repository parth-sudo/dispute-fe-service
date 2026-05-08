import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Building2,
  ChevronRight,
  Clock,
  X,
  CheckCircle,
  RotateCcw,
} from 'lucide-react';
import { useView } from '../App';

// Mock merchants data - in production this would come from an API
const MOCK_MERCHANTS = [
  { id: 'jpcld', name: 'JP Cloud', acquirer: 'YBA' },
  { id: 'm_one_plus', name: 'M One Plus', acquirer: 'YBA' },
  { id: 'hyperpgqaSandbox', name: 'HyperPG QA Sandbox', acquirer: 'ICICI' },
  { id: 'jpads', name: 'JP Ads', acquirer: 'HDFC' },
  { id: 'ecadmin', name: 'EC Admin', acquirer: 'SBI' },
  { id: 'whatsapp', name: 'WhatsApp Business', acquirer: 'AXIS' },
];

// Mock disputes data
const generateMockDisputes = () => {
  const disputes = [];
  const statuses = ['PENDING', 'ACCEPTED', 'REVERTED'];
  const disputeTypes = ['Chargeback', 'Pre-Arbitration', 'Arbitration'];
  const reasonCodes = ['4837', '4540', '4808', '4855', '4860', '4870'];

  for (let i = 0; i < 15; i++) {
    const merchantAction = statuses[Math.floor(Math.random() * statuses.length)];
    const hyperpgAction = statuses[Math.floor(Math.random() * statuses.length)];
    const acquirerAction = statuses[Math.floor(Math.random() * statuses.length)];

    disputes.push({
      id: `DISP${String(i + 1).padStart(6, '0')}`,
      txnId: `TXN${Math.random().toString(36).substring(2, 15)}`,
      txnDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      disputeInitiatedDate: new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      disputeAmount: (Math.random() * 50000 + 100).toFixed(2),
      timeLeftToAction: Math.random() > 0.7 ? 'Deemed Accepted' : `${Math.floor(Math.random() * 30)} days`,
      merchantAction,
      hyperpgAction,
      acquirerAction,
      amountAccepted: '0.00',
      disputeStage: 'Initial',
      disputeStatus: 'OPEN',
      settledAt: '-',
      disputeType: disputeTypes[Math.floor(Math.random() * disputeTypes.length)],
      reasonCode: reasonCodes[Math.floor(Math.random() * reasonCodes.length)],
      reasonDescription: '-',
      orderId: Math.random() > 0.5 ? `ORD${Math.random().toString(36).substring(2, 10).toUpperCase()}` : '-',
      pmt: Math.random() > 0.5 ? 'CC' : '-',
      acquirer: 'YBA',
      resolvedBy: 'ecadmin_chandan_hs',
      actionHistory: [
        {
          id: 1,
          actionType: 'Merchant Action',
          action: 'ACCEPTED',
          remarks: 'accept',
          actionTakenBy: 'ecadmin_chandan_hs',
          timestamp: 'Oct 01, 2025 04:40 PM',
        },
        {
          id: 2,
          actionType: 'HyperPG Action',
          action: 'REVERTED',
          remarks: 'revert',
          actionTakenBy: 'hyperpg_sbx_chandan_hs_10',
          timestamp: 'Oct 10, 2025 12:25 PM',
        },
        {
          id: 3,
          actionType: 'Merchant Action',
          action: 'ACCEPTED',
          remarks: 'accept',
          actionTakenBy: 'ecadmin_chandan_hs',
          timestamp: 'Nov 06, 2025 06:53 PM',
        },
        {
          id: 4,
          actionType: 'HyperPG Action',
          action: 'REVERTED',
          remarks: 'revert',
          actionTakenBy: 'hyperpg_sbx_chandan',
          timestamp: 'Nov 06, 2025 07:11 PM',
        },
      ],
    });
  }
  return disputes;
};

// Status Badge Component
const StatusBadge = ({ status }) => {
  const styles = {
    PENDING: 'bg-amber-50 text-amber-600 border-amber-200',
    ACCEPTED: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    REVERTED: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    REJECTED: 'bg-rose-50 text-rose-600 border-rose-200',
    OPEN: 'bg-blue-50 text-blue-600 border-blue-200',
    'Deemed Accepted': 'bg-rose-50 text-rose-600 border-rose-200',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${styles[status] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
      {status}
    </span>
  );
};

// Merchant Selection View
function MerchantSelection({ onSelectMerchant }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMerchant, setSelectedMerchant] = useState(null);

  const filteredMerchants = MOCK_MERCHANTS.filter(
    (m) =>
      m.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleProceed = () => {
    if (selectedMerchant) {
      onSelectMerchant(selectedMerchant);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10"
      >
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Select Merchant</h2>
        <p className="text-slate-500">Choose a merchant to view and manage their disputes</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card-static"
      >
        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by merchant ID or name..."
            className="input-field pl-12 py-3 text-base"
          />
        </div>

        {/* Merchant List */}
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filteredMerchants.map((merchant) => (
            <button
              key={merchant.id}
              onClick={() => setSelectedMerchant(merchant)}
              className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                selectedMerchant?.id === merchant.id
                  ? 'border-indigo-600 bg-indigo-50'
                  : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  selectedMerchant?.id === merchant.id ? 'bg-indigo-600' : 'bg-slate-100'
                }`}>
                  <Building2 className={`w-6 h-6 ${selectedMerchant?.id === merchant.id ? 'text-white' : 'text-slate-500'}`} />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{merchant.name}</p>
                  <p className="text-sm text-slate-500">{merchant.id} • {merchant.acquirer}</p>
                </div>
              </div>
              {selectedMerchant?.id === merchant.id && (
                <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center">
                  <CheckCircle className="w-4 h-4 text-white" />
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Proceed Button */}
        <button
          onClick={handleProceed}
          disabled={!selectedMerchant}
          className="w-full mt-6 btn-primary py-3 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Proceed to Disputes
          <ChevronRight className="w-5 h-5" />
        </button>
      </motion.div>
    </div>
  );
}

// Dispute Detail Modal
function DisputeDetailModal({ dispute, onClose }) {
  if (!dispute) return null;

  const isOpsActionRequired = dispute.hyperpgAction === 'PENDING';
  const isMerchantAction = dispute.merchantAction === 'PENDING';

  const handleAction = (action) => {
    console.log(`Action ${action} taken for dispute ${dispute.id}`);
    // TODO: Implement API call
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-end"
        onClick={onClose}
      >
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
            <h2 className="text-lg font-bold text-slate-900">Dispute Details</h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Action History Timeline */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                Action History
              </h3>
              <div className="relative pl-4">
                <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-slate-200"></div>
                {dispute.actionHistory.map((action, index) => (
                  <motion.div
                    key={action.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="relative mb-6 last:mb-0"
                  >
                    <div className="absolute -left-4 top-0 w-3 h-3 rounded-full bg-slate-300 border-2 border-white"></div>
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                      <div className="flex items-center justify-between mb-3">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                          action.actionType.includes('Merchant')
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {action.actionType}: {action.action}
                        </span>
                        <span className="text-xs text-slate-500">{action.timestamp}</span>
                      </div>
                      <div className="space-y-1 text-sm">
                        <p className="text-slate-600">
                          <span className="text-slate-400">Remarks:</span> {action.remarks}
                        </p>
                        <p className="text-slate-600">
                          <span className="text-slate-400">Action taken by:</span>{' '}
                          <span className="font-medium text-slate-700">{action.actionTakenBy}</span>
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Basic Details */}
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">Basic Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Acquirer</p>
                  <p className="font-semibold text-slate-900">{dispute.acquirer}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Time left to take action</p>
                  {dispute.timeLeftToAction === 'Deemed Accepted' ? (
                    <StatusBadge status="Deemed Accepted" />
                  ) : (
                    <p className="font-semibold text-slate-900">{dispute.timeLeftToAction}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Amount Accepted</p>
                  <p className="font-semibold text-slate-900">₹{dispute.amountAccepted}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Merchant Action</p>
                  <StatusBadge status={dispute.merchantAction} />
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Acquirer Action</p>
                  <StatusBadge status={dispute.acquirerAction} />
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Ops Action</p>
                  <StatusBadge status={dispute.hyperpgAction} />
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-slate-500 mb-1">Resolved By</p>
                  <p className="font-semibold text-slate-900">{dispute.resolvedBy}</p>
                </div>
              </div>
            </div>

            {/* Dispute Details */}
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">Dispute Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Dispute Id</p>
                  <p className="font-semibold text-slate-900 text-sm break-all">{dispute.id}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Dispute Stage</p>
                  <p className="font-semibold text-slate-900">{dispute.disputeStage}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Dispute Status</p>
                  <p className="font-semibold text-slate-900">{dispute.disputeStatus}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Dispute Initiated Date</p>
                  <p className="font-semibold text-slate-900">{dispute.disputeInitiatedDate}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Settled At</p>
                  <p className="font-semibold text-slate-900">{dispute.settledAt}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Dispute Amount</p>
                  <p className="font-semibold text-slate-900">₹{parseFloat(dispute.disputeAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Dispute Type</p>
                  <p className="font-semibold text-slate-900">{dispute.disputeType}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Reason Code</p>
                  <p className="font-semibold text-slate-900">{dispute.reasonCode}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-slate-500 mb-1">Reason Description</p>
                  <p className="font-semibold text-slate-900">{dispute.reasonDescription}</p>
                </div>
              </div>
            </div>

            {/* Transaction Details */}
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">Transaction Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Txn Id</p>
                  <p className="font-semibold text-slate-900 text-sm break-all">{dispute.txnId}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Txn Date</p>
                  <p className="font-semibold text-slate-900">{dispute.txnDate}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Order Id</p>
                  <p className="font-semibold text-slate-900">{dispute.orderId}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Pmt</p>
                  <p className="font-semibold text-slate-900">{dispute.pmt}</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="sticky bottom-0 bg-white border-t border-slate-200 pt-4 pb-2">
              {isOpsActionRequired ? (
                <div className="flex gap-3">
                  <button
                    onClick={() => handleAction('REVERT')}
                    className="flex-1 btn-secondary py-3 flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Revert
                  </button>
                  <button
                    onClick={() => handleAction('APPROVE')}
                    className="flex-1 btn-primary py-3 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Approve
                  </button>
                </div>
              ) : isMerchantAction ? (
                <div className="flex gap-3">
                  <button
                    onClick={() => handleAction('REJECT')}
                    className="flex-1 btn-secondary py-3 flex items-center justify-center gap-2 border-rose-200 text-rose-600 hover:bg-rose-50"
                  >
                    <X className="w-4 h-4" />
                    Reject
                  </button>
                  <button
                    onClick={() => handleAction('ACCEPT')}
                    className="flex-1 btn-primary py-3 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Accept
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Disputes List View
function DisputesList({ merchant, onBack }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // all, ops-action, merchant-action

  const disputes = generateMockDisputes();

  const filteredDisputes = disputes.filter((d) => {
    const matchesSearch = d.txnId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         d.id.toLowerCase().includes(searchTerm.toLowerCase());
    if (activeTab === 'ops-action') return matchesSearch && d.hyperpgAction === 'PENDING';
    if (activeTab === 'merchant-action') return matchesSearch && d.merchantAction === 'PENDING';
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          {onBack && (
            <button
              onClick={onBack}
              className="text-sm text-slate-500 hover:text-indigo-600 flex items-center gap-1 mb-2"
            >
              ← Back to Merchants
            </button>
          )}
          <h2 className="section-title">{merchant.name}</h2>
          <p className="section-subtitle">Manage disputes for {merchant.id}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {[
          { id: 'all', label: 'All Tickets', count: disputes.length },
          { id: 'ops-action', label: 'Ops Action Required', count: disputes.filter(d => d.hyperpgAction === 'PENDING').length },
          { id: 'merchant-action', label: 'Merchant Action', count: disputes.filter(d => d.merchantAction === 'PENDING').length },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.label}
            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
              activeTab === tab.id ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Txn ID or Dispute ID..."
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Disputes Table */}
      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="table-header">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Txn Id</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Txn Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Dispute Initiated Date</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Dispute Amount</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Time Left to Action</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Merchant Action</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Ops Action</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Acquirer Action</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Amount Accepted</th>
              </tr>
            </thead>
            <tbody>
              {filteredDisputes.map((dispute, i) => (
                <motion.tr
                  key={dispute.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02 }}
                  className="table-row cursor-pointer hover:bg-slate-50/80"
                  onClick={() => setSelectedDispute(dispute)}
                >
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-indigo-600 max-w-[150px] truncate">
                    {dispute.txnId}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600">
                    {new Date(dispute.txnDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600">
                    {new Date(dispute.disputeInitiatedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-semibold text-slate-900">
                    ₹{parseFloat(dispute.disputeAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {dispute.timeLeftToAction === 'Deemed Accepted' ? (
                      <StatusBadge status="Deemed Accepted" />
                    ) : (
                      <span className="text-sm text-slate-600">{dispute.timeLeftToAction}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge status={dispute.merchantAction} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge status={dispute.hyperpgAction} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge status={dispute.acquirerAction} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-semibold text-slate-900">
                    ₹{dispute.amountAccepted}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispute Detail Modal */}
      {selectedDispute && (
        <DisputeDetailModal
          dispute={selectedDispute}
          onClose={() => setSelectedDispute(null)}
        />
      )}
    </div>
  );
}

// Default merchant for Merchant View
const DEFAULT_MERCHANT = { id: 'jpcld', name: 'JP Cloud', acquirer: 'YBA' };

// Main Component
export default function DisputeResolution() {
  const [selectedMerchant, setSelectedMerchant] = useState(null);
  const { currentView } = useView();

  // In Merchant View, skip selection and use default merchant
  if (currentView === 'merchant') {
    return <DisputesList merchant={DEFAULT_MERCHANT} onBack={null} />;
  }

  if (!selectedMerchant) {
    return <MerchantSelection onSelectMerchant={setSelectedMerchant} />;
  }

  return <DisputesList merchant={selectedMerchant} onBack={() => setSelectedMerchant(null)} />;
}
