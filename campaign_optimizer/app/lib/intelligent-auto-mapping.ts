
// Intelligent Auto-Mapping Engine
// Implements the exact field patterns and validation from user's schema specification

interface FieldPattern {
  patterns: string[];
  validation?: (x: any[]) => boolean;
  description: string;
  validValues?: string[];
  dateFormats?: string[];
  salesforceIntegration?: boolean;
  mutexWith?: string;
  defaultValue?: any;
  verticalSpecific?: boolean;
  vertical?: string;
  derivedBuckets?: string[];
  enrichment?: string[];
  categorization?: string[];
  processing?: string[];
  type?: string;
  maxAllowed?: number;
  autoCategoriztion?: boolean;
}

interface UserSchema {
  required_fields: Record<string, FieldPattern>;
  volume_transaction_fields: Record<string, FieldPattern>;
  conversion_fields: Record<string, FieldPattern>;
  analytical_dimensions: Record<string, FieldPattern>;
  custom_fields: Record<string, FieldPattern>;
}

export interface AutoMappingResult {
  targetField: string;
  confidence: number;
  matchType: 'exact' | 'pattern' | 'fuzzy';
  matchedPattern?: string;
  reasoning: string;
  category: string;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  requiredFieldsMapped: string[];
  missingRequiredFields: string[];
}

export class IntelligentAutoMapper {
  private schema: UserSchema;

