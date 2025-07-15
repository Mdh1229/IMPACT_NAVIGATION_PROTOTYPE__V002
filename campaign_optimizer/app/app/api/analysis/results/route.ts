
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const analysisId = searchParams.get('analysisId');
    const uploadId = searchParams.get('uploadId');

    if (!analysisId && !uploadId) {
      return NextResponse.json(
        { error: 'Either analysisId or uploadId is required' },
        { status: 400 }
      );
    }

    let whereClause: any = {};
    if (analysisId) {
      whereClause.analysisId = analysisId;
    } else {
      // Find the most recent analysis for the upload
      const analysis = await prisma.analysis.findFirst({
        where: { uploadId: uploadId! },
        orderBy: { createdAt: 'desc' }
      });
      
      if (!analysis) {
        return NextResponse.json(
          { error: 'No analysis found for this upload' },
          { status: 404 }
        );
      }
      
      whereClause.analysisId = analysis.id;
    }

    // Fetch recommendations
    const recommendations = await prisma.recommendation.findMany({
      where: whereClause,
      orderBy: { businessPriorityScore: 'desc' }
    });

    // Fetch analysis metadata
    const analysis = await prisma.analysis.findFirst({
      where: analysisId ? { id: analysisId } : { uploadId: uploadId! },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({
      success: true,
      analysis,
      recommendations,
      summary: {
        total: recommendations.length,
        safe: recommendations.filter(r => r.riskLevel === 'SAFE').length,
        moderate: recommendations.filter(r => r.riskLevel === 'MODERATE').length,
        highRisk: recommendations.filter(r => r.riskLevel === 'HIGH_RISK').length,
        partnershipRisk: recommendations.filter(r => r.riskLevel === 'PARTNERSHIP_RISK').length,
        avgPriorityScore: recommendations.length > 0 
          ? Math.round(recommendations.reduce((sum, r) => sum + Number(r.businessPriorityScore), 0) / recommendations.length)
          : 0,
        totalVolumeCoverage: Math.round(recommendations.reduce((sum, r) => sum + Number(r.volumeCoveragePercent), 0)),
        implementedCount: recommendations.filter(r => r.isImplemented).length
      }
    });

  } catch (error) {
    console.error('Results API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analysis results' },
      { status: 500 }
    );
  }
}
