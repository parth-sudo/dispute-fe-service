import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  RefreshCw,
  Webhook,
  Mail,
  MessageSquare,
  Check,
  ChevronRight,
  Trash2,
  Edit2,
  AlertCircle,
  CheckCircle2,
  Search,
  Filter,
  Code,
} from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { updateNotificationConfig } from '../services/api';

const ALERT_TYPES = [
  { id: 'webhook', label: 'Webhook', icon: Webhook, color: 'blue', desc: 'Send HTTP callbacks to your endpoint' },
  { id: 'email', label: 'Email', icon: Mail, color: 'emerald', desc: 'Receive email notifications' },
  { id: 'slack', label: 'Slack', icon: MessageSquare, color: 'purple', desc: 'Get Slack channel notifications' },
];

// Mock merchants data
const MOCK_MERCHANTS = [
  { id: 'jpcld', name: 'JP Cloud', acquirer: 'YBA', status: 'active' },
  { id: 'm_one_plus', name: 'M One Plus', acquirer: 'ICICI', status: 'active' },
  { id: 'hyperpgqaSandbox', name: 'HyperPG QA Sandbox', acquirer: 'HDFC', status: 'active' },
  { id: 'jpads', name: 'JP Ads', acquirer: 'SBI', status: 'active' },
  { id: 'ecadmin', name: 'EC Admin', acquirer: 'AXIS', status: 'active' },
  { id: 'whatsapp', name: 'WhatsApp Business', acquirer: 'KOTAK', status: 'active' },
];

// Status Badge Component
const StatusBadge = ({ status }) => {
  const styles = {
    active: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    inactive: 'bg-slate-50 text-slate-500 border-slate-200',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${styles[status] || styles.inactive}`}>
      {status}
    </span>
  );
};

// Step Indicator
const StepIndicator = ({ currentStep, steps }) => (
  <div className="flex items-center gap-2 mb-8">
    {steps.map((step, index) => (
      <div key={step.id} className="flex items-center">
        <div
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
            currentStep >= step.id
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 text-slate-500'
          }`}
        >
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
            currentStep >= step.id ? 'bg-white text-indigo-600' : 'bg-slate-200 text-slate-500'
          }`}>
            {currentStep > step.id ? <Check className="w-4 h-4" /> : step.id}
          </span>
          {step.label}
        </div>
        {index < steps.length - 1 && (
          <ChevronRight className={`w-5 h-5 mx-2 ${currentStep > step.id ? 'text-indigo-600' : 'text-slate-300'}`} />
        )}
      </div>
    ))}
  </div>
);

// Merchant Selection Step
function MerchantSelectionStep({ selectedMerchants, setSelectedMerchants, onNext }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const filteredMerchants = MOCK_MERCHANTS.filter((m) => {
    const matchesSearch = m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         m.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || m.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const toggleMerchant = (merchantId) => {
    setSelectedMerchants((prev) =>
      prev.includes(merchantId)
        ? prev.filter((id) => id !== merchantId)
        : [...prev, merchantId]
    );
  };

  const selectAll = () => {
    setSelectedMerchants(filteredMerchants.map((m) => m.id));
  };

  const deselectAll = () => {
    setSelectedMerchants([]);
  };

  return (
    <div className="space-y-6">
      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search merchants..."
            className="input-field pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input-field py-2"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Selection Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={selectAll} className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">
            Select All
          </button>
          <span className="text-slate-300">|</span>
          <button onClick={deselectAll} className="text-sm text-slate-500 hover:text-slate-700">
            Deselect All
          </button>
        </div>
        <span className="text-sm text-slate-500">
          {selectedMerchants.length} of {MOCK_MERCHANTS.length} selected
        </span>
      </div>

      {/* Merchant Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMerchants.map((merchant) => {
          const isSelected = selectedMerchants.includes(merchant.id);
          return (
            <motion.button
              key={merchant.id}
              onClick={() => toggleMerchant(merchant.id)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`relative p-4 rounded-xl border-2 text-left transition-all ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-50'
                  : 'border-slate-200 bg-white hover:border-indigo-300'
              }`}
            >
              {isSelected && (
                <div className="absolute top-3 right-3 w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-white" />
                </div>
              )}
              <div className="flex items-start gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  isSelected ? 'bg-indigo-200' : 'bg-slate-100'
                }`}>
                  <span className="text-lg font-bold text-slate-600">
                    {merchant.name.charAt(0)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-slate-900 truncate">{merchant.name}</h4>
                  <p className="text-sm text-slate-500">{merchant.id}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <StatusBadge status={merchant.status} />
                    <span className="text-xs text-slate-400">{merchant.acquirer}</span>
                  </div>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredMerchants.length === 0 && (
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">No merchants found</p>
        </div>
      )}

      {/* Next Button */}
      <div className="flex justify-end pt-4 border-t border-slate-100">
        <button
          onClick={onNext}
          disabled={selectedMerchants.length === 0}
          className="btn-primary flex items-center gap-2 px-8"
        >
          Continue
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

