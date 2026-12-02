import {
  Country,
  SubscriptionPlan,
  BusinessSector,
  User,
  DashboardSummary,
  AssessmentSection,
  Assessment,
  AssessmentDocument,
  TrackingStatus,
  Report,
  NotificationItem,
  SupportInfo,
  Subscription,
  Payment
} from '../../types';

const API_BASE = '/api/v1';

export const getToken = (): string | null => localStorage.getItem('fbc_token');

export async function downloadFile(endpoint: string, fallbackFilename: string): Promise<void> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, { headers });
  if (!response.ok) {
    let msg = 'Failed to download file';
    try {
      const err = await response.json();
      msg = err.error || err.message || msg;
    } catch {}
    throw new Error(msg);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fallbackFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 2000);
}

export async function fetchPdfBlobUrl(endpoint: string): Promise<string> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, { headers });
  if (!response.ok) {
    let msg = 'Failed to load PDF';
    try {
      const err = await response.json();
      msg = err.error || err.message || msg;
    } catch {}
    throw new Error(msg);
  }

  const blob = await response.blob();
  return window.URL.createObjectURL(blob);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    let errorData: any = {};
    try {
      errorData = await response.json();
    } catch {
      errorData = { error: response.statusText || 'Request failed' };
    }
    const message = errorData.error || errorData.message || `Error ${response.status}`;
    const err = new Error(message);
    (err as any).status = response.status;
    (err as any).data = errorData;
    throw err;
  }

  return response.json();
}

export const authApi = {
  register: (data: any) => request<{ token: string; user: User; subscription: Subscription; payment: Payment }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  login: (data: { email: string; password: string }) => request<{ token: string; user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  getGoogleAuthUrl: (state?: string) => request<{ url: string }>(`/auth/google/url${state ? `?state=${encodeURIComponent(state)}` : ''}`),
  googleCallback: (code: string) => request<{ token: string; user: User }>('/auth/google/callback', {
    method: 'POST',
    body: JSON.stringify({ code })
  }),
  getMe: () => request<{ user: User }>('/auth/me'),
  updateProfile: (data: { fullName?: string; phone?: string; companyName?: string; jobTitle?: string }) =>
    request<{ user: User }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  changePassword: (data: { oldPassword: string; newPassword: string }) =>
    request<{ message: string }>('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify(data)
    })
};

export const clientApi = {
  getDashboard: () => request<DashboardSummary>('/clients/dashboard'),
  getProfile: () => request<{ user: User; company: any }>('/clients/profile'),
  updateCompany: (data: { companyName?: string; jobTitle?: string }) =>
    request<{ company: any }>('/clients/company', {
      method: 'PUT',
      body: JSON.stringify(data)
    })
};

export const countryApi = {
  getCountries: () => request<{ countries: Country[] }>('/countries'),
  getCountryPlans: (countryId: string) => request<{ country: Country; plans: SubscriptionPlan[] }>(`/countries/${countryId}/plans`)
};

export const sectorApi = {
  getSectors: () => request<{ sectors: BusinessSector[] }>('/sectors')
};

