
// Automated Insights Engine - AI-Powered Business Intelligence & Pattern Recognition
import { CampaignData, AnalysisConfig } from './types';
import { calculateEnhancedMetrics, EnhancedMetrics } from './enhanced-analysis-orchestrator';
import { tTest, pearsonCorrelation, timeSeriesAnalysis, chiSquareTest } from './advanced-statistical-analysis';

// ===== INSIGHT TYPES =====

export interface AutomatedInsight {
  id: string;
  type: InsightType;
  category: InsightCategory;
  title: string;
  description: string;
  impact: ImpactAssessment;
  confidence: number; // 0-1
  urgency: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  actionable: boolean;
  recommendations: ActionableRecommendation[];
  supportingData: SupportingData;
  timestamp: Date;
}

export type InsightType = 
  | 'PERFORMANCE_ANOMALY' | 'TREND_CHANGE' | 'SEASONAL_PATTERN' 
  | 'EFFICIENCY_OPPORTUNITY' | 'BUDGET_OPTIMIZATION' | 'AUDIENCE_SHIFT'
  | 'COMPETITIVE_PRESSURE' | 'QUALITY_DEGRADATION' | 'SCALING_OPPORTUNITY'
  | 'RISK_ALERT' | 'ATTRIBUTION_INSIGHT' | 'CHANNEL_PERFORMANCE';

export type InsightCategory = 
  | 'COST_OPTIMIZATION' | 'PERFORMANCE_IMPROVEMENT' | 'RISK_MANAGEMENT' 
  | 'GROWTH_OPPORTUNITY' | 'OPERATIONAL_EFFICIENCY' | 'STRATEGIC_PLANNING';

export interface ImpactAssessment {
  revenueImpact: number; // USD impact
  volumeImpact: number; // Traffic/conversion impact
  cpaImpact: number; // CPA improvement potential
  implementationEffort: 'LOW' | 'MEDIUM' | 'HIGH';
  timeToRealization: string; // e.g., "1-2 weeks"
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface ActionableRecommendation {
  action: string;
  description: string;
  parameters: Record<string, any>;
  expectedOutcome: string;
  priority: number; // 1-100
  implementationSteps: string[];
}

export interface SupportingData {
  metrics: Record<string, number>;
  charts: Array<{
    type: string;
    data: any[];
    config: any;
  }>;
  statisticalTests: Array<{
    testType: string;
    pValue: number;
    result: string;
  }>;
  timeframe: {
    start: Date;
    end: Date;
  };
}

// ===== PATTERN DETECTION ALGORITHMS =====

export class InsightDetectionEngine {
  private data: CampaignData[];
  private config: AnalysisConfig;
  private insights: AutomatedInsight[];
  
  constructor(data: CampaignData[], config: AnalysisConfig) {
    this.data = data;
    this.config = config;
    this.insights = [];
  }
  
