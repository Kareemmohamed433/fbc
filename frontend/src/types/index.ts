export type Language = 'ar' | 'en';

export interface Currency {
  code: string;
  nameAr: string;
  nameEn: string;
  symbol: string;
}

export interface Country {
  id: string;
  nameAr: string;
  nameEn: string;
  callingCode: string;
  currencyCode: string;
  currency?: Currency;
  isActive: boolean;
  displayOrder: number;
}

export interface BusinessSector {
  id: string;
  nameAr: string;
  nameEn: string;
  slug: string;
  descriptionAr?: string;
  workflowStages?: string;
  isActive: boolean;
  displayOrder: number;
  sectionsCount?: number;
  questionsCount?: number;
}

export interface PlanPricing {
  id: string;
  planId: string;
  countryId: string;
  currencyCode: string;
  currencySymbol: string;
  price: number;
  isAvailable: boolean;
}

export interface SubscriptionPlan {
  id: string;
  nameAr: string;
  nameEn: string;
  slug: string;
  durationDays: number;
  descriptionAr: string;
  descriptionEn: string;
  features: string[];
  isActive: boolean;
  displayOrder: number;
  pricing?: PlanPricing | null;
}

export interface Company {
  id: string;
  userId: string;
  companyName: string;
  jobTitle: string;
  sectorId: string;
  sector?: BusinessSector;
  countryId: string;
  country?: Country;
  currencyCode: string;
}

export type UserRoleType = 'SUPER_ADMIN' | 'MANAGER' | 'ANALYST' | 'SUPPORT' | 'CLIENT';

export const normalizeRole = (role?: string): UserRoleType => {
  if (!role) return 'CLIENT';
  const clean = String(role).trim().toUpperCase().replace(/[\s-]/g, '_');
  if (['SUPER_ADMIN', 'SUPERADMIN', 'ADMIN', 'DIRECTOR'].includes(clean)) return 'SUPER_ADMIN';
  if (['MANAGER', 'CONSULTING_MANAGER', 'MGMT'].includes(clean)) return 'MANAGER';
  if (['ANALYST', 'BUSINESS_ANALYST', 'CONSULTANT'].includes(clean)) return 'ANALYST';
  if (['SUPPORT', 'CUSTOMER_SUPPORT', 'CS'].includes(clean)) return 'SUPPORT';
  return 'CLIENT';
};

export type AnswerStatus = 'CONFIRMED' | 'ESTIMATED' | 'ZERO' | 'UNAVAILABLE' | 'NOT_APPLICABLE';

export const ANSWER_STATUS_OPTIONS: Array<{ value: AnswerStatus; labelAr: string; labelEn: string }> = [
  { value: 'CONFIRMED', labelAr: 'مؤكد', labelEn: 'Confirmed' },
  { value: 'ESTIMATED', labelAr: 'تقديري', labelEn: 'Estimated' },
  { value: 'ZERO', labelAr: 'صفر (لا يوجد)', labelEn: 'Zero (None)' },
  { value: 'UNAVAILABLE', labelAr: 'غير متاح', labelEn: 'Unavailable' },
  { value: 'NOT_APPLICABLE', labelAr: 'لا ينطبق', labelEn: 'Not Applicable' }
];

export const ANSWER_STATUS_LABELS: Record<string, string> = {
  CONFIRMED: 'مؤكد',
  ESTIMATED: 'تقديري',
  ZERO: 'صفر (لا يوجد)',
  UNAVAILABLE: 'غير متاح',
  NOT_APPLICABLE: 'لا ينطبق',
  // Lowercase compatibility
  confirmed: 'مؤكد',
  estimated: 'تقديري',
  zero: 'صفر (لا يوجد)',
  unavailable: 'غير متاح',
  not_applicable: 'لا ينطبق'
};

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  phoneCountryCode: string;
  role: 'client' | 'super_admin' | 'manager' | 'analyst' | 'support' | 'SUPER_ADMIN' | 'MANAGER' | 'ANALYST' | 'SUPPORT' | 'CLIENT' | string;
  normalizedRole?: UserRoleType;
  status: 'active' | 'pending' | 'suspended';
  countryId?: string;
  countryName?: string;
  company?: Company;
  createdAt?: string;
}

