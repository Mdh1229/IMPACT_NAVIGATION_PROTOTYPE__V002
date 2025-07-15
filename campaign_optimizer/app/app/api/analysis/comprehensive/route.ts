
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      uploadId, 
      targetCpa, 
      minCpaImprovement = 5,
      minVolumeCoverage = 5,
      selectedDimensions = ['state', 'advertisingSource'],
      analysisType = 'comprehensive'
    } = body;

    if (!uploadId) {
      return NextResponse.json(
        { error: 'uploadId is required' },
        { status: 400 }
      );
    }

    if (!targetCpa || targetCpa <= 0) {
      return NextResponse.json(
        { error: 'targetCpa is required and must be greater than 0' },
        { status: 400 }
      );
    }

    console.log('Starting comprehensive analysis for upload:', uploadId);

    // Get upload information
    const upload = await prisma.upload.findUnique({
      where: { id: uploadId },
      include: { partner: true }
    });

    if (!upload) {
      return NextResponse.json(
        { error: 'Upload not found' },
        { status: 404 }
      );
    }

    // Get campaign data for analysis
    const campaignData = await prisma.campaignData.findMany({
      where: { uploadId },
      orderBy: { dateEt: 'desc' }
    });

    if (campaignData.length === 0) {
      return NextResponse.json(
        { error: 'No campaign data found for this upload. Please process the data first.' },
        { status: 404 }
      );
    }

    console.log(`Analyzing ${campaignData.length} campaign data records`);

    // Create analysis record
    const analysis = await prisma.analysis.create({
      data: {
        uploadId,
        analysisType,
        status: 'running',
        targetCpa,
        minCpaImprovement,
        minVolumeCoverage,
        selectedDimensions,
        startedAt: new Date()
      }
    });

    // Perform basic analysis calculations
    const totalRevenue = campaignData.reduce((sum, row) => sum + Number(row.revenue), 0);
    const totalConversions = campaignData.reduce((sum, row) => sum + Number(row.disposSale), 0);
    const totalVolume = campaignData.length;
    const currentCpa = totalConversions > 0 ? totalRevenue / totalConversions : 0;
    const conversionRate = totalVolume > 0 ? (totalConversions / totalVolume) * 100 : 0;

    // Analyze by dimensions
    const dimensionAnalysis: any = {};
    
    for (const dimension of selectedDimensions) {
      const segments = new Map();
      
      for (const row of campaignData) {
        const value = (row as any)[dimension];
        if (value && value !== 'Unknown' && value !== '') {
          if (!segments.has(value)) {
            segments.set(value, {
              volume: 0,
              revenue: 0,
              conversions: 0,
              records: []
            });
          }
          
          const segment = segments.get(value);
          segment.volume += 1;
          segment.revenue += Number(row.revenue);
          segment.conversions += Number(row.disposSale);
          segment.records.push(row);
        }
      }

      // Calculate metrics for each segment
      const segmentResults = Array.from(segments.entries()).map(([value, data]: [string, any]) => {
        const cpa = data.conversions > 0 ? data.revenue / data.conversions : 0;
        const volumePercent = (data.volume / totalVolume) * 100;
        const conversionRate = data.volume > 0 ? (data.conversions / data.volume) * 100 : 0;
        
        return {
          value,
          volume: data.volume,
          volumePercent,
          revenue: data.revenue,
          conversions: data.conversions,
          cpa,
          conversionRate,
          cpaDifference: cpa - targetCpa,
          cpaDifferencePercent: targetCpa > 0 ? ((cpa - targetCpa) / targetCpa) * 100 : 0,
          meetsVolumeThreshold: volumePercent >= minVolumeCoverage,
          meetsImprovementThreshold: Math.abs(cpa - targetCpa) >= (targetCpa * minCpaImprovement / 100)
        };
      });

      dimensionAnalysis[dimension] = segmentResults.sort((a, b) => b.volume - a.volume);
    }

    // Generate recommendations
    const recommendations = [];
    let recommendationCounter = 0;

    for (const dimension of selectedDimensions) {
      const segments = dimensionAnalysis[dimension];
      
      for (const segment of segments) {
        if (segment.meetsVolumeThreshold && segment.meetsImprovementThreshold) {
          let recommendationType;
          let bidAdjustment;
          let priority;
          let riskLevel;
          
          if (segment.cpa < targetCpa) {
            // CPA is below target - recommend increasing bids
            const improvementPct = Math.abs(segment.cpaDifferencePercent);
            bidAdjustment = Math.min(improvementPct / 2, 50); // Cap at 50%
            recommendationType = 'increase_bid';
            priority = improvementPct > 20 ? 'high' : improvementPct > 10 ? 'medium' : 'low';
            riskLevel = bidAdjustment > 30 ? 'MODERATE' : 'SAFE';
          } else {
            // CPA is above target - recommend decreasing bids or pausing
            const excessPct = segment.cpaDifferencePercent;
            bidAdjustment = -Math.min(excessPct / 2, 50); // Cap at -50%
            recommendationType = excessPct > 50 ? 'pause_segment' : 'decrease_bid';
            priority = excessPct > 50 ? 'critical' : excessPct > 25 ? 'high' : 'medium';
            riskLevel = excessPct > 100 ? 'HIGH_RISK' : 'MODERATE';
          }

          const expectedConversions = Math.round(segment.conversions * (1 + bidAdjustment / 200)); // Conservative estimate
          const expectedVolume = Math.round(segment.volume * (1 + bidAdjustment / 300)); // Conservative volume estimate
          const expectedConversionRate = expectedVolume > 0 ? (expectedConversions / expectedVolume) * 100 : segment.conversionRate;
          const expectedCpaChange = (segment.cpa * bidAdjustment / 100);
          
          const businessPriorityScore = Math.min(
            100,
            (segment.volumePercent * 0.3) + 
            (Math.abs(segment.cpaDifferencePercent) * 0.4) + 
            (segment.conversionRate * 0.3)
          );

          recommendations.push({
            analysisId: analysis.id,
            category: 'bid_adjustment',
            type: recommendationType,
            priority,
            title: `${recommendationType === 'increase_bid' ? 'Increase' : 'Decrease'} Bids for ${dimension}: ${segment.value}`,
            description: `Current CPA of $${segment.cpa.toFixed(2)} is ${segment.cpa > targetCpa ? 'above' : 'below'} target of $${targetCpa}`,
            segmentDescription: `${dimension} = "${segment.value}" (${segment.volume} records, ${segment.volumePercent.toFixed(1)}% of volume)`,
            implementation: `${recommendationType === 'increase_bid' ? 'Increase' : 'Decrease'} bids by ${Math.abs(bidAdjustment).toFixed(1)}% for ${dimension} targeting "${segment.value}"`,
            currentCpa: segment.cpa,
            currentVolume: segment.volume,
            currentConversions: segment.conversions,
            currentConversionRate: segment.conversionRate,
            targetCpa: targetCpa,
            expectedVolume: expectedVolume,
            expectedConversions: expectedConversions,
            expectedConversionRate: expectedConversionRate,
            bidAdjustmentPct: bidAdjustment,
            expectedCpaChange: expectedCpaChange,
            expectedImpact: `Expected to ${recommendationType === 'increase_bid' ? 'increase volume and maintain' : 'improve'} CPA efficiency`,
            businessPriorityScore: businessPriorityScore,
            riskLevel,
            implementationDifficulty: 'LOW',
            volumeCoveragePercent: segment.volumePercent,
            sampleSize: segment.volume,
            affectedDimensions: [dimension]
          });
        }
      }
    }

    // Save recommendations to database
    if (recommendations.length > 0) {
      await prisma.recommendation.createMany({
        data: recommendations
      });
    }

    // Prepare analysis results
    const results = {
      overview: {
        totalRecords: totalVolume,
        totalRevenue,
        totalConversions,
        currentCpa,
        targetCpa,
        conversionRate,
        cpaDifference: currentCpa - targetCpa,
        cpaDifferencePercent: targetCpa > 0 ? ((currentCpa - targetCpa) / targetCpa) * 100 : 0
      },
      dimensionAnalysis,
      recommendations: recommendations.slice(0, 10) // Top 10 recommendations
    };

    // Generate auto insights
    const autoInsights = [];
    
    if (currentCpa > targetCpa) {
      autoInsights.push({
        type: 'performance_issue',
        priority: 'high',
        title: 'CPA Above Target',
        description: `Overall CPA of $${currentCpa.toFixed(2)} is ${((currentCpa - targetCpa) / targetCpa * 100).toFixed(1)}% above target`,
        impact: 'cost_efficiency',
        actionable: true
      });
    }

    if (recommendations.length > 0) {
      autoInsights.push({
        type: 'optimization_opportunity',
        priority: 'medium',
        title: `${recommendations.length} Optimization Opportunities Found`,
        description: `Analysis identified ${recommendations.length} actionable segments for bid optimization`,
        impact: 'performance_improvement',
        actionable: true
      });
    }

    // Update analysis with results
    await prisma.analysis.update({
      where: { id: analysis.id },
      data: {
        status: 'completed',
        completedAt: new Date(),
        results: results as any,
        autoInsights: autoInsights as any,
        totalSegments: Object.values(dimensionAnalysis).reduce((sum: number, segments: any) => sum + segments.length, 0),
        analyzedSegments: Object.values(dimensionAnalysis).reduce((sum: number, segments: any) => sum + segments.length, 0),
        significantSegments: recommendations.length,
        totalRecommendations: recommendations.length,
        totalInsights: autoInsights.length
      }
    });

    console.log(`Analysis completed: ${recommendations.length} recommendations generated`);

    return NextResponse.json({
      success: true,
      analysisId: analysis.id,
      results,
      recommendations: recommendations.slice(0, 10),
      insights: autoInsights,
      summary: {
        totalRecommendations: recommendations.length,
        totalInsights: autoInsights.length,
        analysisCompleted: true,
        processingTime: analysis.startedAt ? Date.now() - analysis.startedAt.getTime() : 0
      }
    });

  } catch (error) {
    console.error('Comprehensive analysis error:', error);
    return NextResponse.json(
      { 
        error: 'Analysis failed', 
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