export const assessmentApi = {
  getQuestions: () => request<{ sector: BusinessSector; sections: AssessmentSection[] }>('/assessments/questions'),
  getMyAssessment: () => request<{ assessment: Assessment }>('/assessments/my'),
  saveDraft: (data: { periodFrom?: string; periodTo?: string; businessModelNotes?: string; metricsTargetActual?: string; answers?: Record<string, any> }) =>
    request<{ message: string; assessmentId: string }>('/assessments/draft', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  submitAssessment: (data?: any) => request<{ message: string; assessment: Assessment }>('/assessments/submit', {
    method: 'POST',
    body: JSON.stringify(data || {})
  }),
  getTracking: () => request<TrackingStatus>('/assessments/tracking'),

  // Client Assessment Documents & PDF Viewer
  getMyDocuments: () => request<{ documents: AssessmentDocument[] }>('/assessments/my/documents'),
  getAssessmentDocuments: (assessmentId: string) => request<{ documents: AssessmentDocument[] }>(`/assessments/${assessmentId}/documents`),
  downloadDocument: (assessmentId: string, documentId: string, filename: string) =>
    downloadFile(`/assessments/${assessmentId}/documents/${documentId}/file?download=1`, filename),
  getDocumentBlobUrl: (assessmentId: string, documentId: string) =>
    fetchPdfBlobUrl(`/assessments/${assessmentId}/documents/${documentId}/file`)
};

export const subscriptionApi = {
  getCurrent: () => request<{ subscription: Subscription | null }>('/subscriptions/current'),
  getPlans: (countryId?: string) => request<{ plans: SubscriptionPlan[] }>(`/subscriptions/plans?countryId=${countryId || 'EG'}`),
  confirmPayment: (data: { subscriptionId: string; paymentMethod?: string }) =>
    request<{ subscription: Subscription; payment: Payment }>('/subscriptions/confirm', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  renew: (data: { planId: string; countryId?: string }) =>
    request<{ subscription: Subscription; payment: Payment }>('/subscriptions/renew', {
      method: 'POST',
      body: JSON.stringify(data)
    })
};

export const paymentApi = {
  getHistory: () => request<{ payments: Payment[] }>('/payments/history')
};

export const reportApi = {
  getReports: () => request<{ reports: Report[] }>('/reports'),
  getReport: (id: string) => request<{ report: Report }>(`/reports/${id}`),
  downloadReport: (id: string, filename?: string) =>
    downloadFile(`/reports/${id}/file?download=true`, filename || `FBC_Report_${id.slice(0, 8)}.pdf`),
  getReportBlobUrl: (id: string) => fetchPdfBlobUrl(`/reports/${id}/file?download=false`),
  getFileUrl: (id: string, download = false) => `/api/v1/reports/${id}/file${download ? '?download=true' : ''}`,
  getReportAnalysis: (id: string) => request<{ analysis: any }>(`/reports/${id}/analysis`)
};

export const clientAiApi = {
  getStatus: () => request<{ available: boolean; approvedReportsCount: number; reports: any[]; message: string }>('/client-ai/status'),
  getConversations: () => request<{ conversations: any[] }>('/client-ai/conversations'),
  createConversation: (data: { title?: string; reportId?: string } = {}) =>
    request<{ conversation: any }>('/client-ai/conversations', { method: 'POST', body: JSON.stringify(data) }),
  getConversation: (id: string) => request<{ conversation: any }>(`/client-ai/conversations/${id}`),
  deleteConversation: (id: string) => request<any>(`/client-ai/conversations/${id}`, { method: 'DELETE' }),
  clearConversation: (id: string) => request<any>(`/client-ai/conversations/${id}/clear`, { method: 'POST' }),
  sendMessage: (id: string, content: string) =>
    request<{ message: any }>(`/client-ai/conversations/${id}/messages`, { method: 'POST', body: JSON.stringify({ content }) })
};

export const notificationApi = {
  getNotifications: () => request<{ notifications: NotificationItem[]; unreadCount: number }>('/notifications'),
  markRead: (id: string) => request<NotificationItem>(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllRead: () => request<{ message: string }>('/notifications/read-all', { method: 'PUT' })
};

export const supportApi = {
  getSupportInfo: () => request<SupportInfo>('/support')
};

export interface PublicAiResponse {
  message: string;
  model?: string;
  provider?: string;
  whatsappAction?: {
    label: string;
    url: string;
    phone?: string;
  };
}

export const aiApi = {
  chat: (
    message: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }> = [],
    sessionId?: string
  ) =>
    request<PublicAiResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history, sessionId })
    })
};

