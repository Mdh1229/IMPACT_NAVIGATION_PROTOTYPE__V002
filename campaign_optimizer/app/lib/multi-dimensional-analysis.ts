
// Multi-Dimensional Analysis Engine - Advanced Segmentation & Cross-Dimensional Insights
import { CampaignData, SegmentAnalysis, AnalysisConfig } from './types';
import { calculateEnhancedMetrics, EnhancedMetrics } from './enhanced-analysis-orchestrator';
import { tTest, oneWayANOVA, chiSquareTest } from './advanced-statistical-analysis';

// ===== MULTI-DIMENSIONAL ANALYSIS TYPES =====

export interface MultiDimensionalSegment {
  dimensions: Record<string, string>;
  dimensionPath: string; // e.g., "state:CA|hour:14|channel:google"
  metrics: EnhancedMetrics;
  statisticalSignificance: {
    pValue: number;
    isSignificant: boolean;
    effectSize: number;
    confidenceInterval: { lower: number; upper: number };
  };
  businessImpact: {
    score: number;
    category: 'HIGH_IMPACT' | 'MEDIUM_IMPACT' | 'LOW_IMPACT';
    volumeCoveragePercent: number;
    revenueImpactUSD: number;
  };
  recommendations: DimensionalRecommendation[];
  interactionEffects: InteractionEffect[];
}

export interface DimensionalRecommendation {
  type: 'BID_ADJUSTMENT' | 'BUDGET_REALLOCATION' | 'AUDIENCE_REFINEMENT' | 'PAUSE_SEGMENT' | 'SCALE_SEGMENT';
  title: string;
  description: string;
  implementation: {
    action: string;
    parameters: Record<string, any>;
    expectedImpact: string;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    timeframe: string;
  };
  priority: number; // 1-100
}

export interface InteractionEffect {
  dimension1: string;
  dimension2: string;
  interactionStrength: number;
  interactionType: 'SYNERGISTIC' | 'ANTAGONISTIC' | 'NEUTRAL';
  description: string;
  significance: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface CrossDimensionalInsight {
  type: 'PATTERN_DISCOVERY' | 'ANOMALY_DETECTION' | 'OPTIMIZATION_OPPORTUNITY' | 'RISK_IDENTIFICATION';
  title: string;
  description: string;
  affectedDimensions: string[];
  impact: {
    volumeAffected: number;
    revenueAtRisk: number;
    potentialSavings: number;
  };
  confidence: number; // 0-1
  actionRequired: boolean;
  recommendations: string[];
}

// ===== CORE MULTI-DIMENSIONAL ANALYSIS ENGINE =====

export class MultiDimensionalAnalyzer {
  private data: CampaignData[];
  private config: AnalysisConfig;
  private segments: Map<string, MultiDimensionalSegment>;
  
  constructor(data: CampaignData[], config: AnalysisConfig) {
    this.data = data;
    this.config = config;
    this.segments = new Map();
  }
  
  /**
   * Perform comprehensive multi-dimensional analysis
   */
  public analyzeMultiDimensional(): {
    segments: MultiDimensionalSegment[];
    crossDimensionalInsights: CrossDimensionalInsight[];
    interactionMatrix: InteractionMatrix;
    recommendations: PrioritizedRecommendation[];
    summary: AnalysisSummary;
  } {
    // Generate all meaningful dimension combinations
    const dimensionCombinations = this.generateDimensionCombinations();
    
    // Analyze each segment
    dimensionCombinations.forEach(combination => {
      const segment = this.analyzeSegment(combination);
      if (segment) {
        this.segments.set(segment.dimensionPath, segment);
      }
    });
    
    // Extract cross-dimensional insights
    const crossDimensionalInsights = this.extractCrossDimensionalInsights();
    
    // Build interaction matrix
    const interactionMatrix = this.buildInteractionMatrix();
    
    // Generate prioritized recommendations
    const recommendations = this.generatePrioritizedRecommendations();
    
    // Calculate summary statistics
    const summary = this.calculateAnalysisSummary();
    
    return {
      segments: Array.from(this.segments.values())
        .sort((a, b) => b.businessImpact.score - a.businessImpact.score),
      crossDimensionalInsights,
      interactionMatrix,
      recommendations,
      summary
    };
  }
  
