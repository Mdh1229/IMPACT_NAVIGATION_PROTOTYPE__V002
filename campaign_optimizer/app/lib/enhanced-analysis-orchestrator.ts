
// Enhanced Analysis Orchestrator - Enterprise-Level Analytics Engine
import { CampaignData, SegmentAnalysis, AnalysisConfig } from './types';
import { 
  tTest, 
  chiSquareTest, 
  oneWayANOVA, 
  pearsonCorrelation, 
  linearRegression,
  bayesianABTest 
} from './advanced-statistical-analysis';

// ===== ENHANCED METRICS CALCULATION WITH ZERO-SALES HANDLING =====

export interface EnhancedMetrics {
  // Core metrics
  totalRevenue: number;
  totalVolume: number;
  totalSales: number;
  currentCpa: number;
  currentAvgBid: number;
  conversionRate: number;
  
  // Advanced metrics
  roas: number; // Return on ad spend
  costPerClick: number;
  salesEfficiency: number;
  
  // Statistical measures
  confidenceInterval: { lower: number; upper: number };
  marginOfError: number;
  sampleSizeAdequacy: boolean;
  statisticalPower: number;
  
  // Risk metrics
  volatility: number;
  outlierCount: number;
  dataQualityScore: number;
}

/**
 * Enhanced metrics calculation with proper zero-sales handling
 */
export function calculateEnhancedMetrics(
  data: CampaignData[],
  targetCpa: number,
  confidenceLevel: number = 0.95
): EnhancedMetrics {
  if (!data?.length) {
    return {
      totalRevenue: 0,
      totalVolume: 0,
      totalSales: 0,
      currentCpa: 0,
      currentAvgBid: 0,
      conversionRate: 0,
      roas: 0,
      costPerClick: 0,
      salesEfficiency: 0,
      confidenceInterval: { lower: 0, upper: 0 },
      marginOfError: 0,
      sampleSizeAdequacy: false,
      statisticalPower: 0,
      volatility: 0,
      outlierCount: 0,
      dataQualityScore: 0
    };
  }

  const totalRevenue = data.reduce((sum, row) => sum + (row.revenue || 0), 0);
  const totalVolume = data.reduce((sum, row) => sum + (row.volume || 0), 0);
  const totalSales = data.reduce((sum, row) => sum + (row.salesConversions || 0), 0);

  // CRITICAL: Proper CPA calculation with zero-sales handling
  // When no sales in segment, CPA = total spend (not infinity)
  const currentCpa = totalSales > 0 ? totalRevenue / totalSales : totalRevenue;
  
  const currentAvgBid = totalVolume > 0 ? totalRevenue / totalVolume : 0;
  const conversionRate = totalVolume > 0 ? (totalSales / totalVolume) * 100 : 0;
  
  // Advanced metrics
  const roas = totalRevenue > 0 ? (totalSales * targetCpa) / totalRevenue : 0;
  const costPerClick = totalVolume > 0 ? totalRevenue / totalVolume : 0;
  const salesEfficiency = totalRevenue > 0 ? totalSales / totalRevenue : 0;
  
  // Statistical measures
  const cpaValues = data.map(row => 
    row.salesConversions > 0 ? row.revenue / row.salesConversions : row.revenue
  ).filter(val => val > 0);
  
  const { confidenceInterval, marginOfError } = calculateConfidenceInterval(
    cpaValues, confidenceLevel
  );
  
  const sampleSizeAdequacy = data.length >= calculateMinimumSampleSize(0.05, 0.8, 0.2);
  const statisticalPower = calculateStatisticalPower(data.length, 0.05, 0.2);
  
  // Risk metrics
  const volatility = calculateVolatility(cpaValues);
  const outlierCount = detectOutliers(cpaValues).length;
  const dataQualityScore = calculateDataQualityScore(data);
  
  return {
    totalRevenue,
    totalVolume,
    totalSales,
    currentCpa,
    currentAvgBid,
    conversionRate,
    roas,
    costPerClick,
    salesEfficiency,
    confidenceInterval,
    marginOfError,
    sampleSizeAdequacy,
    statisticalPower,
    volatility,
    outlierCount,
    dataQualityScore
  };
}

