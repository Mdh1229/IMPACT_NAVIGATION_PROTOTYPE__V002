
// Enhanced data processing with intelligent pre-configuration
// Supports 47-column structure and advanced analytics

import Papa from 'papaparse';
import { 
  CampaignData, 
  ColumnMapping, 
  COMPREHENSIVE_SCHEMA, 
  BUSINESS_THRESHOLDS,
  MappingSuggestion,
  EnhancedColumnMapping
} from './types';
import { intelligentAutoMapper, AutoMappingResult } from './intelligent-auto-mapping';

// Constants
export const VOLUME_BLACKLIST_FIELDS = [
  'email', 'phone', 'ssn', 'creditCard', 'personalInfo',
  'dob', 'address', 'fullName', 'passport', 'driverLicense'
];

// Define missing types locally until they're added to types.ts
export interface DataQualityReport {
  overallScore: number;
  totalRows: number;
  validRows: number;
  fieldReports: FieldQualityReport[];
  issues: QualityIssue[];
  statisticalProfile: StatisticalProfile;
  categoricalProfile: CategoricalProfile;
  temporalProfile: TemporalProfile;
}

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
  accuracyScore: number;
}

export interface FieldQualityReport {
  fieldName: string;
  dataType: string;
  totalValues: number;
  nullCount: number;
  nullPercentage: number;
  uniqueCount: number;
  duplicateCount: number;
  outlierCount: number;
  validationRules: any[];
  qualityScore: number;
  issues: string[];
}

export interface StatisticalProfile {
  numericFields: Array<{
    field: string;
    count: number;
    mean: number;
    median: number;
    standardDeviation: number;
    min: number;
    max: number;
    quartiles: [number, number, number];
    outlierCount: number;
  }>;
}

export interface CategoricalProfile {
  categoricalFields: Array<{
    field: string;
    uniqueValues: number;
    topValues: Array<{
      value: string;
      count: number;
      percentage: number;
    }>;
    entropy: number;
    concentration: number;
  }>;
}

export interface TemporalProfile {
  dateFields: Array<{
    field: string;
    dateRange: {
      start: Date;
      end: Date;
      span: number;
    };
    granularity: 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month';
    completeness: number;
    gaps: any[];
  }>;
}

export interface QualityIssue {
  type: 'missing_data' | 'outlier' | 'duplicate' | 'invalid_format' | 'inconsistent_data';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  affectedFields: string[];
  affectedRecords: number;
  impact: string;
  recommendation: string;
}

// ============================================================================
// ENHANCED CSV PARSING WITH QUALITY ANALYSIS
// ============================================================================

export interface ParseResult {
  data: Record<string, any>[];
  errors: Papa.ParseError[];
  meta: Papa.ParseMeta;
  qualityReport: DataQualityAnalysis;
  detectedStructure: DataStructure;
  suggestedMapping: EnhancedColumnMapping;
}

export interface DataQualityAnalysis {
  overallScore: number;
  totalRows: number;
  validRows: number;
  fieldReports: FieldQualityReport[];
  issues: QualityIssue[];
  statisticalProfile: StatisticalProfile;
  categoricalProfile: CategoricalProfile;
  temporalProfile: TemporalProfile;
}

/**
 * Enhanced CSV parser with intelligent analysis
 */
export async function parseCSVWithIntelligence(file: File): Promise<ParseResult> {
  return new Promise(async (resolve, reject) => {
    try {
      // Read file content
      let csvContent: string;
      if (typeof file.text === 'function') {
        // Browser environment
        csvContent = await file.text();
      } else if (file instanceof Buffer) {
        // Node.js environment with Buffer
        csvContent = file.toString('utf-8');
      } else {
        // Try to read as text
        const arrayBuffer = await file.arrayBuffer();
        csvContent = new TextDecoder().decode(arrayBuffer);
      }

      Papa.parse(csvContent, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
        complete: async (results) => {
          try {
            const data = results.data as Record<string, any>[];
            
            // Perform comprehensive quality analysis
            const qualityReport = await analyzeDataQuality(data);
            
            // Detect data structure and hierarchy
            const detectedStructure = detectDataStructure(data);
            
            // Generate intelligent column mapping suggestions
            const suggestedMapping = generateIntelligentMapping(data);
            
            resolve({
              data,
              errors: results.errors,
              meta: results.meta,
              qualityReport,
              detectedStructure,
              suggestedMapping
            });
          } catch (error) {
            reject(error);
          }
        },
        error: (error: any) => {
          reject(error);
        }
      });
    } catch (error) {
      reject(error);
    }
  });
}