  private generateDimensionCombinations(): Array<Record<string, string>> {
    const combinations: Array<Record<string, string>> = [];
    const maxCombinations = 1000; // Prevent combinatorial explosion
    
    // Get available dimensions and their values
    const dimensionValues = new Map<string, Set<string>>();
    
    this.config.selectedDimensions.forEach(dim => {
      const values = new Set<string>();
      this.data.forEach(row => {
        const value = (row as any)[dim];
        if (value != null && value.toString().toLowerCase() !== 'unknown') {
          values.add(value.toString());
        }
      });
      
      // Limit values per dimension to prevent explosion
      const limitedValues = Array.from(values).slice(0, 10);
      dimensionValues.set(dim, new Set(limitedValues));
    });
    
    // Generate single dimension segments
    dimensionValues.forEach((values, dimension) => {
      values.forEach(value => {
        combinations.push({ [dimension]: value });
      });
    });
    
    // Generate two-dimension combinations
    const dimensions = Array.from(dimensionValues.keys());
    for (let i = 0; i < dimensions.length && combinations.length < maxCombinations; i++) {
      for (let j = i + 1; j < dimensions.length && combinations.length < maxCombinations; j++) {
        const dim1 = dimensions[i];
        const dim2 = dimensions[j];
        const values1 = Array.from(dimensionValues.get(dim1)!).slice(0, 5);
        const values2 = Array.from(dimensionValues.get(dim2)!).slice(0, 5);
        
        values1.forEach(val1 => {
          values2.forEach(val2 => {
            if (combinations.length < maxCombinations) {
              combinations.push({ [dim1]: val1, [dim2]: val2 });
            }
          });
        });
      }
    }
    
    // Generate three-dimension combinations (limited)
    if (dimensions.length >= 3 && combinations.length < maxCombinations) {
      for (let i = 0; i < Math.min(3, dimensions.length); i++) {
        for (let j = i + 1; j < Math.min(i + 3, dimensions.length); j++) {
          for (let k = j + 1; k < Math.min(j + 3, dimensions.length); k++) {
            if (combinations.length >= maxCombinations) break;
            
            const dim1 = dimensions[i];
            const dim2 = dimensions[j];
            const dim3 = dimensions[k];
            
            const values1 = Array.from(dimensionValues.get(dim1)!).slice(0, 3);
            const values2 = Array.from(dimensionValues.get(dim2)!).slice(0, 3);
            const values3 = Array.from(dimensionValues.get(dim3)!).slice(0, 3);
            
            values1.forEach(val1 => {
              values2.forEach(val2 => {
                values3.forEach(val3 => {
                  if (combinations.length < maxCombinations) {
                    combinations.push({ [dim1]: val1, [dim2]: val2, [dim3]: val3 });
                  }
                });
              });
            });
          }
        }
      }
    }
    
    return combinations;
  }
  
  private analyzeSegment(dimensionCombination: Record<string, string>): MultiDimensionalSegment | null {
    // Filter data for this segment
    const segmentData = this.data.filter(row => {
      return Object.entries(dimensionCombination).every(([dim, value]) => {
        return (row as any)[dim]?.toString() === value;
      });
    });
    
    // Minimum sample size requirement
    if (segmentData.length < 20) return null;
    
    // Calculate enhanced metrics
    const metrics = calculateEnhancedMetrics(segmentData, this.config.targetCpa);
    
    // Skip if insufficient volume
    if (metrics.totalVolume < 10 && metrics.totalSales === 0) return null;
    
    // Statistical significance testing
    const statisticalSignificance = this.calculateStatisticalSignificance(segmentData, metrics);
    
    // Business impact assessment
    const businessImpact = this.assessBusinessImpact(metrics, segmentData.length);
    
    // Generate recommendations
    const recommendations = this.generateSegmentRecommendations(metrics, dimensionCombination);
    
    // Calculate interaction effects
    const interactionEffects = this.calculateInteractionEffects(dimensionCombination, metrics);
    
    // Create dimension path
    const dimensionPath = Object.entries(dimensionCombination)
      .map(([dim, value]) => `${dim}:${value}`)
      .join('|');
    
    return {
      dimensions: dimensionCombination,
      dimensionPath,
      metrics,
      statisticalSignificance,
      businessImpact,
      recommendations,
      interactionEffects
    };
  }
  