  constructor() {
    // Implement the exact schema from the user's specification
    this.schema = {
      required_fields: {
        date: {
          patterns: ["date", "date_et", "date_platform", "timestamp", "campaign_date", "created_date"],
          validation: (x: any[]) => x.some(val => val && !isNaN(Date.parse(val.toString()))),
          dateFormats: ["%Y-%m-%d", "%m/%d/%Y", "%Y/%m/%d", "%d-%m-%Y", "%Y-%m-%d %H:%M:%S"],
          description: "Transaction date - critical for temporal analysis"
        },
        revenue: {
          patterns: ["revenue", "cost", "spend", "payout", "amount", "price", "total_cost"],
          validation: (x: any[]) => x.some(val => val != null && !isNaN(parseFloat(val.toString())) && parseFloat(val.toString()) >= 0),
          description: "Partner's cost (your revenue) per transaction"
        },
        partner_name: {
          patterns: ["carrier_name", "salesforce_account_name", "partner_name", "partner", "account_name", "account"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          salesforceIntegration: true,
          description: "Partner identifier for segregation and analysis (prioritizes carrier_name or salesforce_account_name)"
        },
        vertical: {
          patterns: ["vertical", "product", "line_of_business", "lob", "product_type"],
          validValues: ["Medicare", "Health", "Life Insurance", "Home Insurance", "Auto Insurance"],
          validation: (x: any[]) => x.some(val => val != null && ["Medicare", "Health", "Life Insurance", "Home Insurance", "Auto Insurance"].includes(val.toString())),
          description: "Business vertical for vertical-specific analysis"
        },
        transaction_type: {
          patterns: ["transaction_type", "type", "product_type", "trans_type"],
          validValues: ["Lead", "Call", "Click", "Redirect"],
          validation: (x: any[]) => x.some(val => val != null && ["Lead", "Call", "Click", "Redirect"].includes(val.toString())),
          description: "Type of transaction for type-specific metrics"
        }
      },
      volume_transaction_fields: {
        volume: {
          patterns: ["volume", "count", "leads_count", "impressions", "clicks", "traffic"],
          defaultValue: 1,
          mutexWith: "transaction_id",
          validation: (x: any[]) => x.some(val => val != null && !isNaN(parseFloat(val.toString())) && parseFloat(val.toString()) > 0),
          description: "Number of transactions when no unique ID available"
        },
        transaction_id: {
          patterns: ["transaction_id", "phone_number", "ip_address", "email", "click_id", 
                    "trusted_form_id", "jornaya_id", "user_id", "session_id", "lead_id", 
                    "call_id", "unique_id", "impression_id"],
          mutexWith: "volume",
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          description: "Unique identifier per transaction"
        }
      },
      conversion_fields: {
        sale: {
          patterns: ["sale", "sales", "dispo_sale", "disposition_sale", "conversions", "converted", "sold", "final_sale", "closed_sale", "transactions"],
          validation: (x: any[]) => x.some(val => val != null && !isNaN(parseFloat(val.toString())) && parseFloat(val.toString()) >= 0),
          description: "Sales/conversions - the primary success metric"
        }
      },
      analytical_dimensions: {
        // Temporal Dimensions
        hour: {
          patterns: ["hour", "hour_of_day", "time_hour", "hour_et", "hour_utc"],
          validation: (x: any[]) => x.some(val => val != null && !isNaN(parseFloat(val.toString())) && parseFloat(val.toString()) >= 0 && parseFloat(val.toString()) <= 23),
          derivedBuckets: ["business_hours", "peak_hours", "time_of_day", "operational_hours"],
          description: "Hour of day for temporal analysis"
        },
        weekday: {
          patterns: ["weekday", "day_of_week", "dow", "day_name"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          derivedBuckets: ["weekday_weekend", "business_days", "high_performance_days"],
          description: "Day of week for temporal patterns"
        },
        year_month: {
          patterns: ["year_month", "ym", "month_year", "year-month", "yearmonth"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          derivedBuckets: ["quarter", "season", "fiscal_period"],
          description: "Year-month combination for monthly trend analysis"
        },
        year_week: {
          patterns: ["year_week", "yw", "week_year", "year-week", "yearweek"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          derivedBuckets: ["month_week", "quarter_week"],
          description: "Year-week combination for weekly trend analysis"
        },
        
        // Geographic Dimensions
        state: {
          patterns: ["state", "state_code", "location_state", "geo_state", "us_state"],
          validation: (x: any[]) => x.some(val => val != null && (val.toString().length === 2 || val.toString().length > 2)),
          enrichment: ["region", "timezone", "market_maturity"],
          description: "Geographic state/region identifier"
        },
        zip_code: {
          patterns: ["zip", "zip_code", "postal_code", "zipcode"],
          validation: (x: any[]) => x.some(val => val != null && /^\d{5}(-\d{4})?$/.test(val.toString())),
          enrichment: ["income_level", "urban_rural", "demographic_profile"],
          description: "ZIP/postal code for geographic analysis"
        },
        
        // Traffic Source Dimensions
        channel: {
          patterns: ["channel", "traffic_channel", "source_channel", "media_channel"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          categorization: ["paid", "organic", "direct", "social", "email"],
          description: "Traffic channel or source"
        },
        placement: {
          patterns: ["placement", "ad_placement", "position", "slot"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          description: "Ad placement or position"
        },
        media_type: {
          patterns: ["media_type", "media", "traffic_type", "source_type"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          description: "Media or traffic type classification"
        },
        advertisingSource: {
          patterns: ["advertising_source", "ad_source", "source", "traffic_source"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          description: "Advertising source or traffic origin"
        },
        ad_source: {
          patterns: ["ad_source", "ads_source", "advertisement_source", "advert_source"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          description: "Specific advertising source platform"
        },
        traffic_type: {
          patterns: ["traffic_type", "traffic_source_type", "source_type", "visitor_type"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          categorization: ["organic", "paid", "direct", "referral", "social"],
          description: "Type of traffic source"
        },
        sub_id: {
          patterns: ["sub_id", "subid", "affiliate_id", "aff_sub", "source_id", "publisher_id"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          description: "Sub-affiliate or publisher identifier"
        },
        
        // Campaign Dimensions
        marketingAngle: {
          patterns: ["marketing_angle", "angle", "message_type", "creative_angle", "ad_angle"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          categorization: ["benefit_focused", "urgency", "educational", "testimonial"],
          description: "Marketing message angle or creative type"
        },
        partnerCampaign: {
          patterns: ["partner_campaigns", "campaign", "campaign_name", "campaign_id", "partner_campaign"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          description: "Partner campaign identifier"
        },
        keyword: {
          patterns: ["keyword", "search_term", "query", "search_query", "kw"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          processing: ["lowercase", "stemming", "categorization"],
          description: "Search keyword or query term"
        },
        keywordBucketGrouping: {
          patterns: ["keyword_bucket_grouping", "keyword_group", "keyword_category", "kw_group"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          description: "Keyword category or grouping"
        },
        marketing_campaign_id: {
          patterns: ["marketing_campaign_id", "campaign_id", "mcid", "marketing_id", "promo_id"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          description: "Marketing campaign identifier"
        },
        
        // Demographic Dimensions
        age: {
          patterns: ["age", "customer_age", "lead_age"],
          validation: (x: any[]) => x.some(val => val != null && !isNaN(parseFloat(val.toString())) && parseFloat(val.toString()) >= 0 && parseFloat(val.toString()) <= 120),
          derivedBuckets: ["age_group", "generation"],
          description: "Customer age for demographic analysis"
        },
        age_group: {
          patterns: ["age_group", "age_range", "age_bracket", "demographic_group"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          derivedBuckets: ["generation", "life_stage"],
          description: "Age group or demographic bracket"
        },
        household_income: {
          patterns: ["household_income", "income", "hh_income", "annual_income"],
          validation: (x: any[]) => x.some(val => val != null && !isNaN(parseFloat(val.toString()))),
          derivedBuckets: ["income_bracket", "affluence_score"],
          description: "Household income level"
        },
        household_size: {
          patterns: ["household_size", "hh_size", "family_size", "household_members"],
          validation: (x: any[]) => x.some(val => val != null && !isNaN(parseFloat(val.toString())) && parseFloat(val.toString()) > 0),
          derivedBuckets: ["family_type", "household_category"],
          description: "Number of people in household"
        },
        
        // Device & Technology
        device_type: {
          patterns: ["device_type", "device", "platform", "user_agent_device"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          categorization: ["mobile", "desktop", "tablet", "other"],
          description: "Device type or platform"
        },
        ip_address: {
          patterns: ["ip_address", "ip", "client_ip", "user_ip"],
          validation: (x: any[]) => x.some(val => val != null && /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(val.toString())),
          enrichment: ["geolocation", "isp", "connection_type"],
          description: "IP address for geolocation analysis"
        },
        
        // Insurance-Specific Dimensions
        requested_life_insurance_amount: {
          patterns: ["requested_life_insurance_amount", "life_insurance_amount", "insurance_amount", "coverage_amount", "policy_amount"],
          validation: (x: any[]) => x.some(val => val != null && !isNaN(parseFloat(val.toString())) && parseFloat(val.toString()) > 0),
          derivedBuckets: ["coverage_tier", "amount_range"],
          verticalSpecific: true,
          vertical: "Life Insurance",
          description: "Requested life insurance coverage amount"
        },
        coverage_type: {
          patterns: ["coverage_type", "insurance_type", "policy_type", "plan_type"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          categorization: ["term", "whole", "universal", "variable"],
          verticalSpecific: true,
          vertical: "Life Insurance",
          description: "Type of insurance coverage"
        },
        
        // Transaction Details
        transaction_sub_type: {
          patterns: ["transaction_sub_type", "sub_type", "transaction_category", "trans_sub_type"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          description: "Sub-type or category of transaction"
        },
        
        // Business Vertical Dimensions
        origin_vertical: {
          patterns: ["origin_vertical", "source_vertical", "original_vertical", "origin_lob"],
          validation: (x: any[]) => x.some(val => val != null && val.toString().trim() !== ''),
          categorization: ["Medicare", "Health", "Life Insurance", "Home Insurance", "Auto Insurance"],
          description: "Original business vertical or line of business"
        }
      },
      custom_fields: {
        dimension: {
          type: "any",
          maxAllowed: 20,
          validation: (x: any[]) => true,
          autoCategoriztion: true,
          patterns: [],
          description: "Custom dimension field"
        },
        measure: {
          type: "numeric",
          maxAllowed: 10,
          validation: (x: any[]) => x.some(val => val != null && !isNaN(parseFloat(val.toString()))),
          patterns: [],
          description: "Custom numeric measure"
        },
        date_custom: {
          type: "date",
          maxAllowed: 5,
          validation: (x: any[]) => x.some(val => val != null && !isNaN(Date.parse(val.toString()))),
          patterns: [],
          description: "Custom date field"
        }
      }
    };
  }

  /**
   * Auto-map CSV columns to target fields using intelligent pattern matching
   */
  public autoMapFields(csvColumns: string[], sampleData: Record<string, any>[]): Record<string, AutoMappingResult> {
    const mappings: Record<string, AutoMappingResult> = {};
    const usedTargetFields = new Set<string>();

    // Process CSV columns in order of priority (required fields first)
    const sortedColumns = this.prioritizeColumns(csvColumns, sampleData);

    for (const csvColumn of sortedColumns) {
      const result = this.findBestMatch(csvColumn, sampleData, usedTargetFields);
      if (result && result.confidence > 0.3) { // Only auto-map if confidence is reasonable
        mappings[csvColumn] = result;
        usedTargetFields.add(result.targetField);
      } else {
        // Default to skip if no good match
        mappings[csvColumn] = {
          targetField: 'skip',
          confidence: 0,
          matchType: 'exact',
          reasoning: 'No suitable mapping found - column will be skipped',
          category: 'Unmapped'
        };
      }
    }

    return mappings;
  }

  /**
   * Find the best target field match for a CSV column
   */
  private findBestMatch(csvColumn: string, sampleData: Record<string, any>[], usedTargetFields: Set<string>): AutoMappingResult | null {
    let bestMatch: AutoMappingResult | null = null;
    let bestConfidence = 0;

    // Get sample values for validation
    const sampleValues = sampleData.slice(0, 100).map(row => row[csvColumn]).filter(v => v != null);

    // Check all field categories
    const allFields = {
      ...this.schema.required_fields,
      ...this.schema.volume_transaction_fields,
      ...this.schema.conversion_fields,
      ...this.schema.analytical_dimensions
    };

    for (const [targetField, config] of Object.entries(allFields)) {
      // Skip if field already mapped (enforce one-to-one mapping)
      if (usedTargetFields.has(targetField)) continue;

      // Check mutual exclusivity rules
      if (config.mutexWith && usedTargetFields.has(config.mutexWith)) continue;

      const confidence = this.calculateConfidence(csvColumn, targetField, config, sampleValues);
      
      if (confidence > bestConfidence) {
        bestConfidence = confidence;
        const matchType = this.getMatchType(csvColumn, config);
        const matchedPattern = this.getMatchedPattern(csvColumn, config);
        
        bestMatch = {
          targetField,
          confidence,
          matchType,
          matchedPattern,
          reasoning: this.getMatchReasoning(csvColumn, targetField, config, confidence, matchType),
          category: this.getFieldCategory(targetField)
        };
      }
    }

    return bestMatch;
  }

  /**
   * Calculate confidence score for mapping a CSV column to a target field
   */
  private calculateConfidence(csvColumn: string, targetField: string, config: FieldPattern, sampleValues: any[]): number {
    let confidence = 0;
    const normalizedColumn = csvColumn.toLowerCase().trim();

    // Exact pattern match (highest confidence)
    for (const pattern of config.patterns) {
      const normalizedPattern = pattern.toLowerCase().trim();
      if (normalizedColumn === normalizedPattern) {
        confidence = Math.max(confidence, 0.95);
        break;
      }
    }

    // Partial pattern match
    if (confidence < 0.95) {
      for (const pattern of config.patterns) {
        const normalizedPattern = pattern.toLowerCase().trim();
        if (normalizedColumn.includes(normalizedPattern) || normalizedPattern.includes(normalizedColumn)) {
          confidence = Math.max(confidence, 0.8);
        }
      }
    }

    // Fuzzy pattern match (edit distance)
    if (confidence < 0.8) {
      for (const pattern of config.patterns) {
        const similarity = this.calculateSimilarity(normalizedColumn, pattern.toLowerCase());
        if (similarity > 0.7) {
          confidence = Math.max(confidence, similarity * 0.7);
        }
      }
    }

    // Data validation bonus
    if (confidence > 0 && config.validation && sampleValues.length > 0) {
      try {
        const isValid = config.validation(sampleValues);
        if (isValid) {
          confidence = Math.min(confidence + 0.1, 1.0);
        } else {
          confidence = Math.max(confidence - 0.2, 0);
        }
      } catch (error) {
        // Validation failed, reduce confidence
        confidence = Math.max(confidence - 0.1, 0);
      }
    }

    return confidence;
  }

  /**
   * Calculate string similarity using Levenshtein distance
   */
  private calculateSimilarity(str1: string, str2: string): number {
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
    
    const distance = matrix[str2.length][str1.length];
    const maxLength = Math.max(str1.length, str2.length);
    return maxLength === 0 ? 1 : (maxLength - distance) / maxLength;
  }

  /**
   * Determine match type based on how the column matched
   */
  private getMatchType(csvColumn: string, config: FieldPattern): 'exact' | 'pattern' | 'fuzzy' {
    const normalizedColumn = csvColumn.toLowerCase().trim();
    
    for (const pattern of config.patterns) {
      if (normalizedColumn === pattern.toLowerCase().trim()) {
        return 'exact';
      }
    }
    
    for (const pattern of config.patterns) {
      const normalizedPattern = pattern.toLowerCase().trim();
      if (normalizedColumn.includes(normalizedPattern) || normalizedPattern.includes(normalizedColumn)) {
        return 'pattern';
      }
    }
    
    return 'fuzzy';
  }

  /**
   * Get the specific pattern that matched
   */
  private getMatchedPattern(csvColumn: string, config: FieldPattern): string | undefined {
    const normalizedColumn = csvColumn.toLowerCase().trim();
    
    for (const pattern of config.patterns) {
      const normalizedPattern = pattern.toLowerCase().trim();
      if (normalizedColumn === normalizedPattern || 
          normalizedColumn.includes(normalizedPattern) || 
          normalizedPattern.includes(normalizedColumn)) {
        return pattern;
      }
    }
    
    return undefined;
  }

  /**
   * Generate human-readable reasoning for the mapping
   */
  private getMatchReasoning(csvColumn: string, targetField: string, config: FieldPattern, confidence: number, matchType: string): string {
    const confidenceText = confidence > 0.9 ? 'High' : confidence > 0.7 ? 'Medium' : 'Low';
    
    if (matchType === 'exact') {
      return `${confidenceText} confidence: Exact match with expected pattern for ${targetField}`;
    } else if (matchType === 'pattern') {
      return `${confidenceText} confidence: Partial pattern match for ${targetField}`;
    } else {
      return `${confidenceText} confidence: Fuzzy match with ${targetField} pattern`;
    }
  }

  /**
   * Get the category of a target field
   */
  private getFieldCategory(targetField: string): string {
    if (this.schema.required_fields[targetField]) return 'Required Fields';
    if (this.schema.volume_transaction_fields[targetField]) return 'Volume/Transaction Fields';
    if (this.schema.conversion_fields[targetField]) return 'Conversion Fields';
    if (this.schema.analytical_dimensions[targetField]) return 'Analytical Dimensions';
    return 'Custom Fields';
  }

  /**
   * Prioritize columns for mapping (required fields first)
   */
  private prioritizeColumns(csvColumns: string[], sampleData: Record<string, any>[]): string[] {
    const priorityOrder: string[] = [];
    const remaining = [...csvColumns];

    // First, handle columns that likely map to required fields
    const requiredPatterns = Object.values(this.schema.required_fields).flatMap(f => f.patterns);
    
    for (const pattern of requiredPatterns) {
      const matchingColumns = remaining.filter(col => 
        col.toLowerCase().includes(pattern.toLowerCase()) || 
        pattern.toLowerCase().includes(col.toLowerCase())
      );
      priorityOrder.push(...matchingColumns);
      matchingColumns.forEach(col => {
        const index = remaining.indexOf(col);
        if (index > -1) remaining.splice(index, 1);
      });
    }

    // Add remaining columns
    priorityOrder.push(...remaining);

    return priorityOrder;
  }

  /**
   * Validate that all required fields are mapped
   */
  public validateMapping(mappings: Record<string, AutoMappingResult>): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const requiredFieldsMapped: string[] = [];
    const missingRequiredFields: string[] = [];

    // Check required fields
    const mappedTargetFields = Object.values(mappings)
      .filter(m => m.targetField !== 'skip')
      .map(m => m.targetField);

    for (const requiredField of Object.keys(this.schema.required_fields)) {
      if (mappedTargetFields.includes(requiredField)) {
        requiredFieldsMapped.push(requiredField);
      } else {
        missingRequiredFields.push(requiredField);
        errors.push(`Required field '${requiredField}' is not mapped`);
      }
    }

    // Check mutual exclusivity
    const volumeMapped = mappedTargetFields.includes('volume');
    const transactionIdMapped = mappedTargetFields.some(field => 
      this.schema.volume_transaction_fields.transaction_id?.patterns.includes(field) || 
      field === 'transaction_id'
    );

    if (volumeMapped && transactionIdMapped) {
      errors.push('Volume and Transaction ID fields are mutually exclusive - map either volume OR transaction identifiers, not both');
    }

    if (!volumeMapped && !transactionIdMapped) {
      warnings.push('Neither volume nor transaction ID is mapped - consider mapping one for proper analysis');
    }

    // Check for conversion fields
    const conversionsMapped = Object.keys(this.schema.conversion_fields).some(field => 
      mappedTargetFields.includes(field)
    );
    
    if (!conversionsMapped) {
      warnings.push('No conversion fields mapped - consider mapping sales/conversions for performance analysis');
    }

    const isValid = errors.length === 0;

    return {
      isValid,
      errors,
      warnings,
      requiredFieldsMapped,
      missingRequiredFields
    };
  }

  /**
   * Get all available target fields organized by category
   */
  public getAvailableTargetFields(): Record<string, string[]> {
    return {
      'Required Fields': Object.keys(this.schema.required_fields),
      'Volume/Transaction Fields': Object.keys(this.schema.volume_transaction_fields),
      'Conversion Fields': Object.keys(this.schema.conversion_fields),
      'Analytical Dimensions': Object.keys(this.schema.analytical_dimensions),
      'Custom Fields': Object.keys(this.schema.custom_fields)
    };
  }

  /**
   * Get field description for UI display
   */
  public getFieldDescription(targetField: string): string {
    const allFields = {
      ...this.schema.required_fields,
      ...this.schema.volume_transaction_fields,
      ...this.schema.conversion_fields,
      ...this.schema.analytical_dimensions,
      ...this.schema.custom_fields
    };

    return allFields[targetField]?.description || 'Custom field';
  }

  /**
   * Get patterns for a target field
   */
  public getFieldPatterns(targetField: string): string[] {
    const allFields = {
      ...this.schema.required_fields,
      ...this.schema.volume_transaction_fields,
      ...this.schema.conversion_fields,
      ...this.schema.analytical_dimensions,
      ...this.schema.custom_fields
    };

    return allFields[targetField]?.patterns || [];
  }
}

// Export singleton instance
export const intelligentAutoMapper = new IntelligentAutoMapper();