// ============================================================================
// INTELLIGENT COLUMN MAPPING ENGINE WITH COMPLETE AUTO-MAPPING RULES
// ============================================================================

/**
 * Generate intelligent column mapping suggestions using the new auto-mapping engine
 */
export function generateIntelligentMapping(data: Record<string, any>[]): EnhancedColumnMapping {
  const mapping: EnhancedColumnMapping = {};
  const columnNames = Object.keys(data[0] || {});
  
  // Use the intelligent auto-mapper to get initial mappings
  const autoMappings = intelligentAutoMapper.autoMapFields(columnNames, data);
  
  // Convert AutoMappingResult to EnhancedColumnMapping format
  for (const [columnName, autoResult] of Object.entries(autoMappings)) {
    const suggestion: MappingSuggestion = {
      field: autoResult.targetField as any,
      confidence: autoResult.confidence,
      matchType: autoResult.matchType as any,
      reasoning: autoResult.reasoning
    };
    
    // Generate alternatives by finding other possible matches with lower confidence
    const alternatives = generateAlternativeMappings(columnName, data, autoResult.targetField);
    
    mapping[columnName] = {
      suggestion,
      alternatives: alternatives.slice(0, 3) // Top 3 alternatives
    };
  }
  
  return mapping;
}

/**
 * Generate alternative mapping suggestions for a column
 */
function generateAlternativeMappings(columnName: string, data: Record<string, any>[], excludeField: string): MappingSuggestion[] {
  const alternatives: MappingSuggestion[] = [];
  const availableFields = intelligentAutoMapper.getAvailableTargetFields();
  const sampleValues = data.slice(0, 50).map(row => row[columnName]).filter(v => v != null);
  
  // Check all available target fields
  for (const [category, fields] of Object.entries(availableFields)) {
    for (const field of fields) {
      if (field === excludeField) continue; // Skip the primary mapping
      
      const patterns = intelligentAutoMapper.getFieldPatterns(field);
      const confidence = calculateBasicConfidence(columnName, patterns);
      
      if (confidence > 0.2) { // Only include reasonable alternatives
        alternatives.push({
          field: field as any,
          confidence,
          matchType: confidence > 0.8 ? 'exact' : confidence > 0.5 ? 'pattern' : 'fuzzy',
          reasoning: `Alternative match for ${field} (${Math.round(confidence * 100)}% confidence)`
        });
      }
    }
  }
  
  // Sort by confidence and return top alternatives
  return alternatives.sort((a, b) => b.confidence - a.confidence);
}

/**
 * Calculate basic confidence for alternative mappings
 */
function calculateBasicConfidence(columnName: string, patterns: string[]): number {
  const normalizedColumn = columnName.toLowerCase().trim();
  let maxConfidence = 0;
  
  for (const pattern of patterns) {
    const normalizedPattern = pattern.toLowerCase().trim();
    
    // Exact match
    if (normalizedColumn === normalizedPattern) {
      maxConfidence = Math.max(maxConfidence, 0.9);
    }
    // Partial match
    else if (normalizedColumn.includes(normalizedPattern) || normalizedPattern.includes(normalizedColumn)) {
      maxConfidence = Math.max(maxConfidence, 0.7);
    }
    // Fuzzy match using simple similarity
    else {
      const similarity = calculateStringSimilarity(normalizedColumn, normalizedPattern);
      if (similarity > 0.6) {
        maxConfidence = Math.max(maxConfidence, similarity * 0.6);
      }
    }
  }
  
  return maxConfidence;
}

/**
 * Simple string similarity calculation
 */
function calculateStringSimilarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) return 1.0;
  
  const distance = levenshteinDistance(longer, shorter);
  return (longer.length - distance) / longer.length;
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
  
  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + indicator
      );
    }
  }
  
  return matrix[str2.length][str1.length];
}

// ============================================================================
// DATA STRUCTURE DETECTION
// ============================================================================

/**
 * Detect data structure and hierarchy
 */