// ===== ADVANCED STATISTICAL CALCULATIONS =====

function calculateConfidenceInterval(
  values: number[], 
  confidenceLevel: number
): { confidenceInterval: { lower: number; upper: number }; marginOfError: number } {
  if (values.length < 2) {
    return {
      confidenceInterval: { lower: 0, upper: 0 },
      marginOfError: 0
    };
  }
  
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (values.length - 1);
  const standardError = Math.sqrt(variance / values.length);
  
  // T-critical value (simplified for common confidence levels)
  let tCritical = 1.96; // 95% confidence
  if (confidenceLevel === 0.99) tCritical = 2.576;
  else if (confidenceLevel === 0.90) tCritical = 1.645;
  
  const marginOfError = tCritical * standardError;
  const confidenceInterval = {
    lower: mean - marginOfError,
    upper: mean + marginOfError
  };
  
  return { confidenceInterval, marginOfError };
}

function calculateMinimumSampleSize(alpha: number, power: number, effectSize: number): number {
  // Simplified sample size calculation
  const zAlpha = alpha === 0.05 ? 1.96 : alpha === 0.01 ? 2.576 : 1.645;
  const zBeta = power === 0.8 ? 0.84 : power === 0.9 ? 1.28 : 0.84;
  
  return Math.ceil(2 * Math.pow((zAlpha + zBeta) / effectSize, 2));
}

function calculateStatisticalPower(sampleSize: number, alpha: number, effectSize: number): number {
  const zAlpha = alpha === 0.05 ? 1.96 : alpha === 0.01 ? 2.576 : 1.645;
  const zEffect = effectSize * Math.sqrt(sampleSize / 2);
  const zBeta = zEffect - zAlpha;
  
  // Convert to power (simplified)
  if (zBeta > 1.28) return 0.9;
  if (zBeta > 0.84) return 0.8;
  if (zBeta > 0.52) return 0.7;
  return 0.5;
}

function calculateVolatility(values: number[]): number {
  if (values.length < 2) return 0;
  
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  
  return mean > 0 ? Math.sqrt(variance) / mean : 0; // Coefficient of variation
}

function detectOutliers(values: number[]): number[] {
  if (values.length < 4) return [];
  
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  
  return values.filter(val => val < lowerBound || val > upperBound);
}

function calculateDataQualityScore(data: CampaignData[]): number {
  if (!data?.length) return 0;
  
  let score = 100;
  const totalFields = 10; // Number of key fields to check
  let nullFields = 0;
  
  data.forEach(row => {
    // Check for null/missing key fields
    if (!row.date) nullFields++;
    if (!row.revenue && row.revenue !== 0) nullFields++;
    if (!row.salesConversions && row.salesConversions !== 0) nullFields++;
    if (!row.volume && row.volume !== 0) nullFields++;
  });
  
  const nullRate = nullFields / (data.length * totalFields);
  score -= nullRate * 50; // Penalize missing data
  
  // Check for data consistency
  const hasNegativeRevenue = data.some(row => (row.revenue || 0) < 0);
  const hasNegativeVolume = data.some(row => (row.volume || 0) < 0);
  const hasNegativeSales = data.some(row => (row.salesConversions || 0) < 0);
  
  if (hasNegativeRevenue || hasNegativeVolume || hasNegativeSales) {
    score -= 25; // Penalize invalid data
  }
  
  return Math.max(0, Math.min(100, score));
}

// ===== GOAL-SEEKING OPTIMIZATION ENGINE =====

export interface OptimizationScenario {
  scenarioName: string;
  targetCpa: number;
  budgetConstraint?: number;
  volumeTarget?: number;
  expectedResults: {
    requiredBidAdjustment: number;
    expectedVolume: number;
    expectedConversions: number;
    expectedSpend: number;
    probabilityOfSuccess: number;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  };
}

/**
 * Goal-seeking optimization with scenario modeling
 */