  private calculateStatisticalSignificance(
    segmentData: CampaignData[], 
    metrics: EnhancedMetrics
  ): MultiDimensionalSegment['statisticalSignificance'] {
    // Get overall metrics for comparison
    const overallMetrics = calculateEnhancedMetrics(this.data, this.config.targetCpa);
    
    // Prepare data for t-test
    const segmentCPAs = segmentData.map(row => 
      row.salesConversions > 0 ? row.revenue / row.salesConversions : row.revenue
    );
    const overallCPAs = this.data.map(row => 
      row.salesConversions > 0 ? row.revenue / row.salesConversions : row.revenue
    );
    
    // Perform t-test
    const testResult = tTest(segmentCPAs, overallCPAs);
    
    return {
      pValue: testResult.pValue,
      isSignificant: testResult.isSignificant,
      effectSize: testResult.effectSize,
      confidenceInterval: testResult.confidenceInterval
    };
  }
  
  private assessBusinessImpact(
    metrics: EnhancedMetrics, 
    segmentSize: number
  ): MultiDimensionalSegment['businessImpact'] {
    const totalDataSize = this.data.length;
    const volumeCoveragePercent = totalDataSize > 0 ? (segmentSize / totalDataSize) * 100 : 0;
    
    // Calculate revenue impact
    const targetCpaRevenue = metrics.totalSales * this.config.targetCpa;
    const revenueImpactUSD = Math.abs(metrics.totalRevenue - targetCpaRevenue);
    
    // Calculate business impact score
    let score = 0;
    
    // CPA performance impact (40 points)
    if (metrics.currentCpa > 0 && this.config.targetCpa > 0) {
      const cpaVariance = Math.abs(metrics.currentCpa - this.config.targetCpa) / this.config.targetCpa;
      score += Math.min(cpaVariance * 40, 40);
    }
    
    // Volume coverage impact (30 points)
    score += Math.min(volumeCoveragePercent * 0.3, 30);
    
    // Revenue impact (20 points)
    const maxRevenue = this.data.reduce((sum, row) => sum + row.revenue, 0) * 0.1; // 10% of total
    score += Math.min((revenueImpactUSD / maxRevenue) * 20, 20);
    
    // Statistical significance bonus (10 points)
    if (metrics.sampleSizeAdequacy) score += 10;
    
    // Determine category
    let category: 'HIGH_IMPACT' | 'MEDIUM_IMPACT' | 'LOW_IMPACT';
    if (score >= 70) category = 'HIGH_IMPACT';
    else if (score >= 40) category = 'MEDIUM_IMPACT';
    else category = 'LOW_IMPACT';
    
    return {
      score: Math.min(100, score),
      category,
      volumeCoveragePercent,
      revenueImpactUSD
    };
  }
  