export function detectDataStructure(data: Record<string, any>[]): DataStructure {
  if (data.length === 0) {
    return {
      hasHierarchy: false,
      hierarchyLevels: [],
      temporalGranularity: [],
      geographicLevels: [],
      campaignDimensions: [],
      performanceMetrics: [],
      identifierFields: [],
      estimatedRecordType: 'transaction'
    };
  }
  
  const columns = Object.keys(data[0]);
  
  // Detect hierarchy levels
  const hierarchyIndicators = ['partner', 'campaign', 'ad_group', 'creative', 'keyword'];
  const hierarchyLevels = hierarchyIndicators.filter(indicator =>
    columns.some(col => col.toLowerCase().includes(indicator))
  );
  
  // Detect temporal granularity
  const temporalFields = columns.filter(col => 
    ['date', 'time', 'hour', 'day', 'week', 'month', 'year'].some(t => 
      col.toLowerCase().includes(t)
    )
  );
  
  // Detect geographic levels
  const geographicFields = columns.filter(col =>
    ['state', 'country', 'region', 'city', 'zip', 'geo'].some(g =>
      col.toLowerCase().includes(g)
    )
  );
  
  // Detect campaign dimensions
  const campaignFields = columns.filter(col =>
    ['campaign', 'ad_group', 'keyword', 'creative', 'source', 'medium', 'angle'].some(c =>
      col.toLowerCase().includes(c)
    )
  );
  
  // Detect performance metrics
  const performanceFields = columns.filter(col =>
    ['revenue', 'cost', 'conversion', 'sale', 'volume', 'click', 'impression'].some(p =>
      col.toLowerCase().includes(p)
    )
  );
  
  // Detect identifier fields
  const identifierFields = columns.filter(col =>
    ['id', 'user_id', 'session_id', 'transaction_id', 'lead_id'].some(i =>
      col.toLowerCase().includes(i)
    )
  );
  
  // Estimate record type
  const hasVolumeField = columns.some(col => col.toLowerCase().includes('volume'));
  const hasIdentifiers = identifierFields.length > 0;
  const estimatedRecordType = hasIdentifiers ? 'transaction' : hasVolumeField ? 'aggregated' : 'mixed';
  
  return {
    hasHierarchy: hierarchyLevels.length > 1,
    hierarchyLevels,
    temporalGranularity: temporalFields,
    geographicLevels: geographicFields,
    campaignDimensions: campaignFields,
    performanceMetrics: performanceFields,
    identifierFields,
    estimatedRecordType
  };
}

// ============================================================================
// SIMPLIFIED DATA QUALITY ANALYSIS
// ============================================================================

/**
 * Perform simplified data quality analysis using intelligent auto-mapping
 */
export async function analyzeDataQuality(data: Record<string, any>[]): Promise<DataQualityAnalysis> {
  if (data.length === 0) {
    return {
      overallScore: 0,
      totalRows: 0,
      validRows: 0,
      fieldReports: [],
      issues: [],
      statisticalProfile: { numericFields: [] },
      categoricalProfile: { categoricalFields: [] },
      temporalProfile: { dateFields: [] }
    };
  }
  
  const totalRows = data.length;
  const columns = Object.keys(data[0]);
  
  // Use intelligent auto-mapper to validate field mappings
  const autoMappings = intelligentAutoMapper.autoMapFields(columns, data);
  const validation = intelligentAutoMapper.validateMapping(autoMappings);
  
  // Create simplified field reports
  const fieldReports: FieldQualityReport[] = columns.map(column => {
    const values = data.map(row => row[column]).filter(v => v != null);
    const nullCount = data.length - values.length;
    const nullPercentage = (nullCount / data.length) * 100;
    const uniqueCount = new Set(values).size;
    
    return {
      fieldName: column,
      dataType: inferDataType(values),
      totalValues: data.length,
      nullCount,
      nullPercentage,
      uniqueCount,
      duplicateCount: data.length - uniqueCount,
      outlierCount: 0, // Simplified - no outlier detection
      validationRules: [],
      qualityScore: Math.max(0, 100 - nullPercentage),
      issues: nullPercentage > 50 ? [`High missing data rate: ${nullPercentage.toFixed(1)}%`] : []
    };
  });
  
  // Calculate overall quality score
  const overallScore = Math.round(
    fieldReports.reduce((sum, report) => sum + report.qualityScore, 0) / fieldReports.length
  );
  
  // Count valid rows (simplified definition)
  const validRows = data.filter(row => 
    Object.values(row).some(value => value != null && value !== '')
  ).length;
  
  // Generate quality issues based on validation
  const issues: QualityIssue[] = validation.errors.map(error => ({
    type: 'missing_data' as const,
    severity: 'high' as const,
    description: error,
    affectedFields: [],
    affectedRecords: 0,
    impact: 'Analysis may be incomplete',
    recommendation: 'Ensure required fields are properly mapped'
  }));
  
  return {
    overallScore,
    totalRows,
    validRows,
    fieldReports,
    issues,
    statisticalProfile: { numericFields: [] },
    categoricalProfile: { categoricalFields: [] },
    temporalProfile: { dateFields: [] }
  };
}

/**
 * Infer data type from sample values
 */
