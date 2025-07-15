
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const uploadId = searchParams.get('uploadId');
    const partnerId = searchParams.get('partnerId');
    const limit = parseInt(searchParams.get('limit') || '10000');

    if (!uploadId && !partnerId) {
      return NextResponse.json(
        { error: 'Either uploadId or partnerId is required' },
        { status: 400 }
      );
    }

    let whereClause: any = {};
    if (uploadId) {
      whereClause.uploadId = uploadId;
    } else if (partnerId) {
      whereClause.upload = { partnerId };
    }

    // Fetch campaign data with upload metadata
    const campaignData = await prisma.campaignData.findMany({
      where: whereClause,
      include: {
        upload: {
          select: {
            id: true,
            filename: true,
            partnerId: true,
            targetCpa: true,
            vertical: true,
            transactionType: true,
            totalRows: true,
            validRows: true,
            processedAt: true,
            partner: {
              select: {
                name: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit
    });

    if (campaignData.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
        metadata: null,
        summary: {
          totalRows: 0,
          dateRange: null,
          dimensions: []
        }
      });
    }

    // Extract metadata from first record
    const metadata = {
      uploadId: campaignData[0].uploadId,
      partnerName: campaignData[0].upload?.partner?.name || 'Unknown',
      filename: campaignData[0].upload?.filename || 'Unknown',
      targetCpa: campaignData[0].upload?.targetCpa || null,
      vertical: campaignData[0].upload?.vertical || null,
      transactionType: campaignData[0].upload?.transactionType || null,
      totalRows: campaignData[0].upload?.totalRows || campaignData.length,
      validRows: campaignData[0].upload?.validRows || campaignData.length,
      processedAt: campaignData[0].upload?.processedAt || new Date()
    };

    // Calculate summary statistics  
    const dates = campaignData.map(row => new Date(row.createdAt));
    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));

    // Get available dimensions (non-null values)
    const dimensions = [];
    const sampleRecord = campaignData[0];
    const dimensionFields = [
      'state', 'hour', 'weekday', 'channel', 'marketingAngle', 'deviceType',
      'age', 'coverageType', 'placement', 'mediaType', 'advertisingSource',
      'transactionSubType', 'partnerCampaigns', 'adGroupId', 'adSource',
      'trafficType', 'keyword', 'keywordBucketGrouping'
    ];

    for (const field of dimensionFields) {
      const uniqueValues = new Set(campaignData.map(row => (row as any)[field]).filter(v => v != null && v !== 'Unknown'));
      if (uniqueValues.size > 1 && uniqueValues.size < 100) { // Valid dimension with reasonable cardinality
        dimensions.push({
          key: field,
          label: field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1'),
          uniqueValues: uniqueValues.size,
          sampleValues: Array.from(uniqueValues).slice(0, 5)
        });
      }
    }

    // Transform data for frontend consumption
    const transformedData = campaignData.map(row => ({
      ...row,
      revenue: Number(row.revenue),
      targetCpa: (row as any).targetCpa ? Number((row as any).targetCpa) : undefined,
      cpa: (row as any).cpa ? Number((row as any).cpa) : undefined,
      conversionRate: (row as any).conversionRate ? Number((row as any).conversionRate) : undefined,
      volume: row.volume || 0,
      salesConversions: row.salesConversions || 0,
      requestedLifeInsuranceAmount: (row as any).requestedLifeInsuranceAmount ? Number((row as any).requestedLifeInsuranceAmount) : undefined
    }));

    const summary = {
      totalRows: campaignData.length,
      dateRange: {
        start: minDate.toISOString(),
        end: maxDate.toISOString()
      },
      dimensions,
      totalRevenue: transformedData.reduce((sum, row) => sum + row.revenue, 0),
      totalVolume: transformedData.reduce((sum, row) => sum + row.volume, 0),
      totalConversions: transformedData.reduce((sum, row) => sum + row.salesConversions, 0)
    };

    return NextResponse.json({
      success: true,
      data: transformedData,
      metadata,
      summary
    });

  } catch (error) {
    console.error('Campaign data fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch campaign data' },
      { status: 500 }
    );
  }
}