export function goalSeekingOptimization(
  data: CampaignData[],
  targetCpa: number,
  scenarios: Array<{ budgetChange?: number; volumeChange?: number; cpaTarget?: number }>
): OptimizationScenario[] {
  const currentMetrics = calculateEnhancedMetrics(data, targetCpa);
  
  return scenarios.map((scenario, index) => {
    const scenarioTargetCpa = scenario.cpaTarget || targetCpa;
    const budgetMultiplier = 1 + (scenario.budgetChange || 0) / 100;
    const volumeMultiplier = 1 + (scenario.volumeChange || 0) / 100;
    
    // Calculate required bid adjustment
    const requiredBidAdjustment = currentMetrics.currentCpa > 0 
      ? ((scenarioTargetCpa - currentMetrics.currentCpa) / currentMetrics.currentCpa) * 100
      : -50; // Default reduction for zero-sales scenarios
    
    // Project results
    const expectedVolume = currentMetrics.totalVolume * volumeMultiplier * budgetMultiplier;
    const expectedSpend = currentMetrics.totalRevenue * budgetMultiplier;
    const expectedConversions = expectedSpend / scenarioTargetCpa;
    
    // Calculate probability of success using statistical models
    const probabilityOfSuccess = calculateSuccessProbability(
      currentMetrics, scenarioTargetCpa, Math.abs(requiredBidAdjustment)
    );
    
    // Assess risk level
    const riskLevel = assessRiskLevel(
      Math.abs(requiredBidAdjustment), 
      currentMetrics.volatility,
      currentMetrics.sampleSizeAdequacy
    );
    
    return {
      scenarioName: `Scenario ${index + 1}`,
      targetCpa: scenarioTargetCpa,
      budgetConstraint: scenario.budgetChange ? expectedSpend : undefined,
      volumeTarget: scenario.volumeChange ? expectedVolume : undefined,
      expectedResults: {
        requiredBidAdjustment,
        expectedVolume,
        expectedConversions,
        expectedSpend,
        probabilityOfSuccess,
        riskLevel
      }
    };
  });
}

function calculateSuccessProbability(
  metrics: EnhancedMetrics, 
  targetCpa: number, 
  bidAdjustmentMagnitude: number
): number {
  let probability = 0.8; // Base probability
  
  // Adjust based on data quality
  probability *= metrics.dataQualityScore / 100;
  
  // Adjust based on sample size adequacy
  if (!metrics.sampleSizeAdequacy) {
    probability *= 0.7;
  }
  
  // Adjust based on bid adjustment magnitude
  if (bidAdjustmentMagnitude > 50) {
    probability *= 0.6;
  } else if (bidAdjustmentMagnitude > 25) {
    probability *= 0.8;
  }
  
  // Adjust based on volatility
  if (metrics.volatility > 0.5) {
    probability *= 0.7;
  }
  
  return Math.max(0.1, Math.min(0.95, probability));
}

function assessRiskLevel(
  bidAdjustmentMagnitude: number, 
  volatility: number, 
  sampleSizeAdequacy: boolean
): 'LOW' | 'MEDIUM' | 'HIGH' {
  let riskScore = 0;
  
  if (bidAdjustmentMagnitude > 50) riskScore += 3;
  else if (bidAdjustmentMagnitude > 25) riskScore += 2;
  else riskScore += 1;
  
  if (volatility > 0.5) riskScore += 2;
  else if (volatility > 0.3) riskScore += 1;
  
  if (!sampleSizeAdequacy) riskScore += 2;
  
  if (riskScore >= 5) return 'HIGH';
  if (riskScore >= 3) return 'MEDIUM';
  return 'LOW';
}

// ===== CAUSAL ANALYSIS AND ATTRIBUTION MODELING =====

export interface CausalAnalysisResult {
  dimension: string;
  causalEffect: number;
  pValue: number;
  confidenceInterval: { lower: number; upper: number };
  attributionWeight: number;
  interactionEffects: Array<{
    withDimension: string;
    interactionStrength: number;
    isSignificant: boolean;
  }>;
}

/**
 * Causal analysis using quasi-experimental methods
 */