function inferDataType(values: any[]): string {
  if (values.length === 0) return 'unknown';
  
  const sample = values.slice(0, 10);
  
  // Check for numbers
  if (sample.every(v => !isNaN(parseFloat(v.toString())))) {
    return 'number';
  }
  
  // Check for dates
  if (sample.every(v => !isNaN(Date.parse(v.toString())))) {
    return 'date';
  }
  
  return 'string';
}

// Keep existing auto-detection functions for backward compatibility
export function autoDetectPartnerName(data: Record<string, any>[]): string | null {
  const columns = Object.keys(data[0] || {});
  
  // Try to find partner name using intelligent mapping
  const autoMappings = intelligentAutoMapper.autoMapFields(columns, data);
  
  for (const [csvColumn, result] of Object.entries(autoMappings)) {
    if (result.targetField === 'partner_name' && result.confidence > 0.7) {
      // Get the most common value from this column
      const values = data.map(row => row[csvColumn]).filter(v => v != null && v !== '');
      if (values.length > 0) {
        const valueCounts = values.reduce((acc, val) => {
          acc[val] = (acc[val] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        const mostCommon = Object.entries(valueCounts)
          .sort(([,a], [,b]) => (b as number) - (a as number))[0];
        
        return mostCommon ? mostCommon[0] : null;
      }
    }
  }
  
  return null;
}

export function autoDetectVertical(data: Record<string, any>[]): string | null {
  const columns = Object.keys(data[0] || {});
  
  // Try to find vertical using intelligent mapping
  const autoMappings = intelligentAutoMapper.autoMapFields(columns, data);
  
  for (const [csvColumn, result] of Object.entries(autoMappings)) {
    if (result.targetField === 'vertical' && result.confidence > 0.7) {
      // Get the most common value from this column
      const values = data.map(row => row[csvColumn]).filter(v => v != null && v !== '');
      if (values.length > 0) {
        const valueCounts = values.reduce((acc, val) => {
          acc[val] = (acc[val] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        const mostCommon = Object.entries(valueCounts)
          .sort(([,a], [,b]) => (b as number) - (a as number))[0];
        
        return mostCommon ? mostCommon[0] : null;
      }
    }
  }
  
  return null;
}

export function autoDetectTransactionType(data: Record<string, any>[]): string | null {
  const columns = Object.keys(data[0] || {});
  
  // Try to find transaction type using intelligent mapping
  const autoMappings = intelligentAutoMapper.autoMapFields(columns, data);
  
  for (const [csvColumn, result] of Object.entries(autoMappings)) {
    if (result.targetField === 'transaction_type' && result.confidence > 0.7) {
      // Get the most common value from this column
      const values = data.map(row => row[csvColumn]).filter(v => v != null && v !== '');
      if (values.length > 0) {
        const valueCounts = values.reduce((acc, val) => {
          acc[val] = (acc[val] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        const mostCommon = Object.entries(valueCounts)
          .sort(([,a], [,b]) => (b as number) - (a as number))[0];
        
        return mostCommon ? mostCommon[0] : null;
      }
    }
  }
  
  return null;
}

// ============================================================================
// MISSING FUNCTION IMPLEMENTATIONS FOR COMPONENT COMPATIBILITY
// ============================================================================

/**
 * Parse CSV file - alias for parseCSVWithIntelligence
 */
export function parseCSV(file: File): Promise<any> {
  return parseCSVWithIntelligence(file);
}

/**
 * Suggest column mappings enhanced - alias for generateIntelligentMapping
 */
export function suggestColumnMappingsEnhanced(data: any[]): any {
  return generateIntelligentMapping(data);
}

/**
 * Convert EnhancedColumnMapping to simple ColumnMapping
 */
export function convertToSimpleMapping(enhancedMapping: EnhancedColumnMapping): ColumnMapping {
  const simpleMapping: ColumnMapping = {};
  
  for (const [csvColumn, mappingInfo] of Object.entries(enhancedMapping)) {
    // Use userSelected if available, otherwise use the main suggestion
    simpleMapping[csvColumn] = mappingInfo.userSelected || mappingInfo.suggestion.field;
  }
  
  return simpleMapping;
}

/**
 * Alias for generateIntelligentMapping that returns simple mapping for backward compatibility
 */
export function suggestColumnMappings(data: Record<string, any>[]): ColumnMapping {
  const enhancedMapping = generateIntelligentMapping(data);
  return convertToSimpleMapping(enhancedMapping);
}

/**
 * Alias for analyzeDataQuality for backward compatibility
 */
export async function performDataQualityCheck(data: Record<string, any>[]): Promise<DataQualityAnalysis> {
  return analyzeDataQuality(data);
}

/**
 * Transform raw data to CampaignData format
 */
export function transformToCampaignData(
  rawData: Record<string, any>[],
  columnMapping: ColumnMapping,
  uploadId: string
): CampaignData[] {
  return rawData.map((row, index) => {
    const campaignData: Partial<CampaignData> = {
      uploadId
    };
    
    // Apply column mapping
    for (const [csvColumn, mappedField] of Object.entries(columnMapping)) {
      if (mappedField === 'skip') continue;
      
      const value = row[csvColumn];
      if (value != null) {
        // Type conversion based on field
        const convertedValue = convertFieldValue(mappedField, value);
        (campaignData as any)[mappedField] = convertedValue;
      }
    }
    
    // Set required defaults
    campaignData.volume = campaignData.volume || 1;
    campaignData.salesConversions = (campaignData as any).disposSale || 0;
    
    // Calculate derived metrics
    if (campaignData.revenue && campaignData.salesConversions && campaignData.salesConversions > 0) {
      campaignData.cpa = Number(campaignData.revenue) / campaignData.salesConversions;
    }
    
    if (campaignData.salesConversions && campaignData.volume) {
      campaignData.conversionRate = campaignData.salesConversions / campaignData.volume;
    }
    
    return campaignData as CampaignData;
  });
}

/**
 * Convert field value to appropriate type
 */
function convertFieldValue(fieldName: string, value: any): any {
  if (value == null || value === '') {
    // Provide defaults for required fields
    if (fieldName === 'date') return new Date(); // Use current date as fallback
    if (fieldName === 'revenue') return 0; // Use 0 as fallback for revenue
    return null;
  }
  
  // Date fields
  if (['date', 'timestamp', 'uploadDate'].includes(fieldName)) {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      // For required date field, use current date as fallback
      return fieldName === 'date' ? new Date() : null;
    }
    return date;
  }
  
  // Numeric fields
  if (['revenue', 'volume', 'age', 'hour', 'conversions', 'dispo_sale', 'sale'].includes(fieldName)) {
    const num = Number(value);
    if (isNaN(num)) {
      // For required revenue field, use 0 as fallback
      return fieldName === 'revenue' ? 0 : null;
    }
    return num;
  }
  
  // String fields (trim whitespace)
  return String(value).trim();
}

/**
 * Enhanced transform function that matches API route expectations
 */
export function transformCampaignData(
  data: Record<string, any>[],
  mapping: ColumnMapping,
  uploadId: string,
  config?: {
    partnerName?: string;
    vertical?: string;
    transactionType?: string;
  }
): { campaignData: CampaignData[]; errors: string[] } {
  try {
    const campaignData = transformToCampaignData(data, mapping, uploadId);
    return {
      campaignData,
      errors: []
    };
  } catch (error) {
    return {
      campaignData: [],
      errors: [error instanceof Error ? error.message : 'Unknown transformation error']
    };
  }
}

/**
 * Alias for autoDetectPartnerName for backward compatibility
 */
export function autoPopulatePartnerName(data: Record<string, any>[]): string | null {
  return autoDetectPartnerName(data);
}

/**
 * Validate mutually exclusive fields (stub implementation)
 */
export function validateMutuallyExclusiveFields(mapping: ColumnMapping): {
  isValid: boolean;
  errors: string[];
} {
  return { isValid: true, errors: [] };
}

/**
 * Validate required fields are mapped (stub implementation)
 */
export function validateRequiredFields(mapping: ColumnMapping): {
  isValid: boolean;
  errors: string[];
  missingFields: string[];
} {
  return { isValid: true, errors: [], missingFields: [] };
}

/**
 * Extract coverage types (stub implementation)
 */
export function extractCoverageTypes(data: any[], mapping: any): string[] {
  return ['Term Life', 'Whole Life', 'Universal Life'];
}

/**
 * Validate CPA configuration (stub implementation)
 */
export function validateCpaConfiguration(config: any): any {
  return { isValid: true, errors: [] };
}

/**
 * Validate column mapping (stub implementation)
 */
export function validateColumnMapping(mapping: any): any {
  return { isValid: true, errors: [] };
}

/**
 * Suggest volume fields (stub implementation)
 */
export function suggestVolumeFields(data: any[]): string[] {
  return ['volume', 'clicks', 'impressions'];
}

/**
 * Validate volume field restrictions (stub implementation)
 */
export function validateVolumeFieldRestrictions(field: string): boolean {
  return !VOLUME_BLACKLIST_FIELDS.includes(field as any);
}