  /**
   * Generate comprehensive automated insights
   */
  public generateInsights(): AutomatedInsight[] {
    this.insights = [];
    
    // Performance anomaly detection
    this.detectPerformanceAnomalies();
    
    // Trend change detection
    this.detectTrendChanges();
    
    // Seasonal pattern recognition
    this.detectSeasonalPatterns();
    
    // Efficiency opportunity identification
    this.identifyEfficiencyOpportunities();
    
    // Budget optimization insights
    this.generateBudgetOptimizationInsights();
    
    // Audience shift detection
    this.detectAudienceShifts();
    
    // Risk alert generation
    this.generateRiskAlerts();
    
    // Channel performance analysis
    this.analyzeChannelPerformance();
    
    // Scaling opportunity identification
    this.identifyScalingOpportunities();
    
    // Quality degradation detection
    this.detectQualityDegradation();
    
    return this.insights.sort((a, b) => {
      // Sort by urgency first, then by impact
      const urgencyOrder = { 'CRITICAL': 4, 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
      const urgencyDiff = urgencyOrder[b.urgency] - urgencyOrder[a.urgency];
      if (urgencyDiff !== 0) return urgencyDiff;
      
      return Math.abs(b.impact.revenueImpact) - Math.abs(a.impact.revenueImpact);
    });
  }
  
  private detectPerformanceAnomalies(): void {
    // Group data by time periods for anomaly detection
    const dailyMetrics = this.aggregateByPeriod('day');
    
    if (dailyMetrics.length < 7) return; // Need at least a week of data
    
    // Detect CPA anomalies
    const cpaValues = dailyMetrics.map(d => d.cpa);
    const cpaAnomalies = this.detectStatisticalAnomalies(cpaValues, 'cpa');
    
    cpaAnomalies.forEach(anomaly => {
      const anomalyDate = dailyMetrics[anomaly.index].date;
      const anomalyValue = anomaly.value;
      const expectedValue = anomaly.expected;
      const impact = Math.abs(anomalyValue - expectedValue) * dailyMetrics[anomaly.index].totalSales;
      
      this.insights.push({
        id: `cpa_anomaly_${anomaly.index}`,
        type: 'PERFORMANCE_ANOMALY',
        category: 'COST_OPTIMIZATION',
        title: `CPA Anomaly Detected on ${anomalyDate.toDateString()}`,
        description: `CPA spiked to $${anomalyValue.toFixed(2)}, which is ${((anomalyValue / expectedValue - 1) * 100).toFixed(1)}% higher than expected ($${expectedValue.toFixed(2)}).`,
        impact: {
          revenueImpact: impact,
          volumeImpact: dailyMetrics[anomaly.index].totalVolume,
          cpaImpact: expectedValue - anomalyValue,
          implementationEffort: 'LOW',
          timeToRealization: 'Immediate',
          riskLevel: impact > 1000 ? 'HIGH' : 'MEDIUM'
        },
        confidence: anomaly.confidence,
        urgency: impact > 2000 ? 'CRITICAL' : impact > 1000 ? 'HIGH' : 'MEDIUM',
        actionable: true,
        recommendations: [{
          action: 'INVESTIGATE_CPA_SPIKE',
          description: 'Investigate the cause of the CPA spike and take corrective action',
          parameters: { date: anomalyDate, expectedCpa: expectedValue, actualCpa: anomalyValue },
          expectedOutcome: `Restore CPA to expected level of $${expectedValue.toFixed(2)}`,
          priority: 90,
          implementationSteps: [
            'Review traffic quality and sources for the anomaly date',
            'Check for any changes in landing pages or conversion tracking',
            'Analyze bid adjustments and competition levels',
            'Implement corrective measures based on findings'
          ]
        }],
        supportingData: {
          metrics: {
            anomalyCpa: anomalyValue,
            expectedCpa: expectedValue,
            impactUSD: impact
          },
          charts: [],
          statisticalTests: [{
            testType: 'Statistical Anomaly Detection',
            pValue: 1 - anomaly.confidence,
            result: 'Significant anomaly detected'
          }],
          timeframe: {
            start: anomalyDate,
            end: anomalyDate
          }
        },
        timestamp: new Date()
      });
    });
    
    // Similar detection for conversion rate anomalies
    const conversionRates = dailyMetrics.map(d => d.conversionRate);
    const conversionAnomalies = this.detectStatisticalAnomalies(conversionRates, 'conversion_rate');
    
    conversionAnomalies.forEach(anomaly => {
      const anomalyDate = dailyMetrics[anomaly.index].date;
      const anomalyValue = anomaly.value;
      const expectedValue = anomaly.expected;
      
      this.insights.push({
        id: `conversion_anomaly_${anomaly.index}`,
        type: 'PERFORMANCE_ANOMALY',
        category: 'PERFORMANCE_IMPROVEMENT',
        title: `Conversion Rate Anomaly on ${anomalyDate.toDateString()}`,
        description: `Conversion rate ${anomalyValue > expectedValue ? 'improved' : 'dropped'} to ${anomalyValue.toFixed(2)}%, which is ${Math.abs((anomalyValue / expectedValue - 1) * 100).toFixed(1)}% ${anomalyValue > expectedValue ? 'better' : 'worse'} than expected.`,
        impact: {
          revenueImpact: Math.abs(anomalyValue - expectedValue) * dailyMetrics[anomaly.index].totalVolume * 0.01 * this.config.targetCpa,
          volumeImpact: dailyMetrics[anomaly.index].totalVolume,
          cpaImpact: 0,
          implementationEffort: 'MEDIUM',
          timeToRealization: '1-2 weeks',
          riskLevel: 'MEDIUM'
        },
        confidence: anomaly.confidence,
        urgency: 'MEDIUM',
        actionable: true,
        recommendations: [{
          action: 'ANALYZE_CONVERSION_CHANGE',
          description: 'Analyze the factors contributing to the conversion rate change',
          parameters: { date: anomalyDate, conversionChange: anomalyValue - expectedValue },
          expectedOutcome: 'Understand and replicate positive changes or fix negative ones',
          priority: 75,
          implementationSteps: [
            'Review landing page performance and user experience',
            'Check for technical issues with conversion tracking',
            'Analyze traffic quality and source changes',
            'A/B test improvements if positive anomaly detected'
          ]
        }],
        supportingData: {
          metrics: {
            anomalyConversionRate: anomalyValue,
            expectedConversionRate: expectedValue,
            volumeAffected: dailyMetrics[anomaly.index].totalVolume
          },
          charts: [],
          statisticalTests: [{
            testType: 'Statistical Anomaly Detection',
            pValue: 1 - anomaly.confidence,
            result: 'Significant conversion rate anomaly detected'
          }],
          timeframe: {
            start: anomalyDate,
            end: anomalyDate
          }
        },
        timestamp: new Date()
      });
    });
  }
  
  private detectTrendChanges(): void {
    // Analyze trends in key metrics over time
    const dailyMetrics = this.aggregateByPeriod('day');
    
    if (dailyMetrics.length < 14) return; // Need at least 2 weeks
    
    // Detect CPA trend changes
    const cpaTrend = this.detectTrendChange(
      dailyMetrics.map((d, i) => ({ x: i, y: d.cpa })), 
      'CPA'
    );
    
    if (cpaTrend) {
      const isNegativeTrend = cpaTrend.direction === 'increasing';
      const impactPerDay = Math.abs(cpaTrend.slope) * dailyMetrics[dailyMetrics.length - 1].totalSales;
      const weeklyImpact = impactPerDay * 7;
      
      this.insights.push({
        id: `cpa_trend_${Date.now()}`,
        type: 'TREND_CHANGE',
        category: isNegativeTrend ? 'COST_OPTIMIZATION' : 'PERFORMANCE_IMPROVEMENT',
        title: `${isNegativeTrend ? 'Deteriorating' : 'Improving'} CPA Trend Detected`,
        description: `CPA has been ${cpaTrend.direction} by $${Math.abs(cpaTrend.slope).toFixed(2)} per day over the last ${dailyMetrics.length} days. ${isNegativeTrend ? 'This represents a concerning cost increase.' : 'This represents positive cost optimization.'}`,
        impact: {
          revenueImpact: weeklyImpact,
          volumeImpact: 0,
          cpaImpact: cpaTrend.slope * 7, // Weekly impact
          implementationEffort: 'MEDIUM',
          timeToRealization: '1-2 weeks',
          riskLevel: isNegativeTrend && Math.abs(weeklyImpact) > 1000 ? 'HIGH' : 'MEDIUM'
        },
        confidence: cpaTrend.confidence,
        urgency: isNegativeTrend && Math.abs(weeklyImpact) > 2000 ? 'HIGH' : 'MEDIUM',
        actionable: true,
        recommendations: isNegativeTrend ? [{
          action: 'REVERSE_CPA_TREND',
          description: 'Take immediate action to reverse the negative CPA trend',
          parameters: { trendSlope: cpaTrend.slope, projectedWeeklyImpact: weeklyImpact },
          expectedOutcome: `Stabilize CPA and prevent additional $${weeklyImpact.toFixed(0)} weekly cost increase`,
          priority: 85,
          implementationSteps: [
            'Analyze recent changes in targeting, bidding, or creative',
            'Review competitor activity and market conditions',
            'Implement bid adjustments to control costs',
            'Test alternative targeting strategies'
          ]
        }] : [{
          action: 'CAPITALIZE_ON_IMPROVEMENT',
          description: 'Understand and scale the factors driving CPA improvement',
          parameters: { improvement: Math.abs(cpaTrend.slope) },
          expectedOutcome: 'Maintain and amplify the positive trend',
          priority: 70,
          implementationSteps: [
            'Identify what changes led to the improvement',
            'Scale successful strategies across other segments',
            'Document best practices for future reference',
            'Consider increasing budget allocation to capitalize on efficiency'
          ]
        }],
        supportingData: {
          metrics: {
            trendSlope: cpaTrend.slope,
            weeklyImpact: weeklyImpact,
            r2: cpaTrend.r2
          },
          charts: [],
          statisticalTests: [{
            testType: 'Linear Regression Trend Analysis',
            pValue: cpaTrend.pValue,
            result: `Significant ${cpaTrend.direction} trend detected`
          }],
          timeframe: {
            start: dailyMetrics[0].date,
            end: dailyMetrics[dailyMetrics.length - 1].date
          }
        },
        timestamp: new Date()
      });
    }
  }
  
  private detectSeasonalPatterns(): void {
    // Detect day-of-week patterns
    const dayOfWeekData = this.analyzeByDayOfWeek();
    const dayPatterns = this.identifySignificantPatterns(dayOfWeekData, 'day_of_week');
    
    dayPatterns.forEach(pattern => {
      const impact = pattern.impact * 52; // Annualized impact
      
      this.insights.push({
        id: `seasonal_dow_${pattern.dimension}`,
        type: 'SEASONAL_PATTERN',
        category: 'STRATEGIC_PLANNING',
        title: `${pattern.dimension} Shows ${pattern.type} Performance Pattern`,
        description: `${pattern.dimension} consistently ${pattern.type === 'strong' ? 'outperforms' : 'underperforms'} with ${pattern.metric === 'cpa' ? 'CPA' : 'conversion rate'} ${pattern.type === 'strong' ? 'below' : 'above'} average by ${Math.abs(pattern.deviation).toFixed(1)}%.`,
        impact: {
          revenueImpact: impact,
          volumeImpact: pattern.volume,
          cpaImpact: pattern.cpaImpact || 0,
          implementationEffort: 'LOW',
          timeToRealization: '1 week',
          riskLevel: 'LOW'
        },
        confidence: pattern.confidence,
        urgency: 'LOW',
        actionable: true,
        recommendations: [{
          action: pattern.type === 'strong' ? 'INCREASE_DOW_INVESTMENT' : 'REDUCE_DOW_INVESTMENT',
          description: `${pattern.type === 'strong' ? 'Increase' : 'Decrease'} budget allocation and bidding for ${pattern.dimension}`,
          parameters: { 
            dayOfWeek: pattern.dimension, 
            currentPerformance: pattern.metric,
            recommendedAdjustment: pattern.type === 'strong' ? 20 : -30
          },
          expectedOutcome: `${pattern.type === 'strong' ? 'Capture more' : 'Reduce waste from'} ${pattern.dimension} traffic`,
          priority: 60,
          implementationSteps: [
            `Set up ${pattern.dimension} bid adjustments`,
            'Monitor performance changes closely',
            'Adjust budget allocation based on performance',
            'Document seasonal strategy for future campaigns'
          ]
        }],
        supportingData: {
          metrics: {
            averagePerformance: pattern.average,
            dayPerformance: pattern.value,
            deviation: pattern.deviation
          },
          charts: [],
          statisticalTests: [{
            testType: 'Day-of-Week Analysis',
            pValue: pattern.pValue || 0.05,
            result: `Significant ${pattern.dimension} pattern identified`
          }],
          timeframe: {
            start: this.data[0]?.date || new Date(),
            end: this.data[this.data.length - 1]?.date || new Date()
          }
        },
        timestamp: new Date()
      });
    });
    
    // Detect hour-of-day patterns
    const hourlyData = this.analyzeByHourOfDay();
    const hourPatterns = this.identifySignificantPatterns(hourlyData, 'hour_of_day');
    
    hourPatterns.slice(0, 3).forEach(pattern => { // Limit to top 3 hourly patterns
      this.insights.push({
        id: `seasonal_hour_${pattern.dimension}`,
        type: 'SEASONAL_PATTERN',
        category: 'STRATEGIC_PLANNING',
        title: `Hour ${pattern.dimension} Shows ${pattern.type} Performance`,
        description: `Traffic at ${pattern.dimension}:00 consistently ${pattern.type === 'strong' ? 'outperforms' : 'underperforms'} with ${pattern.deviation.toFixed(1)}% ${pattern.type === 'strong' ? 'better' : 'worse'} conversion rates.`,
        impact: {
          revenueImpact: pattern.impact * 365, // Daily pattern annualized
          volumeImpact: pattern.volume,
          cpaImpact: pattern.cpaImpact || 0,
          implementationEffort: 'LOW',
          timeToRealization: 'Immediate',
          riskLevel: 'LOW'
        },
        confidence: pattern.confidence,
        urgency: 'LOW',
        actionable: true,
        recommendations: [{
          action: pattern.type === 'strong' ? 'INCREASE_HOURLY_BIDS' : 'REDUCE_HOURLY_BIDS',
          description: `Adjust bids for ${pattern.dimension}:00-${(parseInt(pattern.dimension) + 1) % 24}:00 time period`,
          parameters: { 
            hour: pattern.dimension,
            adjustment: pattern.type === 'strong' ? 25 : -40
          },
          expectedOutcome: `Optimize hourly performance and ${pattern.type === 'strong' ? 'capture more high-quality' : 'reduce waste from low-quality'} traffic`,
          priority: 55,
          implementationSteps: [
            'Set up hourly bid adjustments',
            'Monitor hourly performance metrics',
            'Refine time-based targeting strategy',
            'Consider dayparting for optimal budget allocation'
          ]
        }],
        supportingData: {
          metrics: {
            hourlyPerformance: pattern.value,
            averagePerformance: pattern.average,
            volumeShare: pattern.volume
          },
          charts: [],
          statisticalTests: [],
          timeframe: {
            start: this.data[0]?.date || new Date(),
            end: this.data[this.data.length - 1]?.date || new Date()
          }
        },
        timestamp: new Date()
      });
    });
  }
  
  private identifyEfficiencyOpportunities(): void {
    // Find segments with high efficiency (low CPA) but low volume
    const segmentEfficiency = this.analyzeSegmentEfficiency();
    
    segmentEfficiency
      .filter(seg => seg.efficiency > 1.2 && seg.volumeShare < 0.05) // 20%+ better CPA, <5% volume
      .slice(0, 5) // Top 5 opportunities
      .forEach(opportunity => {
        const potentialVolume = opportunity.volumeShare * 5; // Assume 5x scaling potential
        const potentialImpact = potentialVolume * opportunity.revenue * (opportunity.efficiency - 1);
        
        this.insights.push({
          id: `efficiency_${opportunity.segment}`,
          type: 'EFFICIENCY_OPPORTUNITY',
          category: 'GROWTH_OPPORTUNITY',
          title: `Underutilized High-Efficiency Segment: ${opportunity.segment}`,
          description: `${opportunity.segment} shows ${((opportunity.efficiency - 1) * 100).toFixed(1)}% better CPA than average but represents only ${(opportunity.volumeShare * 100).toFixed(1)}% of total volume.`,
          impact: {
            revenueImpact: potentialImpact,
            volumeImpact: potentialVolume,
            cpaImpact: opportunity.cpaAdvantage,
            implementationEffort: 'MEDIUM',
            timeToRealization: '2-4 weeks',
            riskLevel: 'LOW'
          },
          confidence: 0.8,
          urgency: 'MEDIUM',
          actionable: true,
          recommendations: [{
            action: 'SCALE_EFFICIENT_SEGMENT',
            description: `Increase budget allocation and bid aggressiveness for ${opportunity.segment}`,
            parameters: {
              segment: opportunity.segment,
              currentVolume: opportunity.volumeShare,
              targetVolume: potentialVolume,
              bidIncrease: 25
            },
            expectedOutcome: `Capture ${(potentialVolume * 100).toFixed(1)}% more volume while maintaining superior CPA performance`,
            priority: 80,
            implementationSteps: [
              `Increase bids for ${opportunity.segment} by 25%`,
              'Monitor CPA changes to ensure efficiency is maintained',
              'Gradually increase budget allocation',
              'Expand targeting within this high-performing segment'
            ]
          }],
          supportingData: {
            metrics: {
              currentCpa: opportunity.currentCpa,
              averageCpa: opportunity.averageCpa,
              volumeShare: opportunity.volumeShare,
              efficiency: opportunity.efficiency
            },
            charts: [],
            statisticalTests: [],
            timeframe: {
              start: this.data[0]?.date || new Date(),
              end: this.data[this.data.length - 1]?.date || new Date()
            }
          },
          timestamp: new Date()
        });
      });
  }
  
  private generateBudgetOptimizationInsights(): void {
    // Analyze budget allocation efficiency across dimensions
    const budgetAnalysis = this.analyzeBudgetAllocation();
    
    // Find overspending segments (high budget, poor performance)
    const overspendingSegments = budgetAnalysis.filter(seg => 
      seg.budgetShare > 0.1 && seg.cpaRatio > 1.3 // >10% budget, >30% worse CPA
    );
    
    // Find underspending segments (low budget, great performance)
    const underspendingSegments = budgetAnalysis.filter(seg => 
      seg.budgetShare < 0.05 && seg.cpaRatio < 0.8 // <5% budget, >20% better CPA
    );
    
    if (overspendingSegments.length > 0 || underspendingSegments.length > 0) {
      const totalReallocation = overspendingSegments.reduce((sum, seg) => sum + seg.budget * 0.3, 0);
      
      this.insights.push({
        id: `budget_optimization_${Date.now()}`,
        type: 'BUDGET_OPTIMIZATION',
        category: 'COST_OPTIMIZATION',
        title: 'Budget Reallocation Opportunity Identified',
        description: `Found ${overspendingSegments.length} overspending segments (${(overspendingSegments.reduce((sum, s) => sum + s.budgetShare, 0) * 100).toFixed(1)}% of budget) and ${underspendingSegments.length} underspending high-performers.`,
        impact: {
          revenueImpact: totalReallocation * 0.2, // Estimated 20% efficiency gain
          volumeImpact: 0,
          cpaImpact: -15, // Estimated 15% CPA improvement
          implementationEffort: 'MEDIUM',
          timeToRealization: '2-3 weeks',
          riskLevel: 'MEDIUM'
        },
        confidence: 0.75,
        urgency: 'MEDIUM',
        actionable: true,
        recommendations: [{
          action: 'REALLOCATE_BUDGET',
          description: 'Shift budget from underperforming to high-performing segments',
          parameters: {
            fromSegments: overspendingSegments.map(s => s.segment),
            toSegments: underspendingSegments.map(s => s.segment),
            totalReallocation: totalReallocation
          },
          expectedOutcome: `Improve overall CPA by approximately 15% while maintaining volume`,
          priority: 85,
          implementationSteps: [
            'Reduce bids/budgets on overspending segments by 30%',
            'Increase bids/budgets on underspending segments by 50%',
            'Monitor performance changes over 2-week period',
            'Fine-tune allocations based on results'
          ]
        }],
        supportingData: {
          metrics: {
            overspendingBudget: overspendingSegments.reduce((sum, s) => sum + s.budget, 0),
            underspendingBudget: underspendingSegments.reduce((sum, s) => sum + s.budget, 0),
            reallocationAmount: totalReallocation
          },
          charts: [],
          statisticalTests: [],
          timeframe: {
            start: this.data[0]?.date || new Date(),
            end: this.data[this.data.length - 1]?.date || new Date()
          }
        },
        timestamp: new Date()
      });
    }
  }
  
  private detectAudienceShifts(): void {
    // Analyze changes in audience composition over time
    if (this.data.length < 100) return; // Need sufficient data
    
    const timeSegments = this.splitDataByTime(2); // Split into 2 time periods
    if (timeSegments.length < 2) return;
    
    const [earlierData, recentData] = timeSegments;
    
    // Analyze demographic shifts
    const demographicShifts = this.detectDemographicShifts(earlierData, recentData);
    
    demographicShifts.forEach(shift => {
      this.insights.push({
        id: `audience_shift_${shift.dimension}`,
        type: 'AUDIENCE_SHIFT',
        category: 'STRATEGIC_PLANNING',
        title: `Audience Composition Shift in ${shift.dimension}`,
        description: `${shift.dimension} audience has shifted significantly. ${shift.direction === 'increase' ? 'Increased' : 'Decreased'} representation of ${shift.value} by ${Math.abs(shift.change * 100).toFixed(1)} percentage points.`,
        impact: {
          revenueImpact: Math.abs(shift.impact),
          volumeImpact: shift.volumeChange,
          cpaImpact: shift.cpaImpact,
          implementationEffort: 'MEDIUM',
          timeToRealization: '2-4 weeks',
          riskLevel: Math.abs(shift.change) > 0.2 ? 'HIGH' : 'MEDIUM'
        },
        confidence: shift.confidence,
        urgency: Math.abs(shift.change) > 0.25 ? 'HIGH' : 'MEDIUM',
        actionable: true,
        recommendations: [{
          action: 'ADAPT_TO_AUDIENCE_SHIFT',
          description: `Adjust targeting and creative strategy to align with audience composition changes`,
          parameters: {
            dimension: shift.dimension,
            changingValue: shift.value,
            direction: shift.direction
          },
          expectedOutcome: 'Maintain performance despite audience composition changes',
          priority: 75,
          implementationSteps: [
            'Review and update audience targeting settings',
            'Adapt creative messaging to new audience composition',
            'Test landing page optimization for shifting demographics',
            'Monitor performance metrics for continued optimization'
          ]
        }],
        supportingData: {
          metrics: {
            earlierComposition: shift.earlierShare,
            recentComposition: shift.recentShare,
            change: shift.change
          },
          charts: [],
          statisticalTests: [{
            testType: 'Chi-Square Test for Composition Change',
            pValue: shift.pValue,
            result: 'Significant audience composition shift detected'
          }],
          timeframe: {
            start: earlierData[0]?.date || new Date(),
            end: recentData[recentData.length - 1]?.date || new Date()
          }
        },
        timestamp: new Date()
      });
    });
  }
  
  private generateRiskAlerts(): void {
    // High-spend zero-conversion segments
    const zeroConversionSegments = this.identifyZeroConversionSegments();
    
    zeroConversionSegments.forEach(segment => {
      if (segment.spend > 500) { // Only flag significant spend
        this.insights.push({
          id: `risk_zero_conversion_${segment.name}`,
          type: 'RISK_ALERT',
          category: 'RISK_MANAGEMENT',
          title: `Zero Conversion Spending Alert: ${segment.name}`,
          description: `${segment.name} has spent $${segment.spend.toFixed(0)} with ${segment.volume} clicks but zero conversions over ${segment.days} days.`,
          impact: {
            revenueImpact: segment.spend * -1, // Money at risk
            volumeImpact: segment.volume,
            cpaImpact: 0,
            implementationEffort: 'LOW',
            timeToRealization: 'Immediate',
            riskLevel: 'HIGH'
          },
          confidence: 0.95,
          urgency: segment.spend > 2000 ? 'CRITICAL' : 'HIGH',
          actionable: true,
          recommendations: [{
            action: 'PAUSE_ZERO_CONVERSION_SEGMENT',
            description: 'Immediately pause or significantly reduce spending on this non-converting segment',
            parameters: {
              segment: segment.name,
              currentSpend: segment.spend,
              recommendedAction: segment.spend > 2000 ? 'PAUSE' : 'REDUCE_50_PERCENT'
            },
            expectedOutcome: `Save $${(segment.spend * 0.9).toFixed(0)} in wasted spend`,
            priority: 95,
            implementationSteps: [
              segment.spend > 2000 ? 'Immediately pause all traffic to this segment' : 'Reduce bids by 50%',
              'Investigate conversion tracking issues',
              'Review landing page and user experience',
              'Test alternative approaches before resuming full spend'
            ]
          }],
          supportingData: {
            metrics: {
              totalSpend: segment.spend,
              totalVolume: segment.volume,
              daysSinceConversion: segment.days
            },
            charts: [],
            statisticalTests: [],
            timeframe: {
              start: segment.startDate,
              end: segment.endDate
            }
          },
          timestamp: new Date()
        });
      }
    });
  }
  
  private analyzeChannelPerformance(): void {
    // Analyze relative channel performance
    const channelAnalysis = this.getChannelPerformanceComparison();
    
    // Find significantly underperforming channels
    const underperformingChannels = channelAnalysis.filter(channel => 
      channel.cpaRatio > 1.5 && channel.volumeShare > 0.05 // >50% worse CPA, >5% volume
    );
    
    underperformingChannels.forEach(channel => {
      const wastedSpend = channel.spend * (channel.cpaRatio - 1) / channel.cpaRatio;
      
      this.insights.push({
        id: `channel_underperformance_${channel.name}`,
        type: 'CHANNEL_PERFORMANCE',
        category: 'COST_OPTIMIZATION',
        title: `Underperforming Channel: ${channel.name}`,
        description: `${channel.name} has ${((channel.cpaRatio - 1) * 100).toFixed(1)}% worse CPA than average while consuming ${(channel.volumeShare * 100).toFixed(1)}% of total budget.`,
        impact: {
          revenueImpact: wastedSpend,
          volumeImpact: channel.volume,
          cpaImpact: channel.avgCpa - channel.benchmarkCpa,
          implementationEffort: 'MEDIUM',
          timeToRealization: '1-3 weeks',
          riskLevel: 'MEDIUM'
        },
        confidence: 0.8,
        urgency: wastedSpend > 1000 ? 'HIGH' : 'MEDIUM',
        actionable: true,
        recommendations: [{
          action: 'OPTIMIZE_CHANNEL_PERFORMANCE',
          description: `Improve ${channel.name} performance through targeting refinement and bid optimization`,
          parameters: {
            channel: channel.name,
            currentCpa: channel.avgCpa,
            targetCpa: channel.benchmarkCpa,
            recommendedBidReduction: Math.min(30, (channel.cpaRatio - 1) * 100 / 2)
          },
          expectedOutcome: `Reduce ${channel.name} CPA by ${((channel.cpaRatio - 1) * 50).toFixed(1)}% toward benchmark level`,
          priority: 80,
          implementationSteps: [
            `Reduce ${channel.name} bids by ${Math.min(30, (channel.cpaRatio - 1) * 100 / 2).toFixed(0)}%`,
            'Analyze audience quality and targeting settings',
            'Review creative performance specific to this channel',
            'Consider reallocating budget to better-performing channels'
          ]
        }],
        supportingData: {
          metrics: {
            channelCpa: channel.avgCpa,
            benchmarkCpa: channel.benchmarkCpa,
            wastedSpend: wastedSpend
          },
          charts: [],
          statisticalTests: [],
          timeframe: {
            start: this.data[0]?.date || new Date(),
            end: this.data[this.data.length - 1]?.date || new Date()
          }
        },
        timestamp: new Date()
      });
    });
  }
  
  private identifyScalingOpportunities(): void {
    // Find segments that could be scaled up
    const scalingOpportunities = this.findScalingOpportunities();
    
    scalingOpportunities.slice(0, 3).forEach(opportunity => {
      this.insights.push({
        id: `scaling_${opportunity.segment}`,
        type: 'SCALING_OPPORTUNITY',
        category: 'GROWTH_OPPORTUNITY',
        title: `Scaling Opportunity: ${opportunity.segment}`,
        description: `${opportunity.segment} shows excellent performance (${opportunity.performance}% better than target) with growth potential of ${opportunity.scalingPotential}x.`,
        impact: {
          revenueImpact: opportunity.revenueGrowthPotential,
          volumeImpact: opportunity.volumeGrowthPotential,
          cpaImpact: 0,
          implementationEffort: 'MEDIUM',
          timeToRealization: '3-6 weeks',
          riskLevel: 'LOW'
        },
        confidence: 0.7,
        urgency: 'MEDIUM',
        actionable: true,
        recommendations: [{
          action: 'SCALE_HIGH_PERFORMER',
          description: `Gradually increase investment in ${opportunity.segment} to capture growth potential`,
          parameters: {
            segment: opportunity.segment,
            currentInvestment: opportunity.currentSpend,
            targetInvestment: opportunity.targetSpend,
            scalingFactor: opportunity.scalingPotential
          },
          expectedOutcome: `Increase volume by ${opportunity.scalingPotential}x while maintaining excellent CPA performance`,
          priority: 70,
          implementationSteps: [
            'Increase bids gradually (10% per week) to test scalability',
            'Expand targeting within this high-performing segment',
            'Monitor CPA closely to ensure efficiency is maintained',
            'Increase budget allocation progressively based on results'
          ]
        }],
        supportingData: {
          metrics: {
            currentPerformance: opportunity.performance,
            scalingPotential: opportunity.scalingPotential,
            currentSpend: opportunity.currentSpend
          },
          charts: [],
          statisticalTests: [],
          timeframe: {
            start: this.data[0]?.date || new Date(),
            end: this.data[this.data.length - 1]?.date || new Date()
          }
        },
        timestamp: new Date()
      });
    });
  }
  
  private detectQualityDegradation(): void {
    // Detect declining conversion rates over time
    const conversionTrend = this.analyzeConversionRateTrend();
    
    if (conversionTrend.isDecreasing && conversionTrend.significance > 0.05) {
      const projectedMonthlyImpact = Math.abs(conversionTrend.slope) * 30 * this.data.length;
      
      this.insights.push({
        id: `quality_degradation_${Date.now()}`,
        type: 'QUALITY_DEGRADATION',
        category: 'RISK_MANAGEMENT',
        title: 'Conversion Rate Degradation Detected',
        description: `Conversion rates have been declining by ${Math.abs(conversionTrend.slope * 100).toFixed(3)}% per day over the analysis period.`,
        impact: {
          revenueImpact: projectedMonthlyImpact * this.config.targetCpa,
          volumeImpact: this.data.reduce((sum, row) => sum + (row.volume || 0), 0),
          cpaImpact: projectedMonthlyImpact / this.data.reduce((sum, row) => sum + row.salesConversions, 0) * this.config.targetCpa,
          implementationEffort: 'HIGH',
          timeToRealization: '2-4 weeks',
          riskLevel: 'HIGH'
        },
        confidence: conversionTrend.confidence,
        urgency: 'HIGH',
        actionable: true,
        recommendations: [{
          action: 'INVESTIGATE_QUALITY_DECLINE',
          description: 'Conduct comprehensive investigation into factors causing conversion rate decline',
          parameters: {
            declineRate: conversionTrend.slope,
            projectedImpact: projectedMonthlyImpact
          },
          expectedOutcome: 'Identify and resolve factors causing quality degradation',
          priority: 90,
          implementationSteps: [
            'Review recent changes to landing pages, forms, or conversion flows',
            'Analyze traffic quality changes by source and channel',
            'Check for technical issues with conversion tracking',
            'Conduct user experience audit and testing',
            'Implement corrective measures based on findings'
          ]
        }],
        supportingData: {
          metrics: {
            dailyDecline: conversionTrend.slope,
            projectedMonthlyImpact: projectedMonthlyImpact,
            confidence: conversionTrend.confidence
          },
          charts: [],
          statisticalTests: [{
            testType: 'Linear Regression Trend Analysis',
            pValue: 1 - conversionTrend.confidence,
            result: 'Significant decreasing trend in conversion rates'
          }],
          timeframe: {
            start: this.data[0]?.date || new Date(),
            end: this.data[this.data.length - 1]?.date || new Date()
          }
        },
        timestamp: new Date()
      });
    }
  }
  
  // ===== HELPER METHODS =====
  
  private aggregateByPeriod(period: 'day' | 'week' | 'month'): Array<{
    date: Date;
    cpa: number;
    conversionRate: number;
    totalRevenue: number;
    totalVolume: number;
    totalSales: number;
  }> {
    const groupedData = new Map<string, CampaignData[]>();
    
    this.data.forEach(row => {
      let periodKey: string;
      const date = new Date(row.date);
      
      switch (period) {
        case 'day':
          periodKey = date.toISOString().split('T')[0];
          break;
        case 'week':
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          periodKey = weekStart.toISOString().split('T')[0];
          break;
        case 'month':
          periodKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
          break;
      }
      
      if (!groupedData.has(periodKey)) {
        groupedData.set(periodKey, []);
      }
      groupedData.get(periodKey)!.push(row);
    });
    
    return Array.from(groupedData.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([periodKey, periodData]) => {
        const metrics = calculateEnhancedMetrics(periodData, this.config.targetCpa);
        return {
          date: new Date(periodKey),
          cpa: metrics.currentCpa,
          conversionRate: metrics.conversionRate,
          totalRevenue: metrics.totalRevenue,
          totalVolume: metrics.totalVolume,
          totalSales: metrics.totalSales
        };
      });
  }
  
  private detectStatisticalAnomalies(
    values: number[], 
    metricName: string
  ): Array<{
    index: number;
    value: number;
    expected: number;
    confidence: number;
  }> {
    if (values.length < 7) return [];
    
    const anomalies: Array<{
      index: number;
      value: number;
      expected: number;
      confidence: number;
    }> = [];
    
    // Use rolling average as baseline
    const windowSize = Math.min(7, Math.floor(values.length / 3));
    
    for (let i = windowSize; i < values.length; i++) {
      const window = values.slice(Math.max(0, i - windowSize), i);
      const mean = window.reduce((sum, val) => sum + val, 0) / window.length;
      const stdDev = Math.sqrt(
        window.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / window.length
      );
      
      const currentValue = values[i];
      const zScore = stdDev > 0 ? Math.abs(currentValue - mean) / stdDev : 0;
      
      // Flag as anomaly if z-score > 2 (95% confidence)
      if (zScore > 2) {
        anomalies.push({
          index: i,
          value: currentValue,
          expected: mean,
          confidence: Math.min(0.99, (zScore - 2) / 3 + 0.95)
        });
      }
    }
    
    return anomalies;
  }
  
  private detectTrendChange(
    data: Array<{ x: number; y: number }>, 
    metricName: string
  ): {
    direction: 'increasing' | 'decreasing' | 'stable';
    slope: number;
    confidence: number;
    r2: number;
    pValue: number;
  } | null {
    if (data.length < 7) return null;
    
    // Simple linear regression
    const n = data.length;
    const sumX = data.reduce((sum, point) => sum + point.x, 0);
    const sumY = data.reduce((sum, point) => sum + point.y, 0);
    const sumXY = data.reduce((sum, point) => sum + point.x * point.y, 0);
    const sumXX = data.reduce((sum, point) => sum + point.x * point.x, 0);
    const sumYY = data.reduce((sum, point) => sum + point.y * point.y, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Calculate R-squared
    const meanY = sumY / n;
    const ssTotal = data.reduce((sum, point) => sum + Math.pow(point.y - meanY, 2), 0);
    const ssResidual = data.reduce((sum, point) => {
      const predicted = slope * point.x + intercept;
      return sum + Math.pow(point.y - predicted, 2);
    }, 0);
    const r2 = ssTotal > 0 ? 1 - (ssResidual / ssTotal) : 0;
    
    // Simple significance test (t-test approximation)
    const standardError = Math.sqrt(ssResidual / (n - 2)) / Math.sqrt(sumXX - sumX * sumX / n);
    const tStatistic = Math.abs(slope / standardError);
    
    let pValue = 0.5;
    if (tStatistic > 2.576) pValue = 0.01;
    else if (tStatistic > 1.96) pValue = 0.05;
    else if (tStatistic > 1.645) pValue = 0.10;
    else pValue = 0.20;
    
    if (pValue > 0.1) return null; // Not significant
    
    const direction: 'increasing' | 'decreasing' | 'stable' = 
      Math.abs(slope) < 0.01 ? 'stable' : slope > 0 ? 'increasing' : 'decreasing';
    
    return {
      direction,
      slope,
      confidence: 1 - pValue,
      r2,
      pValue
    };
  }
  
  private analyzeByDayOfWeek(): Array<{
    day: string;
    cpa: number;
    conversionRate: number;
    volume: number;
    revenue: number;
  }> {
    const dayData = new Map<string, CampaignData[]>();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    this.data.forEach(row => {
      const dayName = dayNames[new Date(row.date).getDay()];
      if (!dayData.has(dayName)) {
        dayData.set(dayName, []);
      }
      dayData.get(dayName)!.push(row);
    });
    
    return Array.from(dayData.entries()).map(([day, data]) => {
      const metrics = calculateEnhancedMetrics(data, this.config.targetCpa);
      return {
        day,
        cpa: metrics.currentCpa,
        conversionRate: metrics.conversionRate,
        volume: metrics.totalVolume,
        revenue: metrics.totalRevenue
      };
    });
  }
  
  private analyzeByHourOfDay(): Array<{
    hour: string;
    cpa: number;
    conversionRate: number;
    volume: number;
    revenue: number;
  }> {
    const hourData = new Map<string, CampaignData[]>();
    
    this.data.forEach(row => {
      const hour = new Date(row.date).getHours().toString();
      if (!hourData.has(hour)) {
        hourData.set(hour, []);
      }
      hourData.get(hour)!.push(row);
    });
    
    return Array.from(hourData.entries()).map(([hour, data]) => {
      const metrics = calculateEnhancedMetrics(data, this.config.targetCpa);
      return {
        hour,
        cpa: metrics.currentCpa,
        conversionRate: metrics.conversionRate,
        volume: metrics.totalVolume,
        revenue: metrics.totalRevenue
      };
    });
  }
  
  private identifySignificantPatterns(
    data: Array<{ [key: string]: any }>, 
    type: string
  ): Array<{
    dimension: string;
    type: 'strong' | 'weak';
    metric: string;
    value: number;
    average: number;
    deviation: number;
    impact: number;
    volume: number;
    confidence: number;
    cpaImpact?: number;
    pValue?: number;
  }> {
    const patterns: Array<{
      dimension: string;
      type: 'strong' | 'weak';
      metric: string;
      value: number;
      average: number;
      deviation: number;
      impact: number;
      volume: number;
      confidence: number;
      cpaImpact?: number;
      pValue?: number;
    }> = [];
    
    // Calculate averages
    const avgCpa = data.reduce((sum, item) => sum + item.cpa, 0) / data.length;
    const avgConversionRate = data.reduce((sum, item) => sum + item.conversionRate, 0) / data.length;
    
    data.forEach(item => {
      const dimensionValue = type === 'day_of_week' ? item.day : item.hour;
      
      // Check CPA patterns
      const cpaDeviation = ((item.cpa - avgCpa) / avgCpa) * 100;
      if (Math.abs(cpaDeviation) > 15) { // >15% deviation
        patterns.push({
          dimension: dimensionValue,
          type: cpaDeviation < 0 ? 'strong' : 'weak',
          metric: 'cpa',
          value: item.cpa,
          average: avgCpa,
          deviation: cpaDeviation,
          impact: Math.abs(cpaDeviation) * item.revenue / 100,
          volume: item.volume,
          confidence: Math.min(0.9, Math.abs(cpaDeviation) / 20),
          cpaImpact: avgCpa - item.cpa
        });
      }
      
      // Check conversion rate patterns
      const conversionDeviation = ((item.conversionRate - avgConversionRate) / avgConversionRate) * 100;
      if (Math.abs(conversionDeviation) > 20) { // >20% deviation
        patterns.push({
          dimension: dimensionValue,
          type: conversionDeviation > 0 ? 'strong' : 'weak',
          metric: 'conversion_rate',
          value: item.conversionRate,
          average: avgConversionRate,
          deviation: conversionDeviation,
          impact: Math.abs(conversionDeviation) * item.volume * 0.01,
          volume: item.volume,
          confidence: Math.min(0.9, Math.abs(conversionDeviation) / 30)
        });
      }
    });
    
    return patterns.sort((a, b) => b.impact - a.impact);
  }
  
  private analyzeSegmentEfficiency(): Array<{
    segment: string;
    efficiency: number; // Ratio compared to average
    currentCpa: number;
    averageCpa: number;
    cpaAdvantage: number;
    volumeShare: number;
    revenue: number;
  }> {
    // Group by state as an example
    const stateData = new Map<string, CampaignData[]>();
    
    this.data.forEach(row => {
      const state = row.state || 'Unknown';
      if (!stateData.has(state)) {
        stateData.set(state, []);
      }
      stateData.get(state)!.push(row);
    });
    
    const overallMetrics = calculateEnhancedMetrics(this.data, this.config.targetCpa);
    const totalVolume = overallMetrics.totalVolume;
    
    return Array.from(stateData.entries())
      .map(([state, data]) => {
        const metrics = calculateEnhancedMetrics(data, this.config.targetCpa);
        const efficiency = overallMetrics.currentCpa > 0 ? overallMetrics.currentCpa / metrics.currentCpa : 1;
        
        return {
          segment: `State: ${state}`,
          efficiency,
          currentCpa: metrics.currentCpa,
          averageCpa: overallMetrics.currentCpa,
          cpaAdvantage: overallMetrics.currentCpa - metrics.currentCpa,
          volumeShare: totalVolume > 0 ? metrics.totalVolume / totalVolume : 0,
          revenue: metrics.totalRevenue
        };
      })
      .filter(seg => seg.volumeShare > 0.001); // Filter out tiny segments
  }
  
  private analyzeBudgetAllocation(): Array<{
    segment: string;
    budget: number;
    budgetShare: number;
    cpaRatio: number; // Ratio to average CPA
  }> {
    // Simplified budget analysis - in real implementation, would use actual budget data
    const stateData = new Map<string, CampaignData[]>();
    
    this.data.forEach(row => {
      const state = row.state || 'Unknown';
      if (!stateData.has(state)) {
        stateData.set(state, []);
      }
      stateData.get(state)!.push(row);
    });
    
    const totalRevenue = this.data.reduce((sum, row) => sum + row.revenue, 0);
    const overallMetrics = calculateEnhancedMetrics(this.data, this.config.targetCpa);
    
    return Array.from(stateData.entries())
      .map(([state, data]) => {
        const metrics = calculateEnhancedMetrics(data, this.config.targetCpa);
        return {
          segment: `State: ${state}`,
          budget: metrics.totalRevenue,
          budgetShare: metrics.totalRevenue / totalRevenue,
          cpaRatio: overallMetrics.currentCpa > 0 ? metrics.currentCpa / overallMetrics.currentCpa : 1
        };
      })
      .filter(seg => seg.budgetShare > 0.01); // Filter out segments <1% of budget
  }
  
  private splitDataByTime(segments: number): CampaignData[][] {
    if (this.data.length < segments * 20) return []; // Need sufficient data per segment
    
    const sortedData = [...this.data].sort((a, b) => a.date.getTime() - b.date.getTime());
    const segmentSize = Math.floor(sortedData.length / segments);
    
    const timeSegments: CampaignData[][] = [];
    for (let i = 0; i < segments; i++) {
      const startIndex = i * segmentSize;
      const endIndex = i === segments - 1 ? sortedData.length : (i + 1) * segmentSize;
      timeSegments.push(sortedData.slice(startIndex, endIndex));
    }
    
    return timeSegments;
  }
  
  private detectDemographicShifts(
    earlierData: CampaignData[], 
    recentData: CampaignData[]
  ): Array<{
    dimension: string;
    value: string;
    direction: 'increase' | 'decrease';
    change: number; // Percentage point change
    earlierShare: number;
    recentShare: number;
    confidence: number;
    impact: number;
    volumeChange: number;
    cpaImpact: number;
    pValue: number;
  }> {
    const shifts: Array<{
      dimension: string;
      value: string;
      direction: 'increase' | 'decrease';
      change: number;
      earlierShare: number;
      recentShare: number;
      confidence: number;
      impact: number;
      volumeChange: number;
      cpaImpact: number;
      pValue: number;
    }> = [];
    
    // Analyze state composition changes
    const dimensions = ['state', 'age', 'deviceType'];
    
    dimensions.forEach(dimension => {
      const earlierComposition = this.getComposition(earlierData, dimension as keyof CampaignData);
      const recentComposition = this.getComposition(recentData, dimension as keyof CampaignData);
      
      // Find values present in both periods
      const commonValues = Object.keys(earlierComposition).filter(val => 
        recentComposition[val] !== undefined
      );
      
      commonValues.forEach(value => {
        const earlierShare = earlierComposition[value] || 0;
        const recentShare = recentComposition[value] || 0;
        const change = recentShare - earlierShare;
        
        if (Math.abs(change) > 0.05) { // >5 percentage point change
          // Chi-square test for significance
          const observed = [
            [recentShare * recentData.length, (1 - recentShare) * recentData.length],
            [earlierShare * earlierData.length, (1 - earlierShare) * earlierData.length]
          ];
          
          const testResult = chiSquareTest(observed);
          
          if (testResult.isSignificant) {
            shifts.push({
              dimension,
              value,
              direction: change > 0 ? 'increase' : 'decrease',
              change,
              earlierShare,
              recentShare,
              confidence: 1 - testResult.pValue,
              impact: Math.abs(change) * recentData.length * this.config.targetCpa,
              volumeChange: Math.abs(change) * recentData.length,
              cpaImpact: 0, // Simplified - would calculate actual CPA impact
              pValue: testResult.pValue
            });
          }
        }
      });
    });
    
    return shifts.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  }
  
  private getComposition(data: CampaignData[], dimension: keyof CampaignData): Record<string, number> {
    const counts = new Map<string, number>();
    let total = 0;
    
    data.forEach(row => {
      const value = (row[dimension] as string) || 'Unknown';
      counts.set(value, (counts.get(value) || 0) + 1);
      total++;
    });
    
    const composition: Record<string, number> = {};
    counts.forEach((count, value) => {
      composition[value] = count / total;
    });
    
    return composition;
  }
  
  private identifyZeroConversionSegments(): Array<{
    name: string;
    spend: number;
    volume: number;
    days: number;
    startDate: Date;
    endDate: Date;
  }> {
    // Group by state and identify zero-conversion segments
    const stateData = new Map<string, CampaignData[]>();
    
    this.data.forEach(row => {
      const state = row.state || 'Unknown';
      if (!stateData.has(state)) {
        stateData.set(state, []);
      }
      stateData.get(state)!.push(row);
    });
    
    return Array.from(stateData.entries())
      .map(([state, data]) => {
        const totalSales = data.reduce((sum, row) => sum + row.salesConversions, 0);
        
        if (totalSales === 0) {
          const sortedData = data.sort((a, b) => a.date.getTime() - b.date.getTime());
          const daysDiff = Math.ceil(
            (sortedData[sortedData.length - 1].date.getTime() - sortedData[0].date.getTime()) / 
            (1000 * 60 * 60 * 24)
          );
          
          return {
            name: `State: ${state}`,
            spend: data.reduce((sum, row) => sum + row.revenue, 0),
            volume: data.reduce((sum, row) => sum + (row.volume || 0), 0),
            days: daysDiff,
            startDate: sortedData[0].date,
            endDate: sortedData[sortedData.length - 1].date
          };
        }
        return null;
      })
      .filter((segment): segment is NonNullable<typeof segment> => segment !== null)
      .sort((a, b) => b.spend - a.spend);
  }
  
  private getChannelPerformanceComparison(): Array<{
    name: string;
    avgCpa: number;
    benchmarkCpa: number;
    cpaRatio: number;
    volumeShare: number;
    spend: number;
    volume: number;
  }> {
    // Group by advertising source/channel
    const channelData = new Map<string, CampaignData[]>();
    
    this.data.forEach(row => {
      const channel = row.advertisingSource || row.channel || 'Unknown';
      if (!channelData.has(channel)) {
        channelData.set(channel, []);
      }
      channelData.get(channel)!.push(row);
    });
    
    const overallMetrics = calculateEnhancedMetrics(this.data, this.config.targetCpa);
    const totalVolume = overallMetrics.totalVolume;
    
    return Array.from(channelData.entries())
      .map(([channel, data]) => {
        const metrics = calculateEnhancedMetrics(data, this.config.targetCpa);
        return {
          name: channel,
          avgCpa: metrics.currentCpa,
          benchmarkCpa: overallMetrics.currentCpa,
          cpaRatio: overallMetrics.currentCpa > 0 ? metrics.currentCpa / overallMetrics.currentCpa : 1,
          volumeShare: totalVolume > 0 ? metrics.totalVolume / totalVolume : 0,
          spend: metrics.totalRevenue,
          volume: metrics.totalVolume
        };
      })
      .filter(channel => channel.volumeShare > 0.02); // Filter channels with <2% volume share
  }
  
  private findScalingOpportunities(): Array<{
    segment: string;
    performance: number; // % better than target
    scalingPotential: number; // Multiplier
    currentSpend: number;
    targetSpend: number;
    revenueGrowthPotential: number;
    volumeGrowthPotential: number;
  }> {
    // Find high-performing, low-volume segments
    const stateData = new Map<string, CampaignData[]>();
    
    this.data.forEach(row => {
      const state = row.state || 'Unknown';
      if (!stateData.has(state)) {
        stateData.set(state, []);
      }
      stateData.get(state)!.push(row);
    });
    
    const overallMetrics = calculateEnhancedMetrics(this.data, this.config.targetCpa);
    
    return Array.from(stateData.entries())
      .map(([state, data]) => {
        const metrics = calculateEnhancedMetrics(data, this.config.targetCpa);
        const performance = this.config.targetCpa > 0 ? 
          ((this.config.targetCpa - metrics.currentCpa) / this.config.targetCpa) * 100 : 0;
        
        // Only consider segments performing significantly better than target
        if (performance > 20 && metrics.totalVolume > 10) {
          const volumeShare = metrics.totalVolume / overallMetrics.totalVolume;
          const scalingPotential = Math.min(5, 0.1 / volumeShare); // Scale to 10% of total volume max
          
          return {
            segment: `State: ${state}`,
            performance,
            scalingPotential,
            currentSpend: metrics.totalRevenue,
            targetSpend: metrics.totalRevenue * scalingPotential,
            revenueGrowthPotential: metrics.totalRevenue * (scalingPotential - 1),
            volumeGrowthPotential: metrics.totalVolume * (scalingPotential - 1)
          };
        }
        
        return null;
      })
      .filter((opportunity): opportunity is NonNullable<typeof opportunity> => opportunity !== null)
      .sort((a, b) => b.performance - a.performance);
  }
  
  private analyzeConversionRateTrend(): {
    isDecreasing: boolean;
    slope: number;
    confidence: number;
    significance: number;
  } {
    const dailyData = this.aggregateByPeriod('day');
    
    if (dailyData.length < 7) {
      return { isDecreasing: false, slope: 0, confidence: 0, significance: 1 };
    }
    
    const conversionData = dailyData.map((d, i) => ({ x: i, y: d.conversionRate }));
    const trendResult = this.detectTrendChange(conversionData, 'conversion_rate');
    
    if (!trendResult) {
      return { isDecreasing: false, slope: 0, confidence: 0, significance: 1 };
    }
    
    return {
      isDecreasing: trendResult.direction === 'decreasing',
      slope: trendResult.slope,
      confidence: trendResult.confidence,
      significance: trendResult.pValue
    };
  }
}

/**
 * Generate automated insights from campaign data
 */
export function generateAutomatedInsights(
  data: CampaignData[],
  config: AnalysisConfig
): AutomatedInsight[] {
  const engine = new InsightDetectionEngine(data, config);
  return engine.generateInsights();
}

export default {
  InsightDetectionEngine,
  generateAutomatedInsights
};
