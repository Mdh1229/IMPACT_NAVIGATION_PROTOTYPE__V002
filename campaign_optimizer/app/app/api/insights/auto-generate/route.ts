
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { runComprehensiveAnalysis } from '@/lib/statistical-analysis';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { uploadId } = body;

    if (!uploadId) {
      return NextResponse.json(
        { error: 'uploadId is required' },
        { status: 400 }
      );
    }

    // Fetch campaign data
    const campaignData = await prisma.campaignData.findMany({
      where: { uploadId },
      orderBy: { createdAt: 'asc' },
      take: 5000 // Limit for performance
    });

    if (campaignData.length === 0) {
      return NextResponse.json(
        { error: 'No campaign data found for the provided upload ID' },
        { status: 404 }
      );
    }

    // Get upload metadata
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

    // Transform data for analysis
    const transformedData = campaignData.map(row => ({
      ...row,
      revenue: Number(row.revenue),
      volume: row.volume ?? 0,
      targetCpa: (row as any).targetCpa ? Number((row as any).targetCpa) : Number(upload.targetCpa) || 700,
      cpa: (row as any).cpa ? Number((row as any).cpa) : undefined,
      conversionRate: (row as any).conversionRate ? Number((row as any).conversionRate) : undefined
    }));

    // Auto-generate insights
    const insights = await generateAutomaticInsights(transformedData, upload);

    return NextResponse.json({
      success: true,
      insights,
      dataPoints: campaignData.length,
      metadata: {
        partnerName: upload.partner.name,
        vertical: upload.vertical,
        transactionType: upload.transactionType,
        targetCpa: upload.targetCpa
      }
    });

  } catch (error) {
    console.error('Auto insight generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate insights' },
      { status: 500 }
    );
  }
}