export const adminApi = {
  getDashboardStats: () => request<any>('/admin/dashboard/stats'),
  
  // Customers
  getCustomers: (params: Record<string, any> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<any>(`/admin/customers/?${qs}`);
  },
  getCustomerDetails: (id: string) => request<any>(`/admin/customers/${id}`),
  updateCustomerStatus: (id: string, data: { status: string; reason?: string }) =>
    request<any>(`/admin/customers/${id}/status`, { method: 'PUT', body: JSON.stringify(data) }),
  impersonateCustomer: (id: string, data: { reason?: string } = {}) =>
    request<any>(`/admin/customers/${id}/impersonate`, { method: 'POST', body: JSON.stringify(data) }),

  // Assessments Review
  getAssessments: (params: Record<string, any> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<any>(`/admin/assessments/?${qs}`);
  },
  getAssessmentDetail: (id: string) => request<any>(`/admin/assessments/${id}`),
  assignAnalyst: (id: string, data: { analystId: string }) =>
    request<any>(`/admin/assessments/${id}/assign`, { method: 'PUT', body: JSON.stringify(data) }),
  updateAssessmentStage: (id: string, data: any) =>
    request<any>(`/admin/assessments/${id}/stage`, { method: 'PUT', body: JSON.stringify(data) }),

  // Export Assessment Answers (Excel & PDF)
  exportAnswersExcel: (id: string) =>
    downloadFile(`/admin/assessments/${id}/export/excel`, `FBC_Assessment_${id.slice(0, 8)}_Answers.xlsx`),
  exportAnswersPdf: (id: string) =>
    downloadFile(`/admin/assessments/${id}/export/pdf`, `FBC_Assessment_${id.slice(0, 8)}_Answers.pdf`),

  // Assessment Documents Management
  getAssessmentDocuments: (id: string) =>
    request<{ documents: AssessmentDocument[] }>(`/admin/assessments/${id}/documents`),
  uploadAssessmentDocument: async (id: string, file: File, title: string, description?: string) => {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    if (description) formData.append('description', description);
    const res = await fetch(`${API_BASE}/admin/assessments/${id}/documents`, {
      method: 'POST',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: formData
    });
    if (!res.ok) {
      let err: any = {};
      try { err = await res.json(); } catch {}
      throw new Error(err.error || err.message || 'فشل رفع المستند');
    }
    return res.json() as Promise<{ message: string; document: AssessmentDocument }>;
  },
  deleteAssessmentDocument: (id: string, docId: string) =>
    request<{ message: string }>(`/admin/assessments/${id}/documents/${docId}`, { method: 'DELETE' }),
  downloadAssessmentDocument: (id: string, docId: string, filename: string) =>
    downloadFile(`/admin/assessments/${id}/documents/${docId}/file?download=1`, filename),
  getAssessmentDocumentBlobUrl: (id: string, docId: string) =>
    fetchPdfBlobUrl(`/admin/assessments/${id}/documents/${docId}/file`),

  // Reports Management
  getReports: (params: Record<string, any> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<any>(`/admin/reports/?${qs}`);
  },
  uploadReport: (data: any) => {
    if (typeof FormData !== 'undefined' && data instanceof FormData) {
      return request<any>('/admin/reports/upload', { method: 'POST', body: data });
    }
    return request<any>('/admin/reports/upload', { method: 'POST', body: JSON.stringify(data) });
  },
  uploadReportFile: async (id: string, file: File, metadata?: { summaryFindings?: string; scoreOverall?: number }) => {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    if (metadata?.summaryFindings) formData.append('summaryFindings', metadata.summaryFindings);
    if (metadata?.scoreOverall !== undefined) formData.append('scoreOverall', String(metadata.scoreOverall));
    const res = await fetch(`${API_BASE}/admin/reports/${id}/upload-file`, {
      method: 'POST',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: formData
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'فشل رفع ملف التقرير');
    }
    return res.json();
  },
  assignReportAnalyst: (id: string, analystId: string) =>
    request<any>(`/admin/reports/${id}/assign`, { method: 'PUT', body: JSON.stringify({ analystId }) }),
  reviewReport: (id: string, data: { action: 'approve' | 'reject'; notes?: string }) =>
    request<any>(`/admin/reports/${id}/review`, { method: 'PUT', body: JSON.stringify(data) }),
  dispatchReport: (id: string) => request<any>(`/admin/reports/${id}/dispatch`, { method: 'POST' }),
  downloadReport: (id: string, filename?: string) =>
    downloadFile(`/admin/reports/${id}/file?download=true`, filename || `FBC_Report_${id.slice(0, 8)}.pdf`),
  getReportFileUrl: (id: string, download = false) =>
    `/api/v1/admin/reports/${id}/file${download ? '?download=true' : ''}`,
  getAssessmentReports: (assessmentId: string) =>
    request<{ reports: any[] }>(`/admin/reports/assessment/${assessmentId}`),
  getReportAnalysis: (reportId: string) =>
    request<{ report: any; analysis: any }>(`/admin/reports/${reportId}/analysis`),
  updateReportAnalysis: (reportId: string, data: any) =>
    request<any>(`/admin/reports/${reportId}/analysis`, { method: 'PUT', body: JSON.stringify(data) }),
  reanalyzeReport: (reportId: string) =>
    request<any>(`/admin/reports/${reportId}/reanalyze`, { method: 'POST' }),

  // Subscriptions & Coupons
  getSubscriptions: (params: Record<string, any> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<any>(`/admin/subscriptions/?${qs}`);
  },
  manualActivateSubscription: (id: string, data: { reason: string }) =>
    request<any>(`/admin/subscriptions/${id}/activate`, { method: 'POST', body: JSON.stringify(data) }),
  extendSubscription: (id: string, data: { days: number; reason: string }) =>
    request<any>(`/admin/subscriptions/${id}/extend`, { method: 'POST', body: JSON.stringify(data) }),

  getCoupons: () => request<any>('/admin/coupons/'),
  createCoupon: (data: any) => request<any>('/admin/coupons/', { method: 'POST', body: JSON.stringify(data) }),
  toggleCoupon: (id: string) => request<any>(`/admin/coupons/${id}/toggle`, { method: 'PUT' }),
  deleteCoupon: (id: string) => request<any>(`/admin/coupons/${id}`, { method: 'DELETE' }),

  // Team & RBAC
  getTeam: () => request<any>('/admin/team/'),
  createTeamMember: (data: any) => request<any>('/admin/team/', { method: 'POST', body: JSON.stringify(data) }),
  updateTeamRole: (id: string, data: { role: string }) =>
    request<any>(`/admin/team/${id}/role`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleTeamStatus: (id: string) => request<any>(`/admin/team/${id}/status`, { method: 'PUT' }),

  // Tasks & Tickets
  getTasks: (params: Record<string, any> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<any>(`/admin/tasks/?${qs}`);
  },
  createTask: (data: any) => request<any>('/admin/tasks/', { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (id: string, data: any) => request<any>(`/admin/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  getTickets: (params: Record<string, any> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<any>(`/admin/tickets/?${qs}`);
  },
  getTicketDetail: (id: string) => request<any>(`/admin/tickets/${id}`),
  replyTicket: (id: string, data: { message: string; status?: string }) =>
    request<any>(`/admin/tickets/${id}/reply`, { method: 'POST', body: JSON.stringify(data) }),
  updateTicketStatus: (id: string, data: any) =>
    request<any>(`/admin/tickets/${id}/status`, { method: 'PUT', body: JSON.stringify(data) }),

  // Audit & Integrations
  getAuditLogs: (params: Record<string, any> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<any>(`/admin/audit/?${qs}`);
  },
  getIntegrations: () => request<any>('/admin/integrations/status'),
  testIntegrationPing: (data: { integrationId: string; target?: string }) =>
    request<any>('/admin/integrations/test', { method: 'POST', body: JSON.stringify(data) }),

  // Sectors & Questions
  getSectors: () => request<{ sectors: any[] }>('/admin/sectors'),
  getSectorDetail: (id: string) => request<{ sector: any }>(`/admin/sectors/${id}`),
  createSector: (data: any) => request<any>('/admin/sectors', { method: 'POST', body: JSON.stringify(data) }),
  updateSector: (id: string, data: any) => request<any>(`/admin/sectors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleSectorStatus: (id: string) => request<any>(`/admin/sectors/${id}/toggle-status`, { method: 'PUT' }),
  toggleSectorRegistration: (id: string) => request<any>(`/admin/sectors/${id}/toggle-registration`, { method: 'PUT' }),
  duplicateSector: (id: string) => request<any>(`/admin/sectors/${id}/duplicate`, { method: 'POST' }),
  deleteSector: (id: string) => request<any>(`/admin/sectors/${id}`, { method: 'DELETE' }),

  getSections: (sectorId: string) => request<{ sections: any[] }>(`/admin/sectors/${sectorId}/sections`),
  createSection: (sectorId: string, data: any) => request<any>(`/admin/sectors/${sectorId}/sections`, { method: 'POST', body: JSON.stringify(data) }),
  updateSection: (id: string, data: any) => request<any>(`/admin/sections/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleSectionStatus: (id: string) => request<any>(`/admin/sections/${id}/toggle-status`, { method: 'PUT' }),
  deleteSection: (id: string) => request<any>(`/admin/sections/${id}`, { method: 'DELETE' }),

  getQuestions: (params: Record<string, any> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<{ questions: any[] }>(`/admin/questions?${qs}`);
  },
  createQuestion: (data: any) => request<any>('/admin/questions', { method: 'POST', body: JSON.stringify(data) }),
  updateQuestion: (id: string, data: any) => request<any>(`/admin/questions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleQuestionStatus: (id: string) => request<any>(`/admin/questions/${id}/toggle-status`, { method: 'PUT' }),
  duplicateQuestion: (id: string) => request<any>(`/admin/questions/${id}/duplicate`, { method: 'POST' }),
  deleteQuestion: (id: string) => request<any>(`/admin/questions/${id}`, { method: 'DELETE' }),

  // Plans & Country Pricing
  getAdminPlans: () => request<{ plans: any[]; countries: any[] }>('/admin/pricing/plans'),
  createAdminPlan: (data: any) => request<any>('/admin/pricing/plans', { method: 'POST', body: JSON.stringify(data) }),
  updateAdminPlan: (id: string, data: any) => request<any>(`/admin/pricing/plans/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleAdminPlanStatus: (id: string) => request<any>(`/admin/pricing/plans/${id}/toggle-status`, { method: 'PUT' }),

  // Website CMS
  getCms: () => request<{ cms: any }>('/admin/cms'),
  updateCms: (data: any) => request<any>('/admin/cms', { method: 'PUT', body: JSON.stringify(data) }),

  // Notification & Message Templates
  getTemplates: () => request<{ templates: Record<string, any> }>('/admin/templates'),
  updateTemplate: (key: string, data: any) => request<any>(`/admin/templates/${key}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Operational Settings & Backups
  getSettings: () => request<{ settings: any }>('/admin/settings'),
  updateSettings: (data: any) => request<any>('/admin/settings', { method: 'PUT', body: JSON.stringify(data) }),
  getBackups: () => request<{ backups: any[] }>('/admin/backups'),
  createBackup: (data: { type?: string } = {}) => request<any>('/admin/backups/create', { method: 'POST', body: JSON.stringify(data) }),
  downloadBackupUrl: (filename: string) => `${API_BASE}/admin/backups/${encodeURIComponent(filename)}/download`,
  deleteBackup: (filename: string) => request<any>(`/admin/backups/${encodeURIComponent(filename)}`, { method: 'DELETE' }),
  restoreBackup: (filename: string, data: { confirm: boolean; testIsolated?: boolean }) =>
    request<any>(`/admin/backups/${encodeURIComponent(filename)}/restore`, { method: 'POST', body: JSON.stringify(data) })
};
