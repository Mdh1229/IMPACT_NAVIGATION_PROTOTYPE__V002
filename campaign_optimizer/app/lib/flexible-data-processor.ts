
// Flexible Data Processor
// Handles multiple dataset types with dynamic schema detection and analysis template configuration

import { CampaignData } from './types';
import * as Papa from 'papaparse';

export interface SchemaDetectionResult {
  detectedSchema: DatasetSchema;
  confidence: number;
  mappingRecommendations: FieldMapping[];
  analysisTemplates: string[];
  dataQualityAssessment: DataQualityReport;
}

export interface DatasetSchema {
  type: 'medicare_campaign' | 'ecommerce_campaign' | 'lead_generation' | 'display_advertising' | 'generic_campaign';
  name: string;
  description: string;
  requiredFields: string[];
  optionalFields: string[];
  derivedFields: string[];
  kpiCalculations: KPIDefinition[];
}

export interface FieldMapping {
  sourceField: string;
  targetField: string;
  confidence: number;
  transformation?: string;
  dataType: 'string' | 'number' | 'date' | 'boolean';
}

export interface KPIDefinition {
  name: string;
  formula: string;
  description: string;
  category: 'conversion' | 'efficiency' | 'volume' | 'quality';
}

export interface DataQualityReport {
  overallScore: number;
  fieldQuality: Record<string, number>;
  missingData: Record<string, number>;
  dataTypes: Record<string, string>;
  outliers: string[];
  recommendations: string[];
}

export interface AnalysisTemplate {
  id: string;
  name: string;
  description: string;
  applicableSchemas: string[];
  dimensions: string[];
  metrics: string[];
  defaultVisualizationTypes: string[];
  insightQueries: string[];
}

// Predefined dataset schemas
export const DATASET_SCHEMAS: Record<string, DatasetSchema> = {
  medicare_campaign: {
    type: 'medicare_campaign',
    name: 'Medicare Campaign Data',
    description: 'Healthcare/Medicare digital marketing campaigns',
    requiredFields: ['date', 'state', 'revenue', 'conversions'],
    optionalFields: ['age', 'gender', 'source', 'campaign', 'keyword', 'device', 'hour', 'weekday'],
    derivedFields: ['cpa', 'conversion_rate', 'roas'],
    kpiCalculations: [
      { name: 'CPA', formula: 'revenue / conversions', description: 'Cost per acquisition', category: 'efficiency' },
      { name: 'Conversion Rate', formula: 'conversions / impressions * 100', description: 'Percentage of conversions', category: 'conversion' },
      { name: 'ROAS', formula: 'revenue / cost', description: 'Return on ad spend', category: 'efficiency' }
    ]
  },
  ecommerce_campaign: {
    type: 'ecommerce_campaign',
    name: 'E-commerce Campaign Data',
    description: 'Online retail and e-commerce marketing campaigns',
    requiredFields: ['date', 'revenue', 'orders', 'cost'],
    optionalFields: ['product_category', 'customer_segment', 'channel', 'device', 'region'],
    derivedFields: ['aov', 'roas', 'cpo'],
    kpiCalculations: [
      { name: 'AOV', formula: 'revenue / orders', description: 'Average order value', category: 'efficiency' },
      { name: 'CPO', formula: 'cost / orders', description: 'Cost per order', category: 'efficiency' },
      { name: 'ROAS', formula: 'revenue / cost', description: 'Return on ad spend', category: 'efficiency' }
    ]
  },
  lead_generation: {
    type: 'lead_generation',
    name: 'Lead Generation Campaign',
    description: 'B2B and lead generation marketing campaigns',
    requiredFields: ['date', 'leads', 'cost', 'quality_score'],
    optionalFields: ['source', 'campaign', 'industry', 'company_size', 'geography'],
    derivedFields: ['cpl', 'lead_quality_rate', 'qualified_cpl'],
    kpiCalculations: [
      { name: 'CPL', formula: 'cost / leads', description: 'Cost per lead', category: 'efficiency' },
      { name: 'Lead Quality Rate', formula: 'qualified_leads / total_leads * 100', description: 'Percentage of qualified leads', category: 'quality' },
      { name: 'Qualified CPL', formula: 'cost / qualified_leads', description: 'Cost per qualified lead', category: 'efficiency' }
    ]
  },
  display_advertising: {
    type: 'display_advertising',
    name: 'Display Advertising Campaign',
    description: 'Banner, video, and display advertising campaigns',
    requiredFields: ['date', 'impressions', 'clicks', 'cost'],
    optionalFields: ['creative_type', 'placement', 'audience', 'device', 'format'],
    derivedFields: ['ctr', 'cpm', 'cpc'],
    kpiCalculations: [
      { name: 'CTR', formula: 'clicks / impressions * 100', description: 'Click-through rate', category: 'conversion' },
      { name: 'CPM', formula: 'cost / impressions * 1000', description: 'Cost per thousand impressions', category: 'efficiency' },
      { name: 'CPC', formula: 'cost / clicks', description: 'Cost per click', category: 'efficiency' }
    ]
  },
  generic_campaign: {
    type: 'generic_campaign',
    name: 'Generic Campaign Data',
    description: 'Flexible schema for various campaign types',
    requiredFields: ['date', 'metric_1', 'metric_2'],
    optionalFields: ['dimension_1', 'dimension_2', 'dimension_3', 'metric_3', 'metric_4'],
    derivedFields: ['efficiency_ratio', 'performance_index'],
    kpiCalculations: [
      { name: 'Efficiency Ratio', formula: 'metric_2 / metric_1', description: 'Primary efficiency metric', category: 'efficiency' },
      { name: 'Performance Index', formula: 'metric_3 / metric_4 * 100', description: 'Performance indicator', category: 'conversion' }
    ]
  }
};