  private generateSegmentRecommendations(
    metrics: EnhancedMetrics, 
    dimensions: Record<string, string>
  ): DimensionalRecommendation[] {
    const recommendations: DimensionalRecommendation[] = [];
    
    // CPA-based recommendations
    if (metrics.currentCpa > this.config.targetCpa * 1.2 && metrics.totalSales > 0) {
      // Bid down recommendation
      const bidReduction = Math.min(((metrics.currentCpa - this.config.targetCpa) / metrics.currentCpa) * 100, 50);
      
      recommendations.push({
        type: 'BID_ADJUSTMENT',
        title: 'Reduce Bids to Improve CPA',
        description: `Current CPA of $${metrics.currentCpa.toFixed(2)} is ${((metrics.currentCpa / this.config.targetCpa - 1) * 100).toFixed(1)}% above target. Reduce bids by ${bidReduction.toFixed(1)}%.`,
        implementation: {
          action: 'REDUCE_BIDS',
          parameters: { bidAdjustmentPercent: -bidReduction, targetCpa: this.config.targetCpa },
          expectedImpact: `CPA should improve to approximately $${(metrics.currentCpa * (1 - bidReduction / 100)).toFixed(2)}`,
          riskLevel: bidReduction > 30 ? 'HIGH' : bidReduction > 15 ? 'MEDIUM' : 'LOW',
          timeframe: '1-2 weeks'
        },
        priority: Math.min(95, 60 + bidReduction)
      });
    } else if (metrics.currentCpa < this.config.targetCpa * 0.8 && metrics.totalVolume > 0) {
      // Scale up recommendation
      const bidIncrease = Math.min(((this.config.targetCpa - metrics.currentCpa) / metrics.currentCpa) * 100, 30);
      
      recommendations.push({
        type: 'SCALE_SEGMENT',
        title: 'Scale High-Performing Segment',
        description: `Excellent CPA of $${metrics.currentCpa.toFixed(2)} is ${((1 - metrics.currentCpa / this.config.targetCpa) * 100).toFixed(1)}% below target. Consider increasing bids to capture more volume.`,
        implementation: {
          action: 'INCREASE_BIDS',
          parameters: { bidAdjustmentPercent: bidIncrease, maxCpa: this.config.targetCpa },
          expectedImpact: `Could increase volume by ${(bidIncrease * 0.5).toFixed(1)}% while maintaining target CPA`,
          riskLevel: 'LOW',
          timeframe: '1-2 weeks'
        },
        priority: Math.min(90, 70 + (metrics.totalVolume > 100 ? 10 : 0))
      });
    }
    
    // Zero-sales recommendations
    if (metrics.totalSales === 0 && metrics.totalVolume > 50) {
      recommendations.push({
        type: 'PAUSE_SEGMENT',
        title: 'Pause Non-Converting Segment',
        description: `This segment has generated ${metrics.totalVolume} clicks with $${metrics.totalRevenue.toFixed(2)} spend but zero conversions.`,
        implementation: {
          action: 'PAUSE_SEGMENT',
          parameters: { reason: 'ZERO_CONVERSIONS', volumeThreshold: metrics.totalVolume },
          expectedImpact: `Save $${metrics.totalRevenue.toFixed(2)} in wasted spend`,
          riskLevel: metrics.totalVolume > 200 ? 'HIGH' : 'MEDIUM',
          timeframe: 'Immediate'
        },
        priority: 85 + Math.min(15, metrics.totalVolume / 20)
      });
    }
    
    // Audience refinement for multi-dimensional segments
    if (Object.keys(dimensions).length > 1) {
      recommendations.push({
        type: 'AUDIENCE_REFINEMENT',
        title: 'Refine Audience Targeting',
        description: `This multi-dimensional segment shows specific performance patterns. Consider creating dedicated audience segments.`,
        implementation: {
          action: 'CREATE_AUDIENCE_SEGMENT',
          parameters: { dimensions, metrics: metrics },
          expectedImpact: 'Improved targeting precision and performance tracking',
          riskLevel: 'LOW',
          timeframe: '1 week'
        },
        priority: 60 + (Object.keys(dimensions).length * 5)
      });
    }
    
    return recommendations.sort((a, b) => b.priority - a.priority);
  }
  
  private calculateInteractionEffects(
    dimensions: Record<string, string>, 
    metrics: EnhancedMetrics
  ): InteractionEffect[] {
    const effects: InteractionEffect[] = [];
    const dimensionKeys = Object.keys(dimensions);
    
    // Calculate pairwise interactions
    for (let i = 0; i < dimensionKeys.length; i++) {
      for (let j = i + 1; j < dimensionKeys.length; j++) {
        const dim1 = dimensionKeys[i];
        const dim2 = dimensionKeys[j];
        
        const effect = this.calculatePairwiseInteraction(dim1, dim2, dimensions[dim1], dimensions[dim2]);
        if (effect) {
          effects.push(effect);
        }
      }
    }
    
    return effects;
  }
  
