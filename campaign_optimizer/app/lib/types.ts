
// Core application types for Campaign Optimization Analyzer

export interface Partner {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Upload {
  id: string;
  filename: string;
  originalName: string;
  fileSize: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  partnerId: string;
  uploadedAt: Date;
  processedAt?: Date;
  totalRows?: number;
  validRows?: number;
  errorCount?: number;
  columnMapping?: Record<string, string>;
  targetCpa?: number;
  cpaTargetsByCoverage?: Record<string, number>;
  vertical?: string;
  transactionType?: string;
}

export interface CampaignData {
  id: string;
  uploadId: string;
  
  // === DATE & TIME DIMENSIONS ===
  date: Date; // dateEt field (primary)
  datePlatform?: Date; // date_platform (secondary)
  dateAlternative?: Date; // alternative date field (tertiary)
  timestampEt?: Date; // ADDED - Timestamp ET
  weekday?: string;
  hour?: number;
  yearMonth?: string;
  yearWeek?: string;
  
  // === CORE CAMPAIGN FIELDS ===
  partnerName?: string;
  salesforceAccountName?: string; // ADDED - Salesforce account name
  carrierName?: string; // ADDED - Carrier name
  vertical?: string;
  transactionType?: string;
  targetCpa?: number;
  campaignName?: string; // ADDED - Campaign name
  partnerCampaigns?: string;
  marketingCampaignId?: string;
  marketingAccountId?: string;
  adGroupId?: string;
  
  // === PERFORMANCE METRICS ===
  revenue: number;
  volume?: number;
  salesConversions: number; // Consolidated sales/apps and conversions
  
  // === TRAFFIC & SOURCE ATTRIBUTION ===
  advertisingSource?: string;
  channel?: string;
  mediaType?: string;
  trafficType?: string;
  adSource?: string;
  internalChannel?: string;
  originVertical?: string;
  dataSource?: string; // ADDED - Data source tracking
  
  // === LANDING & CREATIVE ===
  landingPage?: string; // ADDED - Landing page URLs
  marketingAngle?: string;
  placement?: string;
  keyword?: string;
  keywordBucketGrouping?: string;
  
  // === TECHNICAL & DEVICE ===
  deviceType?: string;
  userAgent?: string; // ADDED - Browser user agent
  ipAddress?: string;
  browser?: string; // ADDED - Browser type
  operatingSystem?: string; // ADDED - Operating system
  
  // === IDENTIFICATION & TRACKING ===
  transactionId?: string;
  clickId?: string;
  advertiserClickId?: string; // ADDED - Advertiser click ID
  trustedFormId?: string;
  jornayaId?: string;
  userId?: string;
  sessionId?: string;
  subId?: string;
  phoneNumber?: string;
  email?: string;
  leadId?: string; // ADDED - Lead identifier
  callId?: string; // ADDED - Call identifier
  
  // === GEOGRAPHIC & DEMOGRAPHIC ===
  state?: string;
  age?: string;
  gender?: string; // ADDED - Gender demographics
  householdIncome?: string;
  householdSize?: string;
  
  // === CONVERSION & DISPO STAGES ===
  disposInvalid?: number;
  disposContacted?: number;
  disposActive?: number;
  disposQuoted?: number;
  disposStatus?: string; // ADDED - Dispo status field
  
  // === INSURANCE SPECIFIC ===
  coverageType?: string;
  requestedLifeInsuranceAmount?: number;
  transactionSubType?: string;
  
  // === DATA LINEAGE ===
  uploadDate?: Date; // ADDED - Upload tracking
  uploadUser?: string; // ADDED - User tracking
  
  // Additional dimensions as JSON for flexibility
  otherDimensions?: Record<string, any>;
  
  // Calculated fields
  cpa?: number;
  conversionRate?: number;
  