async function generateAutomaticInsights(campaignData: any[], upload: any) {
  const insights = [];

  // 1. Performance Overview
  const totalRevenue = campaignData.reduce((sum, row) => sum + row.revenue, 0);
  const totalVolume = campaignData.reduce((sum, row) => sum + row.volume, 0);
  const totalConversions = campaignData.reduce((sum, row) => sum + row.conversions, 0);
  const avgCpa = totalConversions > 0 ? totalRevenue / totalConversions : 0;
  const targetCpa = Number(upload.targetCpa) || 700;

  insights.push({
    type: 'performance_overview',
    title: 'Campaign Performance Summary',
    description: `Overall CPA is ${avgCpa > targetCpa ? 'above' : 'below'} target`,
    metrics: {
      totalRevenue,
      totalVolume,
      totalConversions,
      avgCpa,
      targetCpa,
      cpaVsTarget: ((avgCpa - targetCpa) / targetCpa * 100).toFixed(1)
    },
    priority: 'high',
    actionable: avgCpa > targetCpa * 1.1
  });

  // 2. Top Performing Dimensions
  const dimensions = ['state', 'hour', 'weekday', 'channel', 'marketingAngle', 'deviceType'];
  
  for (const dimension of dimensions) {
    const dimensionGroups = new Map();
    
    campaignData.forEach(row => {
      const value = row[dimension];
      if (value && value !== 'Unknown') {
        if (!dimensionGroups.has(value)) {
          dimensionGroups.set(value, { revenue: 0, volume: 0, conversions: 0, count: 0 });
        }
        const group = dimensionGroups.get(value);
        group.revenue += row.revenue;
        group.volume += row.volume;
        group.conversions += row.conversions;
        group.count += 1;
      }
    });

    if (dimensionGroups.size > 1) {
      const performers = Array.from(dimensionGroups.entries())
        .map(([value, stats]) => ({
          value,
          cpa: stats.conversions > 0 ? stats.revenue / stats.conversions : 0,
          volume: stats.volume,
          conversions: stats.conversions,
          coverage: (stats.volume / totalVolume * 100).toFixed(1)
        }))
        .filter(p => p.conversions >= 5) // Minimum for statistical relevance
        .sort((a, b) => a.cpa - b.cpa);

      if (performers.length >= 3) {
        const topPerformer = performers[0];
        const worstPerformer = performers[performers.length - 1];
        
        insights.push({
          type: 'dimension_performance',
          title: `${dimension.charAt(0).toUpperCase() + dimension.slice(1)} Performance Analysis`,
          description: `Best: ${topPerformer.value} (CPA: $${topPerformer.cpa.toFixed(2)}), Worst: ${worstPerformer.value} (CPA: $${worstPerformer.cpa.toFixed(2)})`,
          dimension,
          topPerformers: performers.slice(0, 3),
          worstPerformers: performers.slice(-3).reverse(),
          priority: 'medium',
          actionable: worstPerformer.cpa > targetCpa * 1.2
        });
      }
    }
  }

  // 3. Time-based Insights
  const hourlyGroups = new Map();
  campaignData.forEach(row => {
    const hour = row.hour || new Date(row.date).getHours();
    if (!hourlyGroups.has(hour)) {
      hourlyGroups.set(hour, { revenue: 0, volume: 0, conversions: 0 });
    }
    const group = hourlyGroups.get(hour);
    group.revenue += row.revenue;
    group.volume += row.volume;
    group.conversions += row.conversions;
  });

  const hourlyPerformance = Array.from(hourlyGroups.entries())
    .map(([hour, stats]) => ({
      hour,
      cpa: stats.conversions > 0 ? stats.revenue / stats.conversions : 0,
      volume: stats.volume,
      conversions: stats.conversions
    }))
    .filter(h => h.conversions >= 3)
    .sort((a, b) => a.cpa - b.cpa);

  if (hourlyPerformance.length >= 6) {
    const bestHours = hourlyPerformance.slice(0, 3);
    const worstHours = hourlyPerformance.slice(-3).reverse();
    
    insights.push({
      type: 'temporal_performance',
      title: 'Hourly Performance Insights',
      description: `Best performing hours: ${bestHours.map(h => `${h.hour}:00`).join(', ')}`,
      bestHours,
      worstHours,
      priority: 'medium',
      actionable: true
    });
  }

  // 4. Volume vs Performance Trade-offs
  const volumeSegments = campaignData.reduce((acc, row) => {
    const key = row.state || row.marketingAngle || row.channel || 'Unknown';
    if (key !== 'Unknown') {
      if (!acc[key]) acc[key] = { revenue: 0, volume: 0, conversions: 0 };
      acc[key].revenue += row.revenue;
      acc[key].volume += row.volume;
      acc[key].conversions += row.conversions;
    }
    return acc;
  }, {});

  const segments = Object.entries(volumeSegments)
    .map(([key, stats]: [string, any]) => ({
      segment: key,
      cpa: stats.conversions > 0 ? stats.revenue / stats.conversions : 0,
      volume: stats.volume,
      conversions: stats.conversions,
      coverage: (stats.volume / totalVolume * 100)
    }))
    .filter(s => s.conversions >= 3)
    .sort((a, b) => b.coverage - a.coverage);

  const highVolumeGoodPerformance = segments.filter(s => s.coverage > 10 && s.cpa < targetCpa);
  const highVolumeWorthOptimizing = segments.filter(s => s.coverage > 10 && s.cpa > targetCpa * 1.1);

  if (highVolumeGoodPerformance.length > 0 || highVolumeWorthOptimizing.length > 0) {
    insights.push({
      type: 'volume_optimization',
      title: 'Volume & Performance Analysis',
      description: `${highVolumeGoodPerformance.length} high-volume segments performing well, ${highVolumeWorthOptimizing.length} need optimization`,
      goodSegments: highVolumeGoodPerformance.slice(0, 5),
      optimizationTargets: highVolumeWorthOptimizing.slice(0, 5),
      priority: 'high',
      actionable: highVolumeWorthOptimizing.length > 0
    });
  }

  // 5. Anomaly Detection
  const cpaValues = campaignData.map(row => row.cpa || (row.conversions > 0 ? row.revenue / row.conversions : 0));
  const avgCpaOverall = cpaValues.reduce((sum, cpa) => sum + cpa, 0) / cpaValues.length;
  const stdDev = Math.sqrt(cpaValues.reduce((sum, cpa) => sum + Math.pow(cpa - avgCpaOverall, 2), 0) / cpaValues.length);
  
  const anomalies = campaignData.filter(row => {
    const rowCpa = row.cpa || (row.conversions > 0 ? row.revenue / row.conversions : 0);
    return Math.abs(rowCpa - avgCpaOverall) > 2 * stdDev && rowCpa > 0;
  });

  if (anomalies.length > 0) {
    insights.push({
      type: 'anomaly_detection',
      title: 'Performance Anomalies Detected',
      description: `${anomalies.length} data points with unusual CPA values`,
      anomalies: anomalies.slice(0, 10).map(row => ({
        date: row.date,
        cpa: row.cpa || (row.conversions > 0 ? row.revenue / row.conversions : 0),
        state: row.state,
        channel: row.channel,
        volume: row.volume
      })),
      priority: 'medium',
      actionable: true
    });
  }

  return insights.sort((a, b) => {
    const priorityOrder: { [key: string]: number } = { high: 3, medium: 2, low: 1 };
    return (priorityOrder[b.priority] || 1) - (priorityOrder[a.priority] || 1);
  });
}
