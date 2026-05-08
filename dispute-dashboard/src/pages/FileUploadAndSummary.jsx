import { useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText } from 'lucide-react';

import FileUpload from './FileUpload';
import FileSummary from './FileSummary';

const subTabs = [
  { path: '/file-upload-and-summary/upload', label: 'File Upload', icon: Upload },
  { path: '/file-upload-and-summary/summary', label: 'File Summary', icon: FileText },
];

export default function FileUploadAndSummary() {
  const location = useLocation();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Inner Tab Bar */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-1">
        <div className="flex space-x-1">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = location.pathname === tab.path ||
              (tab.path === '/file-upload-and-summary/upload' && location.pathname === '/file-upload-and-summary');

            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-600'
                    : 'text-slate-600 hover:bg-slate-50'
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
            <Route path="/" element={<FileUpload />} />
            <Route path="/upload" element={<FileUpload />} />
            <Route path="/summary" element={<FileSummary />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
