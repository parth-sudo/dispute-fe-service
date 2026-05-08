import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, X, Loader2, CheckCircle2, Mail, RefreshCw } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { uploadDisputeFile } from '../services/api';
import { useToast } from '../hooks/useToast';

const ENTITY_TYPES = [
  { value: 'ADJUSTMENT', label: 'Adjustment', desc: 'Standard adjustment / chargeback CSV' },
  { value: 'PGCARDS', label: 'PG Cards', desc: 'PG-Cards dispute file (Visa/Mastercard)' },
];

export default function FileUpload() {
  const { success, error: showError } = useToast();
  const [file, setFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [status, setStatus] = useState('idle'); // idle, uploading, processing, completed, email_sent
  const [formData, setFormData] = useState({ entity_type: '' });

  const uploadMutation = useMutation({
    mutationFn: uploadDisputeFile,
    onSuccess: () => {
      success('File uploaded successfully! Starting processing...');
      setStatus('processing');
      setUploadProgress(100);
      simulateProcessing();
    },
    onError: (err) => {
      showError(err.message || 'Failed to upload file');
      setStatus('idle');
      setUploadProgress(0);
    },
  });

  // Simulate file processing progress
  const simulateProcessing = () => {
    setProcessingProgress(0);
    const interval = setInterval(() => {
      setProcessingProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setStatus('completed');
          success('File processing completed!');
          return 100;
        }
        return prev + Math.random() * 15;
      });
    }, 800);
  };

  // Send email to bank
  const handleSendEmail = async () => {
    // Simulate API call to send email
    setStatus('email_sending');
    await new Promise(resolve => setTimeout(resolve, 1500));
    success('Email sent to Bank successfully!');
    setStatus('email_sent');
  };

  const resetForm = () => {
    setFile(null);
    setUploadProgress(0);
    setProcessingProgress(0);
    setStatus('idle');
    setFormData({ entity_type: '' });
  };

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1,
    disabled: status !== 'idle',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { showError('Please select a file to upload'); return; }
    if (!formData.entity_type) { showError('Please select an entity type'); return; }

    setStatus('uploading');
    const data = new FormData();
    data.append('file', file);
    data.append('entity_type', formData.entity_type.toLowerCase());

    uploadMutation.mutate(data, { onUploadProgress: setUploadProgress });
  };

  // Get step status
  const getStepStatus = (step) => {
    if (step === 1) {
      if (status === 'idle' && !file) return 'pending';
      return 'completed';
    }
    if (step === 2) {
      if (status === 'idle' && !formData.entity_type) return 'pending';
      if (formData.entity_type) return 'completed';
      return 'pending';
    }
    if (step === 3) {
      if (status === 'completed' || status === 'email_sent' || status === 'email_sending') return 'completed';
      if (status === 'uploading' || status === 'processing') return 'active';
      return 'pending';
    }
    return 'pending';
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="page-header">
        <h2 className="section-title">Upload Dispute File</h2>
        <p className="section-subtitle">Upload chargeback or adjustment CSV files for processing</p>
      </div>

      <AnimatePresence mode="wait">
        {/* Success Screen with Email Button */}
        {(status === 'completed' || status === 'email_sending' || status === 'email_sent') && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="card-static text-center py-12"
          >
            <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">
              {status === 'email_sent' ? 'All Done!' : 'Processing Complete!'}
            </h3>
            <p className="text-slate-500 mb-8 max-w-md mx-auto">
              {status === 'email_sent'
                ? 'File has been processed and email notification has been sent to the Bank.'
                : 'File has been successfully uploaded and processed. Send a notification email to the Bank.'}
            </p>

            {status === 'email_sent' ? (
              <div className="flex items-center justify-center gap-2 text-emerald-600">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-medium">Email sent to Bank successfully</span>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={handleSendEmail}
                  disabled={status === 'email_sending'}
                  className="btn-primary flex items-center justify-center gap-2 px-8"
                >
                  {status === 'email_sending' ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="w-5 h-5" />
                      Send Email to Bank
                    </>
                  )}
                </button>
                <button onClick={resetForm} className="btn-secondary flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4" />
                  Upload Another
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* Main Form */}
        {status !== 'completed' && status !== 'email_sending' && status !== 'email_sent' && (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
            className="card-static space-y-8"
          >
            {/* Step Indicator */}
            <div className="flex items-center gap-4">
              {[1, 2, 3].map((step) => {
                const stepStatus = getStepStatus(step);
                const labels = { 1: 'Select File', 2: 'Entity Type', 3: 'Process' };
                return (
                  <div key={step} className="flex items-center gap-2 flex-1">
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
                      stepStatus === 'completed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : stepStatus === 'active'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}>
                      {stepStatus === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : stepStatus === 'active' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <span className="w-5 h-5 rounded-full bg-slate-400 text-white flex items-center justify-center text-xs">{step}</span>
                      )}
                      <span>{labels[step]}</span>
                    </div>
                    {step < 3 && <div className="flex-1 h-0.5 bg-slate-200"></div>}
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* File Drop Zone */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3">
                  Upload CSV File <span className="text-rose-500">*</span>
                </label>
                <div
                  {...getRootProps()}
                  className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all duration-300 ${
                    isDragReject
                      ? 'border-rose-400 bg-rose-50'
                      : isDragActive
                      ? 'border-indigo-500 bg-indigo-50/50 shadow-lg shadow-indigo-100'
                      : file
                      ? 'border-emerald-400 bg-emerald-50/30'
                      : status !== 'idle'
                      ? 'border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed'
                      : 'border-slate-300 bg-slate-50/50 hover:border-indigo-400 hover:bg-indigo-50/30 cursor-pointer'
                  }`}
                >
                  <input {...getInputProps()} />
                  {file ? (
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="flex items-center justify-center gap-4"
                    >
                      <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center">
                        <FileText className="w-7 h-7 text-emerald-600" />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-slate-900">{file.name}</p>
                        <p className="text-sm text-slate-500">{(file.size / 1024).toFixed(2)} KB • Ready to upload</p>
                      </div>
                      {status === 'idle' && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setFile(null); }}
                          className="ml-4 p-2 hover:bg-rose-100 rounded-full transition-colors group"
                        >
                          <X className="w-5 h-5 text-slate-400 group-hover:text-rose-500" />
                        </button>
                      )}
                    </motion.div>
                  ) : (
                    <div className="py-4">
                      <div className="w-20 h-20 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Upload className="w-10 h-10 text-indigo-600" />
                      </div>
                      <p className="text-lg font-semibold text-slate-700 mb-1">
                        {isDragActive ? 'Drop your file here' : 'Drag & drop your CSV file'}
                      </p>
                      <p className="text-sm text-slate-500 mb-4">or click to browse from your computer</p>
                      <div className="flex items-center justify-center gap-4 text-xs text-slate-400">
                        <span className="px-3 py-1 bg-slate-100 rounded-full">Max 20MB</span>
                        <span className="px-3 py-1 bg-slate-100 rounded-full">CSV only</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Entity Type Selection */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3">
                  Entity Type <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-4">
                  {ENTITY_TYPES.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      disabled={status !== 'idle'}
                      onClick={() => setFormData({ entity_type: type.value })}
                      className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                        formData.entity_type === type.value
                          ? 'border-indigo-600 bg-indigo-50 shadow-md shadow-indigo-100'
                          : status !== 'idle'
                          ? 'border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed'
                          : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 ${
                          formData.entity_type === type.value
                            ? 'border-indigo-600 bg-indigo-600'
                            : 'border-slate-300'
                        }`}>
                          {formData.entity_type === type.value && (
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                              <CheckCircle2 className="w-3 h-3 text-white" />
                            </motion.div>
                          )}
                        </div>
                        <div>
                          <p className={`font-semibold ${formData.entity_type === type.value ? 'text-indigo-900' : 'text-slate-700'}`}>
                            {type.label}
                          </p>
                          <p className={`text-sm mt-1 ${formData.entity_type === type.value ? 'text-indigo-600' : 'text-slate-500'}`}>
                            {type.desc}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Upload Progress */}
              {status === 'uploading' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-indigo-50 rounded-xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-indigo-900">Uploading file...</span>
                    <span className="text-sm font-semibold text-indigo-600">{Math.round(uploadProgress)}%</span>
                  </div>
                  <div className="h-2 bg-indigo-200 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600"
                      initial={{ width: 0 }}
                      animate={{ width: `${uploadProgress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </motion.div>
              )}

              {/* Processing Progress */}
              {status === 'processing' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-amber-50 rounded-xl p-4 border border-amber-200"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                      <span className="text-sm font-medium text-amber-900">Processing file...</span>
                    </div>
                    <span className="text-sm font-semibold text-amber-600">{Math.round(processingProgress)}%</span>
                  </div>
                  <div className="h-2 bg-amber-200 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-amber-500 to-amber-600"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(processingProgress, 100)}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <p className="text-xs text-amber-600 mt-2">Validating records and extracting acquirer data...</p>
                </motion.div>
              )}

              {/* Submit Button */}
              {status === 'idle' && (
                <div className="pt-4 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={uploadMutation.isPending || !file || !formData.entity_type}
                    className="btn-primary w-full py-3 text-base flex items-center justify-center gap-2"
                  >
                    <Upload className="w-5 h-5" />
                    Upload & Process File
                  </button>
                </div>
              )}
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