  createdAt: Date;
}

export interface Analysis {
  id: string;
  uploadId: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  targetCpa: number;
  minCpaImprovement: number;
  minVolumeCoverage: number;
  selectedDimensions: string[];
  totalSegments?: number;
  analyzedSegments?: number;
  significantSegments?: number;
  totalRecommendations?: number;
  results?: Record<string, any>;
  recommendationsSummary?: Record<string, any>;
  riskAssessment?: Record<string, any>;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export interface Recommendation {
  id: string;
  analysisId: string;
  title: string;
  description: string;
  segmentDescription: string;
  currentCpa: number;
  targetCpa: number;
  currentVolume: number;
  currentConversions: number;
  currentRevenue: number;
  bidAdjustmentPct: number;
  expectedCpaChange: number;
  expectedImpact: string;
  businessPriorityScore: number;
  riskLevel: 'SAFE' | 'MODERATE' | 'HIGH_RISK' | 'PARTNERSHIP_RISK';
  implementationDifficulty: 'LOW' | 'MEDIUM' | 'HIGH';
  volumeCoveragePercent: number;
  pValue?: number;
  confidenceInterval?: { lower: number; upper: number };
  effectSize?: number;
  stabilityScore?: number;
  isImplemented: boolean;
  implementedAt?: Date;
  implementationNotes?: string;
  createdAt: Date;
}

// Statistical analysis types
export interface SegmentAnalysis {
  dimension: string;
  value: string;
  totalRevenue: number;
  totalVolume: number;
  totalSales: number;
  currentCpa: number;
  currentAvgBid: number;
  conversionRate: number;
  bidAdjustmentPct: number;
  expectedCpaChange: number;
  riskLevel: 'SAFE' | 'MODERATE' | 'HIGH_RISK' | 'PARTNERSHIP_RISK';
  businessPriorityScore: number;
  volumeCoveragePercent: number;
  pValue?: number;
  effectSize?: number;
  confidenceInterval?: { lower: number; upper: number };
  stabilityScore?: number;
}

export interface AnalysisConfig {
  targetCpa: number;
  minCpaImprovement: number;
  minVolumeCoverage: number;
  selectedDimensions: string[];
  businessThresholds?: {
    minVolumeThreshold?: number;
    maxRiskLevel?: string;
    requireStatisticalSignificance?: boolean;
  };
}

export interface AnalysisProgress {
  phase: 'data_ingestion' | 'business_filtering' | 'statistical_analysis' | 'recommendation_generation';
  progress: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  message?: string;
}

// KPI and measurement types for data visualization
export type KpiType = 'cpa' | 'conversion_rate' | 'volume' | 'revenue' | 'conversions' | 'avg_bid';

export interface KpiDefinition {
  key: KpiType;
  label: string;
  format: 'currency' | 'percentage' | 'number' | 'decimal';
  description: string;
  targetDirection: 'increase' | 'decrease' | 'maintain';
}

export interface TimeSeriesDataPoint {
  date: Date;
  value: number;
  label?: string;
}

export interface DimensionPerformance {
  dimension: string;
  value: string;
  metrics: Record<KpiType, number>;
  trend: 'up' | 'down' | 'stable';
  significance: 'high' | 'medium' | 'low';
}

export interface ChartConfiguration {
  type: 'line' | 'bar' | 'pie' | 'scatter' | 'heatmap' | 'funnel';
  xAxis: string;
  yAxis: KpiType;
  groupBy?: string;
  timeRange?: {
    start: Date;
    end: Date;
  };
  filters?: Record<string, string[]>;
}

// COMPREHENSIVE SCHEMA - COMPLETELY RESTRUCTURED FOR CAMPAIGN OPTIMIZATION
export const COMPREHENSIVE_SCHEMA = {
  // === CORE CAMPAIGN FIELDS ===
  // Partner identification (CRITICAL - for auto-detection)
  salesforceAccountName: 'salesforce_account_name', // Preferred partner source
  carrierName: 'carrier_name', // Secondary partner source
  partnerName: 'partner_name',
  vertical: 'vertical', // Health, Medicare, Life, Auto, Home
  transactionType: 'transaction_type', // Leads, Calls, Clicks, Redirects
  targetCpa: 'target_cpa',
  
  // Campaign hierarchy
  campaignName: 'campaign_name', // ADDED - Campaign name
  partnerCampaigns: 'partner_campaigns',
  marketingCampaignId: 'marketing_campaign_id',
  marketingAccountId: 'marketing_account_id',
  adGroupId: 'ad_group_id',
  
  // === DATE & TIME DIMENSIONS ===
  dateEt: 'date_et', // Preferred date field
  datePlatform: 'date_platform', // Secondary date field  
  date: 'date', // Tertiary date field
  timestampEt: 'timestamp_et', // ADDED - Timestamp field
  weekday: 'weekday',
  hour: 'hour',
  yearMonth: 'year_month',
  yearWeek: 'year_week',
  
  // === TRAFFIC & SOURCE ATTRIBUTION ===
  advertisingSource: 'advertising_source',
  channel: 'channel',
  mediaType: 'media_type',
  trafficType: 'traffic_type',
  adSource: 'ad_source',
  internalChannel: 'internal_channel',
  originVertical: 'origin_vertical',
  dataSource: 'data_source', // ADDED - Data source tracking
  
  // === LANDING & CREATIVE ===
  landingPage: 'landing_page', // ADDED - Landing page URLs
  marketingAngle: 'marketing_angle',
  placement: 'placement',
  keyword: 'keyword',
  keywordBucketGrouping: 'keyword_bucket_grouping',
  
  // === TECHNICAL & DEVICE ===
  deviceType: 'device_type',
  userAgent: 'user_agent', // ADDED - Browser user agent
  ipAddress: 'ip_address',
  browser: 'browser', // ADDED - Browser type
  operatingSystem: 'operating_system', // ADDED - OS type
  
  // === IDENTIFICATION & TRACKING ===
  transactionId: 'transaction_id',
  volume: 'volume',
  clickId: 'click_id',
  advertiserClickId: 'advertiser_click_id', // ADDED - Advertiser click ID
  trustedFormId: 'trusted_form_id',
  jornayaId: 'jornaya_id',
  userId: 'user_id',
  sessionId: 'session_id',
  subId: 'sub_id',
  phoneNumber: 'phone_number',
  email: 'email',
  leadId: 'lead_id', // ADDED - Lead identifier
  callId: 'call_id', // ADDED - Call identifier
  
  // === GEOGRAPHIC & DEMOGRAPHIC ===
  state: 'state',
  age: 'age',
  gender: 'gender', // ADDED - Gender demographics
  householdIncome: 'household_income',
  householdSize: 'household_size',
  
  // === PERFORMANCE METRICS ===
  revenue: 'revenue',
  salesConversions: 'sales_conversions',
  
  // === CONVERSION & DISPO STAGES ===
  disposSale: 'dispo_sale', // Value: 1 (Sales/Apps)
  sales: 'sales', // Alternative sales field
  disposInvalid: 'dispo_invalid', // Value: -1 (Invalid)
  disposContacted: 'dispo_contacted', // Value: 0.2 (Contacted)
  disposActive: 'dispo_active', // Value: 0 (Active)
  disposQuoted: 'dispo_quoted', // Value: 0.5 (Quoted)
  disposStatus: 'dispo_status', // ADDED - Dispo status field
  
  // === INSURANCE SPECIFIC ===
  coverageType: 'coverage_type',
  requestedLifeInsuranceAmount: 'requested_life_insurance_amount',
  transactionSubType: 'transaction_sub_type',
  
  // === DATA LINEAGE ===
  uploadDate: 'upload_date', // ADDED - Upload tracking
  uploadUser: 'upload_user' // ADDED - User tracking
} as const;

// Legacy schema for backward compatibility
export const STANDARD_SCHEMA = {
  date: 'date_et',
  revenue: 'revenue',
  volume: 'volume',
  conversions: 'dispo_sale',
  geographic_dimension: 'state',
  temporal_dimension_1: 'hour',
  temporal_dimension_2: 'weekday',
  traffic_source_dimension: 'sub_id',
  creative_dimension: 'marketing_angle',
  channel_dimension: 'advertising_source',
  campaign_identifier: 'partner_campaign',
  demographic_dimension: 'age',
  keyword_dimension: 'keyword',
  keyword_group_dimension: 'keyword_bucket_grouping'
} as const;

// Dimension categorization from requirements
export const IMMEDIATELY_ACTIONABLE = [
  'age', 'state', 'hour', 'weekday', 'sub_id',
  'marketing_angle', 'advertising_source'
] as const;

export const INSIGHT_VALUABLE = [
  'keyword', 'keyword_bucket_grouping', 'marketing_campaign_id'
] as const;

// Risk level configuration
export const RISK_THRESHOLDS = {
  PARTNERSHIP_RISK: 80,
  HIGH_RISK: 60,
  MODERATE_RISK: 30
} as const;

// Business thresholds
export const BUSINESS_THRESHOLDS = {
  MINIMUM_VOLUME: 10,
  PAUSE_THRESHOLD: 200,
  BID_DOWN_THRESHOLD: 50,
  MINIMUM_CPA_IMPROVEMENT: 5,
  MINIMUM_VOLUME_COVERAGE: 5
} as const;

// Enhanced column mapping interface
export interface ColumnMapping {
  [csvColumn: string]: keyof typeof COMPREHENSIVE_SCHEMA | 'skip';
}

// Enhanced auto-mapping interfaces
export interface MappingSuggestion {
  field: keyof typeof COMPREHENSIVE_SCHEMA | 'skip';
  confidence: number;
  matchType: 'exact' | 'fuzzy' | 'partial' | 'pattern';
  reasoning: string;
}

export interface EnhancedColumnMapping {
  [csvColumn: string]: {
    suggestion: MappingSuggestion;
    alternatives: MappingSuggestion[];
    userSelected?: keyof typeof COMPREHENSIVE_SCHEMA | 'skip';
  };
}

// CPA configuration interfaces
export interface CpaConfigByCoverage {
  [coverageType: string]: number;
}

export interface CpaConfiguration {
  defaultTargetCpa: number;
  useMultipleCpaTargets: boolean;
  cpaTargetsByCoverage?: CpaConfigByCoverage;
  fallbackCpa?: number;
}

// Comprehensive field mapping configuration
export interface FieldMappingConfig {
  partnerName: string;
  targetCpa: number;
  cpaConfiguration?: CpaConfiguration;
  vertical: string;
  transactionType: string;
  columnMapping: ColumnMapping;
}

// FIELD GROUPS - RESTRUCTURED FOR LOGICAL CAMPAIGN OPTIMIZATION WORKFLOW
export const FIELD_GROUPS = {
  'Core Campaign Fields': {
    order: 1,
    fields: ['salesforceAccountName', 'carrierName', 'partnerName', 'vertical', 'transactionType', 'targetCpa', 'campaignName', 'partnerCampaigns'] as const,
    description: 'Essential campaign identification: Partner, Vertical, Transaction Type, Campaign Names'
  },
  'Date & Time Dimensions': {
    order: 2,
    fields: ['dateEt', 'datePlatform', 'date', 'timestampEt', 'weekday', 'hour', 'yearMonth', 'yearWeek'] as const,
    description: 'All date and temporal dimensions for time-based analysis'
  },
  'Traffic & Source Attribution': {
    order: 3,
    fields: ['advertisingSource', 'channel', 'mediaType', 'trafficType', 'adSource', 'internalChannel', 'originVertical', 'dataSource'] as const,
    description: 'Traffic sources, channels, and attribution tracking'
  },
  'Landing & Creative': {
    order: 4,
    fields: ['landingPage', 'marketingAngle', 'placement', 'keyword', 'keywordBucketGrouping'] as const,
    description: 'Landing pages, creative angles, keywords, and content placement'
  },
  'Technical & Device': {
    order: 5,
    fields: ['deviceType', 'userAgent', 'ipAddress', 'browser', 'operatingSystem'] as const,
    description: 'Device types, browsers, user agents, and technical identifiers'
  },
  'Identification & Tracking': {
    order: 6,
    fields: ['transactionId', 'volume', 'clickId', 'advertiserClickId', 'trustedFormId', 'jornayaId', 'userId', 'sessionId', 'subId', 'phoneNumber', 'email', 'leadId', 'callId'] as const,
    description: 'Unique identifiers and tracking IDs (Transaction ID vs Volume are mutually exclusive)'
  },
  'Geographic & Demographic': {
    order: 7,
    fields: ['state', 'age', 'gender', 'householdIncome', 'householdSize'] as const,
    description: 'Geographic and demographic targeting dimensions'
  },
  'Campaign Management': {
    order: 8,
    fields: ['marketingCampaignId', 'marketingAccountId', 'adGroupId'] as const,
    description: 'Campaign hierarchy and account structure identifiers'
  },
  'Conversion & Dispo Stages': {
    order: 9,
    fields: ['revenue', 'salesConversions', 'disposSale', 'sales', 'disposInvalid', 'disposContacted', 'disposActive', 'disposQuoted', 'disposStatus'] as const,
    description: 'Revenue, conversions, and disposition stages - Only ONE sales field allowed'
  },
  'Insurance Specific': {
    order: 10,
    fields: ['coverageType', 'requestedLifeInsuranceAmount', 'transactionSubType'] as const,
    description: 'Insurance-specific fields for coverage types and amounts'
  },
  'Data Lineage': {
    order: 11,
    fields: ['uploadDate', 'uploadUser'] as const,
    description: 'Data tracking and lineage information'
  }
} as const;

// Dropdown options
export const VERTICAL_OPTIONS = [
  { value: 'Health', label: 'Health' },
  { value: 'Medicare', label: 'Medicare' },
  { value: 'Life', label: 'Life' },
  { value: 'Auto', label: 'Auto' },
  { value: 'Home', label: 'Home' }
] as const;

export const TRANSACTION_TYPE_OPTIONS = [
  { value: 'Leads', label: 'Leads' },
  { value: 'Calls', label: 'Calls' },
  { value: 'Clicks', label: 'Clicks' },
  { value: 'Redirects', label: 'Redirects' }
] as const;

// Dispo status stages with their values
export const DISPO_STATUS_STAGES = {
  disposInvalid: { value: -1, label: 'Invalid', description: 'Invalid leads or data' },
  disposContacted: { value: 0.2, label: 'Contacted', description: 'Lead contacted but not converted' },
  disposActive: { value: 0, label: 'Active', description: 'Active leads in pipeline' },
  disposQuoted: { value: 0.5, label: 'Quoted', description: 'Quote provided to lead' }
} as const;

// AUTO-MAPPING PATTERNS - ENHANCED WITH ALL NEW FIELDS
export const AUTO_MAPPING_PATTERNS = {
  // === DATE & TIME DIMENSIONS ===
  dateEt: [/^date_et$/i, /^date.*et$/i, /^timestamp.*et$/i],
  datePlatform: [/^date_platform$/i, /^platform.*date$/i, /.*date.*platform.*$/i],
  date: [/^date$/i, /^(date|timestamp|day|time)(?!.*(_et|_platform)).*$/i, /.*date(?!.*(_et|_platform)).*$/i],
  timestampEt: [/^timestamp_et$/i, /^timestamp.*et$/i, /.*timestamp.*et.*$/i],
  weekday: [/^(weekday|day_of_week|dow).*$/i, /.*weekday.*$/i],
  hour: [/^(hour|time_of_day).*$/i, /.*hour.*$/i],
  yearMonth: [/^(year_month|ym|year.*month).*$/i, /.*year.*month.*$/i],
  yearWeek: [/^(year_week|yw|year.*week).*$/i, /.*year.*week.*$/i],
  
  // === CORE CAMPAIGN FIELDS ===
  salesforceAccountName: [/^salesforce_account_name$/i, /^account.*name$/i, /.*salesforce.*account.*$/i],
  carrierName: [/^carrier_name$/i, /^carrier$/i, /^provider$/i, /^company$/i, /.*carrier.*$/i],
  partnerName: [/^(partner|client).*name$/i, /.*partner.*$/i, /.*client.*$/i],
  vertical: [/^vertical$/i, /^(industry|sector|type)$/i, /.*vertical.*$/i],
  transactionType: [/^transaction_type$/i, /^transaction.*type$/i, /.*transaction.*type.*$/i],
  targetCpa: [/^target_cpa$/i, /^cpa.*target$/i, /.*target.*cpa.*$/i],
  campaignName: [/^campaign_name$/i, /^campaign$/i, /^campaign.*name$/i, /.*campaign.*name.*$/i],
  partnerCampaigns: [/^(partner_campaigns|partner.*campaign).*$/i, /.*partner.*campaign.*$/i],
  marketingCampaignId: [/^(marketing_campaign_id|campaign_id).*$/i, /.*marketing.*campaign.*id.*$/i],
  marketingAccountId: [/^(marketing_account_id|account_id).*$/i, /.*marketing.*account.*id.*$/i],
  adGroupId: [/^(ad_group_id|adgroup.*id).*$/i, /.*ad.*group.*id.*$/i],
  
  // === TRAFFIC & SOURCE ATTRIBUTION ===
  advertisingSource: [/^(advertising_source|ad_source|source).*$/i, /.*advertising.*source.*$/i],
  channel: [/^(channel|medium).*$/i, /.*channel.*$/i],
  mediaType: [/^(media_type|media).*$/i, /.*media.*type.*$/i],
  trafficType: [/^(traffic_type|traffic).*$/i, /.*traffic.*type.*$/i],
  adSource: [/^(ad_source|source).*$/i, /.*ad.*source.*$/i],
  internalChannel: [/^(internal_channel|channel).*$/i, /.*internal.*channel.*$/i],
  originVertical: [/^(origin_vertical|orig.*vertical).*$/i, /.*origin.*vertical.*$/i],
  dataSource: [/^data_source$/i, /^data.*source$/i, /.*data.*source.*$/i],
  
  // === LANDING & CREATIVE ===
  landingPage: [/^landing_page$/i, /^landing.*page$/i, /^page.*url$/i, /.*landing.*page.*$/i, /.*page.*url.*$/i],
  marketingAngle: [/^(marketing_angle|creative|angle).*$/i, /.*marketing.*angle.*$/i],
  placement: [/^(placement|position).*$/i, /.*placement.*$/i],
  keyword: [/^(keyword|search_term|query).*$/i, /.*keyword.*$/i],
  keywordBucketGrouping: [/^(keyword.*group|keyword.*bucket|keyword.*category).*$/i, /.*keyword.*(group|bucket|category).*$/i],
  
  // === TECHNICAL & DEVICE ===
  deviceType: [/^(device_type|device).*$/i, /.*device.*type.*$/i],
  userAgent: [/^user_agent$/i, /^user.*agent$/i, /.*user.*agent.*$/i, /^agent$/i],
  ipAddress: [/^(ip_address|ip).*$/i, /.*ip.*address.*$/i],
  browser: [/^browser$/i, /^browser.*type$/i, /.*browser.*$/i],
  operatingSystem: [/^(operating_system|os|platform).*$/i, /.*operating.*system.*$/i, /.*platform.*$/i],
  
  // === IDENTIFICATION & TRACKING ===
  transactionId: [/^(transaction_id|txn_id|trans.*id).*$/i, /.*transaction.*id.*$/i],
  volume: [/^(volume|clicks|impressions|traffic|visits).*$/i, /.*volume.*$/i, /.*clicks.*$/i],
  clickId: [/^(click_id|clickid).*$/i, /.*click.*id.*$/i],
  advertiserClickId: [/^advertiser_click_id$/i, /^advertiser.*click.*id$/i, /.*advertiser.*click.*id.*$/i],
  trustedFormId: [/^(trusted_form_id|trustedform.*id).*$/i, /.*trusted.*form.*id.*$/i],
  jornayaId: [/^(jornaya_id|jornaya.*id).*$/i, /.*jornaya.*id.*$/i],
  userId: [/^(user_id|userid|customer_id).*$/i, /.*user.*id.*$/i],
  sessionId: [/^(session_id|sessionid|visit_id).*$/i, /.*session.*id.*$/i],
  subId: [/^(sub_id|affiliate.*id|source.*id).*$/i, /.*sub.*id.*$/i],
  phoneNumber: [/^(phone_number|phone|phone_num).*$/i, /.*phone.*(number|num).*$/i],
  email: [/^(email|email_address|e_mail).*$/i, /.*email.*$/i],
  leadId: [/^lead_id$/i, /^lead.*id$/i, /.*lead.*id.*$/i],
  callId: [/^call_id$/i, /^call.*id$/i, /.*call.*id.*$/i],
  
  // === GEOGRAPHIC & DEMOGRAPHIC ===
  state: [/^(state|geo|location|region).*$/i, /.*state.*$/i],
  age: [/^(age|demo|demographic|customer_age).*$/i, /.*age.*$/i],
  gender: [/^gender$/i, /^sex$/i, /.*gender.*$/i, /.*sex.*$/i],
  householdIncome: [/^(household_income|income).*$/i, /.*household.*income.*$/i],
  householdSize: [/^(household_size|family_size).*$/i, /.*household.*size.*$/i],
  
  // === PERFORMANCE METRICS ===
  revenue: [/^(revenue|spend|cost|amount|budget).*$/i, /.*revenue.*$/i, /.*spend.*$/i],
  salesConversions: [/^(conversions?|sales?|convert|leads?|sales_apps?).*$/i, /.*conversion.*$/i, /.*sales?.*$/i, /.*apps?.*$/i],
  
  // === CONVERSION & DISPO STAGES ===
  disposSale: [/^dispo_sale$/i, /^dispo.*sale$/i, /^sale$/i, /^sales$/i, /.*sale.*$/i],
  sales: [/^sales?$/i, /^sale.*count$/i, /^conversions?$/i, /.*sales?.*$/i],
  disposInvalid: [/^dispo_invalid$/i, /^dispo.*invalid$/i, /^invalid$/i, /.*invalid.*$/i],
  disposContacted: [/^dispo_contacted$/i, /^dispo.*contact$/i, /^contacted$/i, /.*contact.*$/i],
  disposActive: [/^dispo_active$/i, /^dispo.*active$/i, /^active$/i, /.*active.*$/i],
  disposQuoted: [/^dispo_quoted$/i, /^dispo.*quot$/i, /^quoted$/i, /.*quot.*$/i],
  disposStatus: [/^dispo_status$/i, /^dispo.*status$/i, /^status$/i, /.*dispo.*status.*$/i],
  
  // === INSURANCE SPECIFIC ===
  coverageType: [/^(coverage_type|coverage|policy_type).*$/i, /.*coverage.*type.*$/i],
  requestedLifeInsuranceAmount: [/^(requested_life_insurance_amount|insurance_amount|coverage_amount).*$/i, /.*life.*insurance.*amount.*$/i],
  transactionSubType: [/^(transaction_sub_type|sub_type).*$/i, /.*transaction.*sub.*type.*$/i],
  
  // === DATA LINEAGE ===
  uploadDate: [/^upload_date$/i, /^upload.*date$/i, /.*upload.*date.*$/i],
  uploadUser: [/^upload_user$/i, /^upload.*user$/i, /.*upload.*user.*$/i]
} as const;

// Required fields validation
export const REQUIRED_FIELDS = ['date', 'revenue', 'salesConversions'] as const;
export const MUTUALLY_EXCLUSIVE_GROUPS = [
  ['volume', 'transactionId', 'phoneNumber', 'email', 'clickId', 'trustedFormId', 'jornayaId', 'userId', 'sessionId']
] as const;

// Volume field restrictions - fields that should never be used for volume
export const VOLUME_BLACKLIST_FIELDS = [
  'marketingAccountId', 'adGroupId', 'marketingCampaignId', 'transactionId', 'phoneNumber', 
  'email', 'clickId', 'trustedFormId', 'jornayaId', 'userId', 'sessionId', 'ipAddress',
  'partnerName', 'vertical', 'transactionType', 'date', 'revenue', 'salesConversions'
] as const;

// Data quality check results
export interface DataQualityCheck {
  column: string;
  totalRows: number;
  nullCount: number;
  nullPercentage: number;
  uniqueCount: number;
  duplicateCount: number;
  outlierCount?: number;
  dataType: string;
  isValid: boolean;
  issues: string[];
}

// MCP Integration types (moved from duplicates)
export interface McpIntegration {
  id: string;
  serverType: 'motherduck' | 'pinecone' | 'salesforce';
  status: 'connected' | 'disconnected' | 'error';
  lastSync?: Date;
  config?: Record<string, any>;
}

// ===== MISSING TYPES FOR COMPONENTS =====

export interface DataStructure {
  hasHierarchy: boolean;
  hierarchyLevels: string[];
  temporalGranularity: string[];
  geographicLevels: string[];
  campaignDimensions: string[];
  performanceMetrics: string[];
  identifierFields: string[];
  estimatedRecordType: 'transaction' | 'aggregated' | 'mixed';
}

export interface DataProfile {
  totalRows: number;
  totalColumns: number;
  numericColumns: number;
  categoricalColumns: number;
  dateColumns: number;
  identifierColumns: number;
  qualityScore: number;
  completenessScore: number;
  consistencyScore: number;
  estimatedDataSize: string;
  recordType: string;
  temporalCoverage: string;
  geographicCoverage: string;
}

export interface QualityIssue {
  type: 'warning' | 'error' | 'info';
  field?: string;
  message: string;
  description?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  recommendation?: string;
  affectedRows?: number;
  examples?: any[];
}