  private calculatePairwiseInteraction(
    dim1: string, 
    dim2: string, 
    value1: string, 
    value2: string
  ): InteractionEffect | null {
    // Get data for different combinations
    const both = this.data.filter(row => 
      (row as any)[dim1]?.toString() === value1 && 
      (row as any)[dim2]?.toString() === value2
    );
    const only1 = this.data.filter(row => 
      (row as any)[dim1]?.toString() === value1 && 
      (row as any)[dim2]?.toString() !== value2
    );
    const only2 = this.data.filter(row => 
      (row as any)[dim1]?.toString() !== value1 && 
      (row as any)[dim2]?.toString() === value2
    );
    const neither = this.data.filter(row => 
      (row as any)[dim1]?.toString() !== value1 && 
      (row as any)[dim2]?.toString() !== value2
    );
    
    if (both.length < 10 || only1.length < 10 || only2.length < 10) return null;
    
    // Calculate average CPAs
    const cpaBoth = this.calculateAverageCPA(both);
    const cpaOnly1 = this.calculateAverageCPA(only1);
    const cpaOnly2 = this.calculateAverageCPA(only2);
    const cpaNeither = this.calculateAverageCPA(neither);
    
    // Calculate expected additive effect
    const expectedCPA = cpaOnly1 + cpaOnly2 - cpaNeither;
    const actualCPA = cpaBoth;
    const interactionStrength = Math.abs(actualCPA - expectedCPA) / Math.max(expectedCPA, actualCPA);
    
    if (interactionStrength < 0.1) return null; // Not significant
    
    const interactionType: 'SYNERGISTIC' | 'ANTAGONISTIC' | 'NEUTRAL' = 
      actualCPA < expectedCPA ? 'SYNERGISTIC' : 
      actualCPA > expectedCPA ? 'ANTAGONISTIC' : 'NEUTRAL';
    
    const significance: 'HIGH' | 'MEDIUM' | 'LOW' = 
      interactionStrength > 0.3 ? 'HIGH' : 
      interactionStrength > 0.15 ? 'MEDIUM' : 'LOW';
    
    return {
      dimension1: `${dim1}:${value1}`,
      dimension2: `${dim2}:${value2}`,
      interactionStrength,
      interactionType,
      description: `${dim1}=${value1} and ${dim2}=${value2} show ${interactionType.toLowerCase()} interaction (${interactionStrength.toFixed(2)} effect strength)`,
      significance
    };
  }
  
  private calculateAverageCPA(data: CampaignData[]): number {
    if (data.length === 0) return 0;
    
    const totalRevenue = data.reduce((sum, row) => sum + row.revenue, 0);
    const totalSales = data.reduce((sum, row) => sum + row.salesConversions, 0);
    
    return totalSales > 0 ? totalRevenue / totalSales : totalRevenue;
  }
  
  private extractCrossDimensionalInsights(): CrossDimensionalInsight[] {
    const insights: CrossDimensionalInsight[] = [];
    
    // Pattern discovery
    insights.push(...this.discoverPatterns());
    
    // Anomaly detection
    insights.push(...this.detectAnomalies());
    
    // Optimization opportunities
    insights.push(...this.identifyOptimizationOpportunities());
    
    // Risk identification
    insights.push(...this.identifyRisks());
    
    return insights.sort((a, b) => b.confidence - a.confidence).slice(0, 10);
  }
  
  private discoverPatterns(): CrossDimensionalInsight[] {
    // Placeholder for pattern discovery logic
    return [];
  }
  
  private detectAnomalies(): CrossDimensionalInsight[] {
    // Placeholder for anomaly detection logic
    return [];
  }
  
  private identifyOptimizationOpportunities(): CrossDimensionalInsight[] {
    const opportunities: CrossDimensionalInsight[] = [];
    
    // Find high-performing segments with low volume
    const highPerformers = Array.from(this.segments.values()).filter(segment => 
      segment.metrics.currentCpa < this.config.targetCpa * 0.8 &&
      segment.businessImpact.volumeCoveragePercent < 5
    );
    
    if (highPerformers.length > 0) {
      const totalPotentialSavings = highPerformers.reduce((sum, segment) => 
        sum + (this.config.targetCpa - segment.metrics.currentCpa) * segment.metrics.totalSales, 0
      );
      
      opportunities.push({
        type: 'OPTIMIZATION_OPPORTUNITY',
        title: 'Underutilized High-Performance Segments',
        description: `Found ${highPerformers.length} segments performing ${((1 - highPerformers[0].metrics.currentCpa / this.config.targetCpa) * 100).toFixed(1)}% better than target but representing <5% of traffic.`,
        affectedDimensions: [...new Set(highPerformers.flatMap(s => Object.keys(s.dimensions)))],
        impact: {
          volumeAffected: highPerformers.reduce((sum, s) => sum + s.metrics.totalVolume, 0),
          revenueAtRisk: 0,
          potentialSavings: totalPotentialSavings
        },
        confidence: 0.8,
        actionRequired: true,
        recommendations: [
          'Increase bids on high-performing segments',
          'Expand audience targeting for these segments',
          'Allocate more budget to successful dimension combinations'
        ]
      });
    }
    
    return opportunities;
  }
  