// Analysis templates for different campaign types
export const ANALYSIS_TEMPLATES: Record<string, AnalysisTemplate> = {
  medicare_optimization: {
    id: 'medicare_optimization',
    name: 'Medicare Campaign Optimization',
    description: 'Comprehensive analysis for healthcare/Medicare campaigns',
    applicableSchemas: ['medicare_campaign'],
    dimensions: ['state', 'age', 'source', 'keyword', 'hour', 'weekday'],
    metrics: ['cpa', 'conversion_rate', 'revenue', 'roas'],
    defaultVisualizationTypes: ['geographic_heatmap', 'time_series', 'demographic_breakdown', 'source_performance'],
    insightQueries: [
      'Geographic performance analysis with state-level CPA optimization',
      'Demographic targeting recommendations based on age group performance',
      'Temporal optimization for ad scheduling and budget allocation',
      'Keyword and source quality assessment with bid recommendations'
    ]
  },
  ecommerce_growth: {
    id: 'ecommerce_growth',
    name: 'E-commerce Growth Analysis',
    description: 'Revenue and conversion optimization for online retail',
    applicableSchemas: ['ecommerce_campaign'],
    dimensions: ['product_category', 'customer_segment', 'channel', 'device', 'region'],
    metrics: ['aov', 'roas', 'cpo', 'revenue'],
    defaultVisualizationTypes: ['revenue_trends', 'category_performance', 'channel_analysis', 'customer_segmentation'],
    insightQueries: [
      'Product category performance and inventory optimization',
      'Customer lifetime value and segmentation analysis',
      'Cross-channel attribution and budget optimization',
      'Device and regional performance optimization'
    ]
  },
  lead_qualification: {
    id: 'lead_qualification',
    name: 'Lead Quality & Efficiency Analysis',
    description: 'B2B lead generation optimization and quality improvement',
    applicableSchemas: ['lead_generation'],
    dimensions: ['source', 'industry', 'company_size', 'geography'],
    metrics: ['cpl', 'lead_quality_rate', 'qualified_cpl'],
    defaultVisualizationTypes: ['lead_funnel', 'quality_distribution', 'source_efficiency', 'industry_trends'],
    insightQueries: [
      'Lead source quality assessment and optimization',
      'Industry-specific targeting and messaging recommendations',
      'Geographic expansion opportunities and market penetration',
      'Lead scoring and qualification process improvements'
    ]
  },
  brand_awareness: {
    id: 'brand_awareness',
    name: 'Brand Awareness & Reach Analysis',
    description: 'Display advertising effectiveness and brand building',
    applicableSchemas: ['display_advertising'],
    dimensions: ['creative_type', 'placement', 'audience', 'device', 'format'],
    metrics: ['ctr', 'cpm', 'cpc', 'reach'],
    defaultVisualizationTypes: ['reach_analysis', 'creative_performance', 'audience_insights', 'frequency_optimization'],
    insightQueries: [
      'Creative performance and optimization recommendations',
      'Audience targeting refinement and expansion opportunities',
      'Placement and format effectiveness analysis',
      'Frequency capping and reach optimization strategies'
    ]
  }
};

