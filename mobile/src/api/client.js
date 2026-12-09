import { Platform } from 'react-native';

function getDefaultBaseUrl() {
  if (typeof process !== 'undefined' && process.env && process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }
  return 'http://localhost:8000';
}

export const API_BASE_URL = getDefaultBaseUrl();

async function request(path, options = {}, session = null) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (session && session.userId) {
    headers['X-User-Id'] = session.userId;
  }
  if (session && session.token) {
    headers['Authorization'] = `Bearer ${session.token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { detail: text };
  }

  if (!res.ok) {
    throw new Error((data && data.detail) || `Request failed (${res.status})`);
  }

  return data;
}

export const api = {
  // Auth
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  // ML Pipeline
  predictML: (payload) =>
    request('/api/ml/predict', { method: 'POST', body: JSON.stringify(payload) }),

  getMLPipelineStatus: (session) =>
    request('/api/ml/pipeline-status', { method: 'GET' }, session),

  runFullMLPipeline: (session) =>
    request('/api/ml/process-all', { method: 'POST' }, session),

  // Complaints
  getComplaints: (session, params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    if (params.spam_only) qs.set('spam_only', 'true');
    if (params.mine_only) qs.set('mine_only', 'true');
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/complaints${query}`, { method: 'GET' }, session);
  },

  createComplaint: (session, payload) =>
    request('/api/complaints', { method: 'POST', body: JSON.stringify(payload) }, session),

  updateSpamAction: (session, complaintId, action) =>
    request(
      `/api/complaints/${complaintId}/spam`,
      { method: 'PATCH', body: JSON.stringify({ action }) },
      session
    ),

  updateClassification: (session, complaintId, category) =>
    request(
      `/api/complaints/${complaintId}/classification`,
      { method: 'PATCH', body: JSON.stringify({ category }) },
      session
    ),

  updateComplaintStatus: (session, complaintId, status) =>
    request(
      `/api/complaints/${complaintId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      session
    ),

  getComplaintHistory: (session, complaintId) =>
    request(`/api/complaints/${complaintId}/history`, { method: 'GET' }, session),

  submitFeedback: (session, complaintId, payload) =>
    request(
      `/api/complaints/${complaintId}/feedback`,
      { method: 'POST', body: JSON.stringify(payload) },
      session
    ),

  // Clusters & Routing
  getClusters: (session) =>
    request('/api/clusters', { method: 'GET' }, session),

  getForwards: (session) =>
    request('/api/forwards', { method: 'GET' }, session),

  forwardComplaint: (session, payload) =>
    request(
      '/api/complaints/forward',
      { method: 'POST', body: JSON.stringify(payload) },
      session
    ),

  undoForward: (session, forwardId) =>
    request(`/api/complaints/forward/undo/${forwardId}`, { method: 'POST' }, session),

  escalateComplaint: (session, complaintId) =>
    request(`/api/complaints/${complaintId}/escalate`, { method: 'POST' }, session),

  // Dashboard, Analytics, Reports, Settings
  getDashboardSummary: (session) =>
    request('/api/dashboard/summary', { method: 'GET' }, session),

  getAnalytics: (session, range) =>
    request(`/api/analytics?range=${encodeURIComponent(range)}`, { method: 'GET' }, session),

  getReports: (session) =>
    request('/api/reports', { method: 'GET' }, session),

  generateReport: (session, payload) =>
    request('/api/reports/generate', { method: 'POST', body: JSON.stringify(payload) }, session),

  getSettings: (session) =>
    request('/api/settings', { method: 'GET' }, session),

  updateSettings: (session, payload) =>
    request('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }, session),

  // Volunteer
  applyVolunteer: (session, payload) =>
    request('/api/volunteer/apply', { method: 'POST', body: JSON.stringify(payload) }, session),

  getVolunteerDashboard: (session) =>
    request('/api/volunteer/dashboard', { method: 'GET' }, session),

  getVolunteerTasks: (session, params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    if (params.available_only) qs.set('available_only', 'true');
    if (params.search) qs.set('search', params.search);
    if (params.max_distance_km) qs.set('max_distance_km', String(params.max_distance_km));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/volunteer/tasks${query}`, { method: 'GET' }, session);
  },

  acceptVolunteerTask: (session, taskId) =>
    request(`/api/volunteer/tasks/${taskId}/accept`, { method: 'POST' }, session),

  updateVolunteerTaskStatus: (session, taskId, status) =>
    request(
      `/api/volunteer/tasks/${taskId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      session
    ),

  addVolunteerTaskNote: (session, taskId, note) =>
    request(
      `/api/volunteer/tasks/${taskId}/notes`,
      { method: 'POST', body: JSON.stringify({ note }) },
      session
    ),

  submitVolunteerProgress: (session, payload) =>
    request('/api/volunteer/progress', { method: 'POST', body: JSON.stringify(payload) }, session),

  getVolunteerEvents: (session) =>
    request('/api/volunteer/events', { method: 'GET' }, session),

  registerVolunteerEvent: (session, eventId) =>
    request(`/api/volunteer/events/${eventId}/register`, { method: 'POST' }, session),

  getVolunteerActivity: (session) =>
    request('/api/volunteer/activity', { method: 'GET' }, session),
};