export function performCausalAnalysis(
  data: CampaignData[],
  targetDimension: keyof CampaignData,
  controlVariables: Array<keyof CampaignData>
): CausalAnalysisResult[] {
  const results: CausalAnalysisResult[] = [];
  
  // Get unique values for the target dimension
  const uniqueValues = [...new Set(
    data.map(row => row[targetDimension])
      .filter(val => val != null)
      .map(val => val!.toString())
  )];
  
  uniqueValues.forEach(value => {
    // Create treatment and control groups
    const treatmentGroup = data.filter(row => row[targetDimension]?.toString() === value);
    const controlGroup = data.filter(row => row[targetDimension]?.toString() !== value);
    
    if (treatmentGroup.length < 10 || controlGroup.length < 10) return;
    
    // Calculate outcome variable (CPA)
    const treatmentOutcomes = treatmentGroup.map(row => 
      row.salesConversions > 0 ? row.revenue / row.salesConversions : row.revenue
    );
    const controlOutcomes = controlGroup.map(row => 
      row.salesConversions > 0 ? row.revenue / row.salesConversions : row.revenue
    );
    
    // Perform t-test for causal effect
    const testResult = tTest(treatmentOutcomes, controlOutcomes);
    
    // Calculate attribution weight (simplified method)
    const treatmentMean = treatmentOutcomes.reduce((sum, val) => sum + val, 0) / treatmentOutcomes.length;
    const controlMean = controlOutcomes.reduce((sum, val) => sum + val, 0) / controlOutcomes.length;
    const totalVariance = treatmentOutcomes.concat(controlOutcomes)
      .reduce((sum, val) => sum + Math.pow(val - (treatmentMean + controlMean) / 2, 2), 0);
    
    const attributionWeight = totalVariance > 0 
      ? Math.abs(treatmentMean - controlMean) / Math.sqrt(totalVariance) 
      : 0;
    
    // Calculate interaction effects with control variables
    const interactionEffects = controlVariables.map(controlVar => {
      const interactionStrength = calculateInteractionEffect(
        data, targetDimension, value, controlVar
      );
      
      return {
        withDimension: controlVar as string,
        interactionStrength,
        isSignificant: Math.abs(interactionStrength) > 0.1
      };
    });
    
    results.push({
      dimension: `${targetDimension as string}:${value}`,
      causalEffect: treatmentMean - controlMean,
      pValue: testResult.pValue,
      confidenceInterval: testResult.confidenceInterval,
      attributionWeight,
      interactionEffects
    });
  });
  
  return results.filter(result => result.pValue <= 0.1); // Only return marginally significant results
}

function calculateInteractionEffect(
  data: CampaignData[],
  primaryDimension: keyof CampaignData,
  primaryValue: string,
  interactionDimension: keyof CampaignData
): number {
  // Simplified interaction calculation
  const interactionValues = [...new Set(
    data.map(row => row[interactionDimension])
      .filter(val => val != null)
      .map(val => val!.toString())
  )].slice(0, 5); // Limit to top 5 values for performance
  
  const effects: number[] = [];
  
  interactionValues.forEach(intValue => {
    const group1 = data.filter(row => 
      row[primaryDimension]?.toString() === primaryValue &&
      row[interactionDimension]?.toString() === intValue
    );
    const group2 = data.filter(row => 
      row[primaryDimension]?.toString() !== primaryValue &&
      row[interactionDimension]?.toString() === intValue
    );
    
    if (group1.length > 5 && group2.length > 5) {
      const mean1 = group1.reduce((sum, row) => 
        sum + (row.salesConversions > 0 ? row.revenue / row.salesConversions : row.revenue), 0
      ) / group1.length;
      
      const mean2 = group2.reduce((sum, row) => 
        sum + (row.salesConversions > 0 ? row.revenue / row.salesConversions : row.revenue), 0
      ) / group2.length;
      
      effects.push(mean1 - mean2);
    }
  });
  
  // Return average interaction effect
  return effects.length > 0 
    ? effects.reduce((sum, effect) => sum + effect, 0) / effects.length 
    : 0;
}

// ===== TIME SERIES ANALYSIS AND FORECASTING =====

export interface TimeSeriesForecast {
  date: Date;
  predicted: number;
  confidenceLower: number;
  confidenceUpper: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}

/**
 * Time series analysis with trend detection and forecasting
 */