// Alert Type Selection Step
function AlertTypeStep({ selectedMerchants, selectedAlertType, setSelectedAlertType, onBack, onNext }) {
  return (
    <div className="space-y-6">
      {/* Selected Merchants Summary */}
      <div className="bg-slate-50 rounded-xl p-4">
        <h4 className="text-sm font-medium text-slate-700 mb-2">Configuring for:</h4>
        <div className="flex flex-wrap gap-2">
          {selectedMerchants.slice(0, 5).map((id) => {
            const merchant = MOCK_MERCHANTS.find((m) => m.id === id);
            return (
              <span key={id} className="px-3 py-1 bg-white rounded-full text-sm text-slate-700 border border-slate-200">
                {merchant?.name || id}
              </span>
            );
          })}
          {selectedMerchants.length > 5 && (
            <span className="px-3 py-1 bg-white rounded-full text-sm text-slate-500 border border-slate-200">
              +{selectedMerchants.length - 5} more
            </span>
          )}
        </div>
      </div>

      {/* Alert Type Options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {ALERT_TYPES.map((type) => {
          const Icon = type.icon;
          const isSelected = selectedAlertType === type.id;
          const colorClasses = {
            blue: 'bg-blue-50 border-blue-200 text-blue-700 hover:border-blue-300',
            emerald: 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:border-emerald-300',
            purple: 'bg-purple-50 border-purple-200 text-purple-700 hover:border-purple-300',
          };

          return (
            <motion.button
              key={type.id}
              onClick={() => setSelectedAlertType(type.id)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`relative p-6 rounded-xl border-2 text-left transition-all ${
                isSelected
                  ? colorClasses[type.color]
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              {isSelected && (
                <div className={`absolute top-4 right-4 w-6 h-6 rounded-full flex items-center justify-center ${
                  type.color === 'blue' ? 'bg-blue-600' :
                  type.color === 'emerald' ? 'bg-emerald-600' : 'bg-purple-600'
                }`}>
                  <Check className="w-4 h-4 text-white" />
                </div>
              )}
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 ${
                type.color === 'blue' ? 'bg-blue-100 text-blue-600' :
                type.color === 'emerald' ? 'bg-emerald-100 text-emerald-600' : 'bg-purple-100 text-purple-600'
              }`}>
                <Icon className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-1">{type.label}</h3>
              <p className="text-sm text-slate-500">{type.desc}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Action Buttons */}
      <div className="flex justify-between pt-4 border-t border-slate-100">
        <button onClick={onBack} className="btn-secondary">
          Back
        </button>
        <button
          onClick={onNext}
          disabled={!selectedAlertType}
          className="btn-primary flex items-center gap-2 px-8"
        >
          Configure {selectedAlertType && ALERT_TYPES.find(t => t.id === selectedAlertType)?.label}
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

// Configuration Step
function ConfigurationStep({ selectedMerchants, selectedAlertType, onBack, onSave }) {
  const { error: showError } = useToast();
  const [config, setConfig] = useState(() => {
    // Initialize with default config based on alert type
    if (selectedAlertType === 'webhook') {
      return {
        url: '',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        retry_count: 3,
      };
    } else if (selectedAlertType === 'email') {
      return {
        to: [],
        cc: [],
        subject: '[ALERT] New Dispute - {{merchant_name}}',
      };
    } else if (selectedAlertType === 'slack') {
      return {
        channel: '',
        mention_users: [],
      };
    }
    return {};
  });

  const handleSave = () => {
    // Validate config
    if (selectedAlertType === 'webhook' && !config.url) {
      showError('Webhook URL is required');
      return;
    }
    if (selectedAlertType === 'email' && config.to.length === 0) {
      showError('At least one email recipient is required');
      return;
    }
    if (selectedAlertType === 'slack' && !config.channel) {
      showError('Slack channel is required');
      return;
    }

    // Build the config object for backend
    const alertConfigs = selectedMerchants.map((merchantId) => ({
      merchant_id: merchantId,
      alert_type: selectedAlertType,
      alert_preferences: config,
      enabled: true,
    }));

    // Call save
    onSave(alertConfigs);
  };

  const alertTypeLabel = ALERT_TYPES.find(t => t.id === selectedAlertType)?.label;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-lg">
          <ChevronRight className="w-5 h-5 rotate-180 text-slate-500" />
        </button>
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Configure {alertTypeLabel}</h3>
          <p className="text-sm text-slate-500">for {selectedMerchants.length} merchant(s)</p>
        </div>
      </div>

      {/* Config Form based on alert type */}
      <div className="card-static">
        {selectedAlertType === 'webhook' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Webhook URL</label>
              <input
                type="url"
                value={config.url}
                onChange={(e) => setConfig({ ...config, url: e.target.value })}
                placeholder="https://api.yourservice.com/webhooks/disputes"
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Method</label>
                <select
                  value={config.method}
                  onChange={(e) => setConfig({ ...config, method: e.target.value })}
                  className="input-field"
                >
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Retry Count</label>
                <input
                  type="number"
                  value={config.retry_count}
                  onChange={(e) => setConfig({ ...config, retry_count: parseInt(e.target.value) })}
                  className="input-field"
                  min="0"
                  max="10"
                />
              </div>
            </div>
          </div>
        )}

        {selectedAlertType === 'email' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">To (Recipients)</label>
              <div className="flex flex-wrap gap-2 p-2 border border-slate-200 rounded-lg bg-white min-h-[42px]">
                {config.to.map((email, idx) => (
                  <span key={idx} className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-sm flex items-center gap-1">
                    {email}
                    <button
                      onClick={() => setConfig({ ...config, to: config.to.filter((_, i) => i !== idx) })}
                      className="hover:text-indigo-900"
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  type="email"
                  placeholder="Add email and press Enter"
                  className="flex-1 outline-none min-w-[150px]"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.target.value) {
                      setConfig({ ...config, to: [...config.to, e.target.value] });
                      e.target.value = '';
                    }
                  }}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Subject Template</label>
              <input
                type="text"
                value={config.subject}
                onChange={(e) => setConfig({ ...config, subject: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
        )}

        {selectedAlertType === 'slack' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Channel</label>
              <input
                type="text"
                value={config.channel}
                onChange={(e) => setConfig({ ...config, channel: e.target.value })}
                placeholder="#dispute-alerts"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mention Users (optional)</label>
              <input
                type="text"
                value={config.mention_users.join(', ')}
                onChange={(e) => setConfig({ ...config, mention_users: e.target.value.split(',').map(s => s.trim()) })}
                placeholder="@username1, @username2"
                className="input-field"
              />
            </div>
          </div>
        )}
      </div>

      {/* Save Button */}
      <div className="flex justify-between">
        <button onClick={onBack} className="btn-secondary">
          Back
        </button>
        <button onClick={handleSave} className="btn-primary flex items-center gap-2 px-8">
          <CheckCircle2 className="w-5 h-5" />
          Save Configuration
        </button>
      </div>
    </div>
  );
}

// Existing Configurations List
function ExistingConfigurations({ configs, onEdit, onDelete }) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-slate-900">Existing Configurations</h3>
      {configs.length === 0 ? (
        <div className="text-center py-8 bg-slate-50 rounded-xl">
          <Bell className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">No alert configurations yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {configs.map((config, idx) => {
            const alertType = ALERT_TYPES.find(t => t.id === config.alert_type);
            const Icon = alertType?.icon || Bell;
            const merchant = MOCK_MERCHANTS.find(m => m.id === config.merchant_id);

            return (
              <div key={idx} className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    alertType?.color === 'blue' ? 'bg-blue-50 text-blue-600' :
                    alertType?.color === 'emerald' ? 'bg-emerald-50 text-emerald-600' :
                    'bg-purple-50 text-purple-600'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{merchant?.name || config.merchant_id}</p>
                    <p className="text-sm text-slate-500">{alertType?.label} • {config.enabled ? 'Enabled' : 'Disabled'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => onEdit(config)} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => onDelete(config)} className="p-2 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Main Component
export default function NotificationConfig() {
  const { success, error: showError } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedMerchants, setSelectedMerchants] = useState([]);
  const [selectedAlertType, setSelectedAlertType] = useState(null);
  const [existingConfigs, setExistingConfigs] = useState([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Fetch existing configurations
  const { refetch } = useQuery({
    queryKey: ['notification-configs'],
    queryFn: async () => {
      // TODO: Replace with actual API call
      // const response = await api.get('/recon/settlements/v2/notification-configs');
      // return response.data;
      return { configs: [] };
    },
    onSuccess: (data) => {
      setExistingConfigs(data.configs || []);
    },
  });

  const saveMutation = useMutation({
    mutationFn: updateNotificationConfig,
    onSuccess: () => {
      success('Notification configuration saved successfully!');
      setCurrentStep(1);
      setSelectedMerchants([]);
      setSelectedAlertType(null);
      refetch();
    },
    onError: (err) => showError(err.message || 'Failed to save configuration'),
  });

  const handleSave = (configs) => {
    saveMutation.mutate({
      module: 'PGCARDS',
      alert_configurations: configs,
    });
  };

  const steps = [
    { id: 1, label: 'Select Merchants' },
    { id: 2, label: 'Choose Alert Type' },
    { id: 3, label: 'Configure' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="section-title flex items-center gap-2">
            <Bell className="w-6 h-6 text-indigo-600" />
            Notification Configuration
          </h2>
          <p className="section-subtitle">
            Configure alerts for merchants
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="btn-ghost flex items-center gap-2 text-sm"
          >
            <Code className="w-4 h-4" />
            {showAdvanced ? 'Simple View' : 'Advanced (JSON)'}
          </button>
          <button onClick={() => refetch()} className="btn-ghost">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showAdvanced ? (
        // Advanced JSON Editor View
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="card-static"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">JSON Configuration</h3>
            <button onClick={() => setShowAdvanced(false)} className="text-sm text-indigo-600 hover:text-indigo-700">
              Back to Simple View
            </button>
          </div>
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <textarea
              className="w-full h-96 p-4 font-mono text-sm bg-slate-900 text-slate-300"
              defaultValue={JSON.stringify({
                module: 'PGCARDS',
                alert_configurations: existingConfigs,
              }, null, 2)}
            />
          </div>
        </motion.div>
      ) : (
        // Simple Wizard View
        <>
          {/* Step Indicator */}
          <StepIndicator currentStep={currentStep} steps={steps} />

          {/* Step Content */}
          <AnimatePresence mode="wait">
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <MerchantSelectionStep
                  selectedMerchants={selectedMerchants}
                  setSelectedMerchants={setSelectedMerchants}
                  onNext={() => setCurrentStep(2)}
                />
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <AlertTypeStep
                  selectedMerchants={selectedMerchants}
                  selectedAlertType={selectedAlertType}
                  setSelectedAlertType={setSelectedAlertType}
                  onBack={() => setCurrentStep(1)}
                  onNext={() => setCurrentStep(3)}
                />
              </motion.div>
            )}

            {currentStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <ConfigurationStep
                  selectedMerchants={selectedMerchants}
                  selectedAlertType={selectedAlertType}
                  onBack={() => setCurrentStep(2)}
                  onSave={handleSave}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Existing Configurations */}
          {currentStep === 1 && (
            <div className="mt-8 pt-8 border-t border-slate-200">
              <ExistingConfigurations
                configs={existingConfigs}
                onEdit={() => showError('Edit functionality coming soon')}
                onDelete={() => showError('Delete functionality coming soon')}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