// Field mapping patterns for automatic detection
const FIELD_MAPPING_PATTERNS: Record<string, string[]> = {
  date: ['date', 'time', 'timestamp', 'day', 'created_at', 'date_et'],
  state: ['state', 'region', 'location', 'geo', 'geography', 'province'],
  revenue: ['revenue', 'cost', 'spend', 'amount', 'price', 'value'],
  conversions: ['conversions', 'sales', 'leads', 'orders', 'purchases', 'dispo_sale'],
  source: ['source', 'channel', 'medium', 'advertising_source', 'platform'],
  campaign: ['campaign', 'campaign_name', 'marketing_campaign_id', 'campaign_id'],
  keyword: ['keyword', 'search_term', 'query', 'kw'],
  age: ['age', 'age_group', 'demographic_age'],
  gender: ['gender', 'sex', 'demographic_gender'],
  device: ['device', 'device_type', 'platform', 'device_category'],
  hour: ['hour', 'time_hour', 'h'],
  weekday: ['weekday', 'day_of_week', 'dow']
};

export class FlexibleDataProcessor {
  
  static detectSchema(csvData: string): SchemaDetectionResult {
    const parsed = Papa.parse(csvData, { header: true, preview: 100 });
    const headers = parsed.meta.fields || [];
    const sampleData = parsed.data.slice(0, 10);
    
    let bestMatch: { schema: DatasetSchema; confidence: number } = {
      schema: DATASET_SCHEMAS.generic_campaign,
      confidence: 0
    };
    
    // Analyze headers against known schemas
    for (const [schemaKey, schema] of Object.entries(DATASET_SCHEMAS)) {
      const confidence = this.calculateSchemaConfidence(headers, schema);
      if (confidence > bestMatch.confidence) {
        bestMatch = { schema, confidence };
      }
    }
    
    // Generate field mappings
    const mappingRecommendations = this.generateFieldMappings(headers, bestMatch.schema);
    
    // Assess data quality
    const dataQualityAssessment = this.assessDataQuality(sampleData, headers);
    
    // Recommend analysis templates
    const analysisTemplates = Object.values(ANALYSIS_TEMPLATES)
      .filter(template => template.applicableSchemas.includes(bestMatch.schema.type))
      .map(template => template.id);
    
    return {
      detectedSchema: bestMatch.schema,
      confidence: bestMatch.confidence,
      mappingRecommendations,
      analysisTemplates,
      dataQualityAssessment
    };
  }
  
  private static calculateSchemaConfidence(headers: string[], schema: DatasetSchema): number {
    const normalizedHeaders = headers.map(h => h.toLowerCase().trim());
    const requiredMatches = schema.requiredFields.filter(field => 
      this.findFieldMatch(normalizedHeaders, field)
    ).length;
    const optionalMatches = schema.optionalFields.filter(field => 
      this.findFieldMatch(normalizedHeaders, field)
    ).length;
    
    const requiredScore = requiredMatches / schema.requiredFields.length;
    const optionalScore = optionalMatches / Math.max(1, schema.optionalFields.length);
    
    return (requiredScore * 0.8) + (optionalScore * 0.2);
  }
  
  private static findFieldMatch(headers: string[], targetField: string): boolean {
    const patterns = FIELD_MAPPING_PATTERNS[targetField] || [targetField];
    return headers.some(header => 
      patterns.some(pattern => 
        header.includes(pattern) || pattern.includes(header)
      )
    );
  }
  
  private static generateFieldMappings(headers: string[], schema: DatasetSchema): FieldMapping[] {
    const mappings: FieldMapping[] = [];
    const normalizedHeaders = headers.map(h => h.toLowerCase().trim());
    
    [...schema.requiredFields, ...schema.optionalFields].forEach(targetField => {
      const patterns = FIELD_MAPPING_PATTERNS[targetField] || [targetField];
      
      for (const header of headers) {
        const normalizedHeader = header.toLowerCase().trim();
        for (const pattern of patterns) {
          if (normalizedHeader.includes(pattern) || pattern.includes(normalizedHeader)) {
            const confidence = this.calculateMappingConfidence(normalizedHeader, pattern);
            mappings.push({
              sourceField: header,
              targetField,
              confidence,
              dataType: this.inferDataType(targetField),
              transformation: this.getTransformation(targetField)
            });
            break;
          }
        }
      }
    });
    
    return mappings.sort((a, b) => b.confidence - a.confidence);
  }
  
  private static calculateMappingConfidence(header: string, pattern: string): number {
    if (header === pattern) return 1.0;
    if (header.includes(pattern)) return 0.9;
    if (pattern.includes(header)) return 0.8;
    return 0.5;
  }
  
  private static inferDataType(fieldName: string): 'string' | 'number' | 'date' | 'boolean' {
    if (['date', 'time', 'timestamp'].some(d => fieldName.includes(d))) return 'date';
    if (['revenue', 'cost', 'age', 'conversions', 'hour'].some(n => fieldName.includes(n))) return 'number';
    return 'string';
  }
  