export function timeSeriesAnalysis(
  data: CampaignData[],
  forecastPeriods: number = 7
): {
  trend: { slope: number; isSignificant: boolean; pValue: number };
  seasonality: { hasSeasonality: boolean; period: number };
  forecast: TimeSeriesForecast[];
  qualityMetrics: { mape: number; rmse: number; r2: number };
} {
  // Aggregate data by date
  const dailyData = new Map<string, { revenue: number; sales: number; volume: number }>();
  
  data.forEach(row => {
    const dateKey = row.date.toISOString().split('T')[0];
    const existing = dailyData.get(dateKey) || { revenue: 0, sales: 0, volume: 0 };
    dailyData.set(dateKey, {
      revenue: existing.revenue + row.revenue,
      sales: existing.sales + row.salesConversions,
      volume: existing.volume + (row.volume || 0)
    });
  });
  
  // Convert to time series
  const sortedDates = Array.from(dailyData.keys()).sort();
  const timeIndex = sortedDates.map((_, i) => i);
  const cpaValues = sortedDates.map(date => {
    const dayData = dailyData.get(date)!;
    return dayData.sales > 0 ? dayData.revenue / dayData.sales : dayData.revenue;
  });
  
  // Trend analysis
  const trendResult = linearRegression(timeIndex, cpaValues);
  
  // Seasonality detection (simplified - weekly pattern)
  const hasSeasonality = detectSeasonality(cpaValues, 7);
  
  // Generate forecast
  const forecast: TimeSeriesForecast[] = [];
  const lastDate = new Date(sortedDates[sortedDates.length - 1]);
  
  for (let i = 1; i <= forecastPeriods; i++) {
    const futureDate = new Date(lastDate);
    futureDate.setDate(futureDate.getDate() + i);
    
    const futureIndex = timeIndex.length + i;
    const predicted = trendResult.slope * futureIndex + trendResult.intercept;
    
    // Add confidence bands based on historical variance
    const residualVariance = trendResult.residuals.reduce((sum, r) => sum + r * r, 0) / trendResult.residuals.length;
    const standardError = Math.sqrt(residualVariance);
    const marginOfError = 1.96 * standardError;
    
    forecast.push({
      date: futureDate,
      predicted,
      confidenceLower: predicted - marginOfError,
      confidenceUpper: predicted + marginOfError,
      trend: trendResult.slope > 0.1 ? 'increasing' : 
             trendResult.slope < -0.1 ? 'decreasing' : 'stable'
    });
  }
  
  // Calculate quality metrics
  const mape = calculateMAPE(cpaValues, trendResult.predicted);
  const rmse = Math.sqrt(trendResult.residuals.reduce((sum, r) => sum + r * r, 0) / trendResult.residuals.length);
  
  return {
    trend: {
      slope: trendResult.slope,
      isSignificant: trendResult.isSignificant,
      pValue: trendResult.pValue
    },
    seasonality: {
      hasSeasonality,
      period: hasSeasonality ? 7 : 0
    },
    forecast,
    qualityMetrics: {
      mape,
      rmse,
      r2: trendResult.rSquared
    }
  };
}

function detectSeasonality(values: number[], period: number): boolean {
  if (values.length < period * 2) return false;
  
  // Calculate autocorrelation at the specified lag
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  
  let autocorrelation = 0;
  const validPairs = values.length - period;
  
  for (let i = 0; i < validPairs; i++) {
    autocorrelation += (values[i] - mean) * (values[i + period] - mean);
  }
  
  autocorrelation = variance > 0 ? autocorrelation / (validPairs * variance) : 0;
  
  // Consider seasonal if autocorrelation > 0.3
  return Math.abs(autocorrelation) > 0.3;
}

function calculateMAPE(actual: number[], predicted: number[]): number {
  if (actual.length !== predicted.length || actual.length === 0) return 0;
  
  let mape = 0;
  let validPairs = 0;
  
  for (let i = 0; i < actual.length; i++) {
    if (actual[i] !== 0) {
      mape += Math.abs((actual[i] - predicted[i]) / actual[i]);
      validPairs++;
    }
  }
  
  return validPairs > 0 ? (mape / validPairs) * 100 : 0;
}

export default {
  calculateEnhancedMetrics,
  goalSeekingOptimization,
  performCausalAnalysis,
  timeSeriesAnalysis
};
