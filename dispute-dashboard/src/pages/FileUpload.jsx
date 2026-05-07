import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import { Upload, FileText, X, Loader2 } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { uploadDisputeFile } from '../services/api';
import { useToast } from '../hooks/useToast';

const ENTITY_TYPES = ['ADJUSTMENT', 'PGCARDS'];

export default function FileUpload() {
  const { success, error: showError } = useToast();
  const [file, setFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [formData, setFormData] = useState({
    entity_type: '',
  });

  const uploadMutation = useMutation({
    mutationFn: uploadDisputeFile,
    onSuccess: () => {
      success('File uploaded successfully!');
      setFile(null);
      setUploadProgress(0);
      setFormData({ entity_type: '' });
    },
    onError: (err) => {
      showError(err.message || 'Failed to upload file');
      setUploadProgress(0);
    },
  });

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
    },
    maxFiles: 1,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      showError('Please select a file to upload');
      return;
    }

    if (!formData.entity_type) {
      showError('Please select an entity type');
      return;
    }

    const data = new FormData();
    data.append('file', file);
    data.append('entity_type', formData.entity_type);

    uploadMutation.mutate(data, {
      onUploadProgress: (progress) => setUploadProgress(progress),
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-2xl mx-auto"
    >
      <div className="card">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Upload Dispute File</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Drag and Drop Zone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors duration-200 ${
              isDragReject
                ? 'border-red-400 bg-red-50'
                : isDragActive
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
            }`}
          >
            <input {...getInputProps()} />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <FileText className="w-8 h-8 text-primary-500" />
                <div className="text-left">
                  <p className="font-medium text-gray-900">{file.name}</p>
                  <p className="text-sm text-gray-500">{(file.size / 1024).toFixed(2)} KB</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                  className="p-1 hover:bg-gray-200 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
            ) : (
              <>
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-700 mb-1">
                  {isDragActive ? 'Drop the file here' : 'Drag & drop a CSV file'}
                </p>
                <p className="text-sm text-gray-500">or click to browse</p>
              </>
            )}
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Entity Type *
              </label>
              <select
                value={formData.entity_type}
                onChange={(e) => setFormData({ entity_type: e.target.value })}
                className="input-field"
              >
                <option value="">Select Entity Type</option>
                {ENTITY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Progress Bar */}
          {uploadMutation.isPending && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-2"
            >
              <div className="flex justify-between text-sm text-gray-600">
                <span>Uploading...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-primary-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${uploadProgress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            </motion.div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={uploadMutation.isPending || !file}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {uploadMutation.isPending ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                Upload File
              </>
            )}
          </button>
        </form>
      </div>
    </motion.div>
  );
}
