import axios from 'axios';

// Use empty string for relative URLs to go through Vite proxy (avoids CORS)
const API_BASE_URL = '';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth headers
api.interceptors.request.use(
  (config) => {
    const tenantId = "jt_75d6d4b08d2bbbfc83967e4cdbc6682e";
    const merchantId = localStorage.getItem('merchant_id');
    const loginToken = "f55612c2d0f46ab9bfe0cb1208df60";

    if (tenantId) {
      config.headers['x-tenant-id'] = tenantId;
    }
    if (merchantId) {
      config.headers['x-merchantid'] = merchantId;
    }
    if (loginToken) {
      config.headers['x-web-logintoken'] = loginToken;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || 'An error occurred';
    return Promise.reject({ ...error, message });
  }
);

// 1. POST /recon/settlements/disputes/v2/upload/file
// Upload a chargeback / adjustment file for processing
export const uploadDisputeFile = async (formData, onProgress) => {
  const response = await api.post('/recon/settlements/disputes/v2/upload/file', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percentCompleted);
      }
    },
  });
  return response.data;
};

// 2. GET /recon/settlements/v2/chargebacks/analytics/timeseries
// Returns dispute trends grouped by day
export const getTimeseriesData = async (params) => {
  // params: start_date, end_date, merchant_id, acquirer, pmt
  const response = await api.get('/recon/settlements/v2/chargebacks/analytics/timeseries', { params });
  return response.data;
};

// 3. GET /recon/settlements/v2/chargebacks/summary
// Returns a summary of chargebacks
// type: 'Metrics' | 'Tickets' | 'OpsAction'
export const getChargebackSummary = async (params) => {
  // params: start_date, end_date, type, merchant_id, acquirer
  const response = await api.get('/recon/settlements/v2/chargebacks/summary', { params });
  return response.data;
};

// 4. GET /recon/settlements/v2/chargebacks/tickets/{type}
// Returns a paginated list of individual dispute tickets
// type: 'open' | 'in_progress' | 'accepted' | 'rejected' | 'deemed_accepted' | '' (all)
export const getTicketsList = async (type, params) => {
  // params: start_date, end_date, limit, offset, merchant_id, acquirer, stage
  const path = type ? `/recon/settlements/v2/chargebacks/tickets/${type}` : '/recon/settlements/v2/chargebacks/tickets';
  const response = await api.get(path, { params });
  return response.data;
};

// 5. GET /recon/settlements/v2/chargebacks/notification-config
// Fetch the stored alert / notification configuration
export const getNotificationConfig = async (entityId, module) => {
  const params = { entity_id: entityId };
  if (module) params.module = module;
  const response = await api.get('/recon/settlements/v2/chargebacks/notification-config', { params });
  return response.data;
};

// 6. PUT /recon/settlements/v2/chargebacks/notification-config
// Update the alert / notification configuration
export const updateNotificationConfig = async (config) => {
  // config: { entity_id, module, alert_configurations, payment_entity?, file_type?, sub_module? }
  const response = await api.put('/recon/settlements/v2/chargebacks/notification-config', config);
  return response.data;
};

// Legacy API helpers for backward compatibility (can be removed when pages are updated)
export const getMetricsData = getChargebackSummary;

export const getTicketsSummary = async (params) => {
  // Wrapper to use the new summary endpoint with type parameter
  return getChargebackSummary({ ...params, type: params.type || 'Metrics' });
};

// Placeholder for merchants list - not specified in API docs
export const getMerchants = async () => {
  // This endpoint is not defined in the spec - returning empty mock
  return {
    status: true,
    merchants: [],
  };
};

export default api;