  private static getTransformation(fieldName: string): string | undefined {
    if (fieldName === 'date') return 'parseDate';
    if (['revenue', 'cost'].includes(fieldName)) return 'parseFloat';
    if (['conversions', 'age', 'hour'].includes(fieldName)) return 'parseInt';
    return undefined;
  }
  
  private static assessDataQuality(sampleData: any[], headers: string[]): DataQualityReport {
    const fieldQuality: Record<string, number> = {};
    const missingData: Record<string, number> = {};
    const dataTypes: Record<string, string> = {};
    const outliers: string[] = [];
    
    headers.forEach(header => {
      const values = sampleData.map(row => row[header]).filter(v => v !== '' && v != null);
      const totalRows = sampleData.length;
      const validRows = values.length;
      
      fieldQuality[header] = validRows / totalRows;
      missingData[header] = (totalRows - validRows) / totalRows;
      
      // Infer data type from sample
      if (values.every(v => !isNaN(parseFloat(v)))) {
        dataTypes[header] = 'number';
      } else if (values.some(v => /^\d{4}-\d{2}-\d{2}/.test(v))) {
        dataTypes[header] = 'date';
      } else {
        dataTypes[header] = 'string';
      }
    });
    
    const overallScore = Object.values(fieldQuality).reduce((sum, score) => sum + score, 0) / headers.length;
    
    const recommendations: string[] = [];
    if (overallScore < 0.8) recommendations.push('Consider data cleaning to improve completeness');
    if (Object.values(missingData).some(missing => missing > 0.3)) {
      recommendations.push('Some fields have significant missing data - consider imputation strategies');
    }
    
    return {
      overallScore,
      fieldQuality,
      missingData,
      dataTypes,
      outliers,
      recommendations
    };
  }
  
  static processFlexibleDataset(
    csvData: string, 
    schemaDetection: SchemaDetectionResult,
    userMappings?: Record<string, string>
  ): any[] {
    const parsed = Papa.parse(csvData, { header: true, skipEmptyLines: true });
    const data = parsed.data as any[];
    
    // Apply field mappings
    const finalMappings = userMappings || {};
    schemaDetection.mappingRecommendations.forEach(mapping => {
      if (!finalMappings[mapping.targetField] && mapping.confidence > 0.7) {
        finalMappings[mapping.targetField] = mapping.sourceField;
      }
    });
    
    // Transform data according to schema
    return data.map(row => {
      const transformedRow: any = {};
      
      Object.entries(finalMappings).forEach(([targetField, sourceField]) => {
        const value = row[sourceField];
        const mapping = schemaDetection.mappingRecommendations.find(m => 
          m.targetField === targetField && m.sourceField === sourceField
        );
        
        if (mapping?.transformation) {
          transformedRow[targetField] = this.applyTransformation(value, mapping.transformation);
        } else {
          transformedRow[targetField] = value;
        }
      });
      
      // Calculate derived fields
      schemaDetection.detectedSchema.kpiCalculations.forEach(kpi => {
        try {
          transformedRow[kpi.name.toLowerCase().replace(' ', '_')] = this.calculateKPI(
            transformedRow, 
            kpi.formula
          );
        } catch (error) {
          // Skip KPI calculation if dependencies are missing
        }
      });
      
      return transformedRow;
    });
  }
  
  private static applyTransformation(value: any, transformation: string): any {
    if (!value || value === '') return null;
    
    switch (transformation) {
      case 'parseDate':
        return new Date(value);
      case 'parseFloat':
        return parseFloat(value);
      case 'parseInt':
        return parseInt(value);
      default:
        return value;
    }
  }
  
  private static calculateKPI(row: any, formula: string): number | null {
    try {
      // Simple formula evaluation for basic KPIs
      const expr = formula
        .replace(/revenue/g, `(${row.revenue || 0})`)
        .replace(/conversions/g, `(${row.conversions || 1})`)
        .replace(/cost/g, `(${row.cost || 0})`)
        .replace(/impressions/g, `(${row.impressions || 1})`)
        .replace(/clicks/g, `(${row.clicks || 0})`)
        .replace(/orders/g, `(${row.orders || 1})`)
        .replace(/leads/g, `(${row.leads || 1})`);
      
      return eval(expr);
    } catch (error) {
      return null;
    }
  }
  
  static getAnalysisTemplate(templateId: string): AnalysisTemplate | null {
    return ANALYSIS_TEMPLATES[templateId] || null;
  }
  
  static getApplicableTemplates(schemaType: string): AnalysisTemplate[] {
    return Object.values(ANALYSIS_TEMPLATES).filter(template => 
      template.applicableSchemas.includes(schemaType)
    );
  }
}