  private identifyRisks(): CrossDimensionalInsight[] {
    const risks: CrossDimensionalInsight[] = [];
    
    // Find segments with high spend and no conversions
    const riskSegments = Array.from(this.segments.values()).filter(segment => 
      segment.metrics.totalSales === 0 && 
      segment.metrics.totalRevenue > 500 &&
      segment.businessImpact.volumeCoveragePercent > 2
    );
    
    if (riskSegments.length > 0) {
      const totalRevenueAtRisk = riskSegments.reduce((sum, segment) => sum + segment.metrics.totalRevenue, 0);
      
      risks.push({
        type: 'RISK_IDENTIFICATION',
        title: 'High-Spend Zero-Conversion Segments',
        description: `${riskSegments.length} segments are spending $${totalRevenueAtRisk.toFixed(0)} with zero conversions, representing ${riskSegments.reduce((sum, s) => sum + s.businessImpact.volumeCoveragePercent, 0).toFixed(1)}% of traffic.`,
        affectedDimensions: [...new Set(riskSegments.flatMap(s => Object.keys(s.dimensions)))],
        impact: {
          volumeAffected: riskSegments.reduce((sum, s) => sum + s.metrics.totalVolume, 0),
          revenueAtRisk: totalRevenueAtRisk,
          potentialSavings: totalRevenueAtRisk * 0.9 // Assume 90% could be saved
        },
        confidence: 0.95,
        actionRequired: true,
        recommendations: [
          'Pause or significantly reduce bids on zero-conversion segments',
          'Investigate conversion tracking issues',
          'Test alternative creative or landing page approaches'
        ]
      });
    }
    
    return risks;
  }
  
  private buildInteractionMatrix(): InteractionMatrix {
    // Placeholder for interaction matrix building
    return {
      dimensions: this.config.selectedDimensions,
      matrix: [],
      strongInteractions: [],
      recommendations: []
    };
  }
  
  private generatePrioritizedRecommendations(): PrioritizedRecommendation[] {
    const allRecommendations: PrioritizedRecommendation[] = [];
    
    this.segments.forEach(segment => {
      segment.recommendations.forEach(rec => {
        allRecommendations.push({
          ...rec,
          segmentPath: segment.dimensionPath,
          impactScore: segment.businessImpact.score,
          confidenceLevel: segment.statisticalSignificance.isSignificant ? 'HIGH' : 'MEDIUM'
        });
      });
    });
    
    return allRecommendations
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 20); // Top 20 recommendations
  }
  
  private calculateAnalysisSummary(): AnalysisSummary {
    const segments = Array.from(this.segments.values());
    
    return {
      totalSegmentsAnalyzed: segments.length,
      significantSegments: segments.filter(s => s.statisticalSignificance.isSignificant).length,
      highImpactSegments: segments.filter(s => s.businessImpact.category === 'HIGH_IMPACT').length,
      totalVolumeAnalyzed: segments.reduce((sum, s) => sum + s.metrics.totalVolume, 0),
      totalRevenueAnalyzed: segments.reduce((sum, s) => sum + s.metrics.totalRevenue, 0),
      averageEffectSize: segments.reduce((sum, s) => sum + s.statisticalSignificance.effectSize, 0) / segments.length,
      recommendationsGenerated: segments.reduce((sum, s) => sum + s.recommendations.length, 0)
    };
  }
}

// ===== SUPPORTING TYPES =====

interface InteractionMatrix {
  dimensions: string[];
  matrix: number[][];
  strongInteractions: Array<{
    dimension1: string;
    dimension2: string;
    strength: number;
  }>;
  recommendations: string[];
}

interface PrioritizedRecommendation extends DimensionalRecommendation {
  segmentPath: string;
  impactScore: number;
  confidenceLevel: 'HIGH' | 'MEDIUM' | 'LOW';
}

interface AnalysisSummary {
  totalSegmentsAnalyzed: number;
  significantSegments: number;
  highImpactSegments: number;
  totalVolumeAnalyzed: number;
  totalRevenueAnalyzed: number;
  averageEffectSize: number;
  recommendationsGenerated: number;
}

// ===== MAIN ANALYSIS FUNCTION =====

/**
 * Perform comprehensive multi-dimensional analysis
 */
export function performMultiDimensionalAnalysis(
  data: CampaignData[],
  config: AnalysisConfig
): ReturnType<MultiDimensionalAnalyzer['analyzeMultiDimensional']> {
  const analyzer = new MultiDimensionalAnalyzer(data, config);
  return analyzer.analyzeMultiDimensional();
}

export default {
  MultiDimensionalAnalyzer,
  performMultiDimensionalAnalysis
};