export interface Subscription {
  id: string;
  userId: string;
  companyId: string;
  planId: string;
  plan?: SubscriptionPlan;
  sectorId: string;
  sectorName?: string;
  countryId: string;
  countryName?: string;
  currencyCode: string;
  currencySymbol: string;
  pricePaid: number;
  status: 'pending' | 'active' | 'expired' | 'cancelled';
  startDate?: string;
  endDate?: string;
  remainingDays: number;
  isExpired: boolean;
  createdAt?: string;
}

export interface Payment {
  id: string;
  subscriptionId: string;
  userId: string;
  amount: number;
  currencyCode: string;
  currencySymbol: string;
  countryId: string;
  paymentMethod: string;
  paymentStatus: 'pending' | 'completed' | 'failed' | 'refunded';
  transactionReference: string;
  createdAt: string;
}

export type AnswerType = 'number' | 'text' | 'currency' | 'percentage' | 'select' | 'date';
export type ResponseState = 'confirmed' | 'estimated' | 'unavailable' | 'not_applicable' | 'zero';

export interface AssessmentQuestion {
  id: string;
  sectorId: string;
  sectionId: string;
  questionNumber: string;
  questionTextAr: string;
  questionTextEn?: string;
  answerType: AnswerType;
  isRequired: boolean;
  displayOrder: number;
  isActive: boolean;
  version: number;
  helpText?: string;
}

export interface AssessmentSection {
  id: string;
  sectorId: string;
  sectionNumber: string;
  titleAr: string;
  titleEn?: string;
  displayOrder: number;
  questionsCount?: number;
  questions?: AssessmentQuestion[];
}

export interface AssessmentAnswer {
  id?: string;
  assessmentId?: string;
  questionId: string;
  answerValue: string;
  answerStatus?: AnswerStatus;
  statusLabelAr?: string;
  statusLabelEn?: string;
  responseState: ResponseState;
  explanationBasis?: string;
  lastStatusOrReason?: string;
  updatedAt?: string;
}

export type AssessmentStatus = 'not_started' | 'draft' | 'submitted' | 'under_review' | 'analyzing' | 'report_prep' | 'completed';

export interface Assessment {
  id: string;
  userId: string;
  companyId: string;
  subscriptionId: string;
  sectorId: string;
  sectorName?: string;
  status: AssessmentStatus;
  periodFrom?: string;
  periodTo?: string;
  businessModelNotes?: string;
  metricsTargetActual?: string;
  submissionDate?: string;
  expectedDeliveryDate?: string;
  remainingSlaHours: number;
  totalAnswersCount?: number;
  answers?: Record<string, AssessmentAnswer>;
  createdAt?: string;
  updatedAt?: string;
}

export interface AssessmentDocument {
  id: string;
  assessmentId: string;
  companyId: string;
  userId: string;
  title: string;
  description?: string;
  originalFilename: string;
  fileSizeBytes: number;
  fileSizeFormatted: string;
  mimeType: string;
  uploadedByUserId?: string;
  uploaderName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrackingStep {
  key: string;
  titleAr: string;
  isCompleted: boolean;
  isCurrent: boolean;
}

export interface TrackingStatus {
  assessmentId?: string;
  status: AssessmentStatus;
  submissionDate?: string | null;
  expectedDeliveryDate?: string | null;
  remainingSlaHours: number;
  steps: TrackingStep[];
}

export interface Report {
  id: string;
  userId: string;
  companyId: string;
  assessmentId: string;
  title: string;
  reportNumber: string;
  status: 'preparing' | 'completed' | 'delivered';
  fileUrl: string;
  fileSizeBytes: number;
  scoreOverall: number;
  revenueLeakagePoints: string[];
  summaryFindings: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'system' | 'assessment' | 'subscription' | 'payment' | 'report';
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface SupportInfo {
  whatsappNumber: string;
  whatsappLink: string;
  supportEmail: string;
  slaReportHours: number;
  instructionsAr: string[];
  instructionsEn: string[];
}

export interface DashboardSummary {
  clientName: string;
  companyName: string;
  sectorId?: string;
  sectorName: string;
  countryName: string;
  currencyCode: string;
  subscription?: Subscription | null;
  assessment?: Assessment | null;
  latestReport?: Report | null;
  primaryAction: {
    type: string;
    titleAr: string;
    link: string;
  };
}
