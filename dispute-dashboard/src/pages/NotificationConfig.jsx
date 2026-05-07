import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import Editor from '@monaco-editor/react';
import { Save, Loader2, AlertCircle, CheckCircle, Store } from 'lucide-react';
import { getMerchants, getNotificationConfig, updateNotificationConfig } from '../services/api';
import { useToast } from '../hooks/useToast';

const DEFAULT_CONFIG = {
  email_notifications: true,
  sms_notifications: false,
  webhook_url: '',
  alert_thresholds: {
    high_priority: 2,
    medium_priority: 5,
  },
  recipients: [],
  template_config: {
    subject_prefix: '[Dispute Alert]',
    include_attachments: true,
  },
};

export default function NotificationConfig() {
  const { success, error: showError } = useToast();
  const [selectedMerchant, setSelectedMerchant] = useState('');
  const [configJson, setConfigJson] = useState('');
  const [isValidJson, setIsValidJson] = useState(true);
  const [parseError, setParseError] = useState('');

  // Fetch merchants list
  const { data: merchantsData, isLoading: merchantsLoading } = useQuery({
    queryKey: ['merchants'],
    queryFn: getMerchants,
    onError: (err) => showError(err.message),
  });

  const merchants = merchantsData?.merchants || [];

  // Fetch notification config for selected merchant
  const { data: configData, isLoading: configLoading } = useQuery({
    queryKey: ['notification-config', selectedMerchant],
    queryFn: () => getNotificationConfig(selectedMerchant),
    enabled: !!selectedMerchant,
    onSuccess: (data) => {
      setConfigJson(JSON.stringify(data.config || DEFAULT_CONFIG, null, 2));
      setIsValidJson(true);
      setParseError('');
    },
    onError: (err) => {
      showError(err.message);
      setConfigJson(JSON.stringify(DEFAULT_CONFIG, null, 2));
    },
  });

  // Update config mutation
  const updateMutation = useMutation({
    mutationFn: ({ merchantId, config }) => updateNotificationConfig(merchantId, config),
    onSuccess: () => {
      success('Notification configuration saved successfully!');
    },
    onError: (err) => {
      showError(err.message || 'Failed to save configuration');
    },
  });

  const handleEditorChange = (value) => {
    setConfigJson(value);
    try {
      JSON.parse(value);
      setIsValidJson(true);
      setParseError('');
    } catch (err) {
      setIsValidJson(false);
      setParseError(err.message);
    }
  };

  const handleSave = () => {
    if (!isValidJson) {
      showError('Please fix JSON errors before saving');
      return;
    }

    if (!selectedMerchant) {
      showError('Please select a merchant');
      return;
    }

    try {
      const parsedConfig = JSON.parse(configJson);
      // Show not yet implemented message as per requirements
      showError('Not yet implemented - Backend endpoint pending');
      // Uncomment when backend is ready:
      // updateMutation.mutate({ merchantId: selectedMerchant, config: parsedConfig });
    } catch (err) {
      showError('Invalid JSON configuration');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto"
    >
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <Store className="w-6 h-6 text-primary-500" />
          <h2 className="text-2xl font-bold text-gray-900">Notification Configuration</h2>
        </div>

        {/* Merchant Selector */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Merchant
          </label>
          <select
            value={selectedMerchant}
            onChange={(e) => setSelectedMerchant(e.target.value)}
            disabled={merchantsLoading}
            className="input-field max-w-md"
          >
            <option value="">Choose a merchant...</option>
            {merchants.map((merchant) => (
              <option key={merchant.id} value={merchant.id}>
                {merchant.name} ({merchant.id})
              </option>
            ))}
          </select>
        </div>

        {/* Editor */}
        <AnimatePresence mode="wait">
          {selectedMerchant ? (
            <motion.div
              key="editor"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {configLoading ? (
                <div className="h-96 flex items-center justify-center bg-gray-50 rounded-lg">
                  <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
                </div>
              ) : (
                <>
                  {/* Validation Status */}
                  <div
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                      isValidJson
                        ? 'bg-green-50 text-green-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {isValidJson ? (
                      <>
                        <CheckCircle className="w-5 h-5" />
                        <span className="text-sm font-medium">Valid JSON</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-5 h-5" />
                        <span className="text-sm font-medium">Invalid JSON: {parseError}</span>
                      </>
                    )}
                  </div>

                  {/* Monaco Editor */}
                  <div className="monaco-editor-container h-96">
                    <Editor
                      height="100%"
                      defaultLanguage="json"
                      value={configJson}
                      onChange={handleEditorChange}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                        lineNumbers: 'on',
                        roundedSelection: false,
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                        formatOnPaste: true,
                        formatOnType: true,
                        folding: true,
                        renderWhitespace: 'selection',
                      }}
                      theme="vs-light"
                    />
                  </div>

                  {/* Save Button */}
                  <div className="flex items-center justify-end gap-4">
                    <button
                      onClick={() => {
                        if (configData?.config) {
                          setConfigJson(JSON.stringify(configData.config, null, 2));
                          setIsValidJson(true);
                          setParseError('');
                        }
                      }}
                      className="btn-secondary"
                    >
                      Reset
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={!isValidJson || updateMutation.isPending}
                      className="btn-primary flex items-center gap-2"
                    >
                      {updateMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          Save Configuration
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="placeholder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-96 flex flex-col items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300"
            >
              <Store className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">Select a merchant to view/edit configuration</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Schema Reference */}
      {selectedMerchant && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card mt-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Configuration Schema</h3>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm text-gray-700 overflow-x-auto">
            <pre>{`{
  "email_notifications": boolean,
  "sms_notifications": boolean,
  "webhook_url": string,
  "alert_thresholds": {
    "high_priority": number,    // Days
    "medium_priority": number   // Days
  },
  "recipients": string[],       // Email addresses
  "template_config": {
    "subject_prefix": string,
    "include_attachments": boolean
  }
}`}</pre>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
