
import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Get comprehensive partner data with all required attributes
    const partners = await prisma.partner.findMany({
      include: {
        uploads: {
          include: {
            campaignData: {
              select: {
                date: true,
                revenue: true,
                volume: true,
                vertical: true,
                transactionType: true,
                salesforceAccountName: true,
                cpa: true
              }
            }
          },
          orderBy: { uploadedAt: 'desc' }
        }
      }
    });

    const partnerStats = await Promise.all(partners.map(async (partner) => {
      // Get all campaign data for this partner
      const allCampaignData = partner.uploads.flatMap(upload => upload.campaignData);
      
      if (allCampaignData.length === 0) {
        return {
          id: partner.id,
          name: partner.name,
          vertical: 'N/A',
          transactionType: 'N/A',
          volume: 0,
          revenue: 0,
          earliestDate: null,
          latestDate: null,
          cpa: 0,
          fileCount: partner.uploads.length,
          uploadsCount: partner.uploads.length,
          recordsCount: 0
        };
      }

      // Calculate statistics
      const dates = allCampaignData
        .map(data => data.date)
        .filter((date): date is Date => date != null)
        .sort((a, b) => a.getTime() - b.getTime());

      const totalVolume = allCampaignData.reduce((sum, data) => sum + (data.volume || 0), 0);
      const totalRevenue = allCampaignData.reduce((sum, data) => sum + Number(data.revenue || 0), 0);
      
      // Calculate average CPA (revenue per volume)
      const avgCpa = totalVolume > 0 ? totalRevenue / totalVolume : 0;

      // Get the most common vertical and transaction type
      const verticals = allCampaignData
        .map(data => data.vertical)
        .filter(v => v != null);
      const mostCommonVertical = getMostCommon(verticals) || partner.vertical || 'N/A';

      const transactionTypes = allCampaignData
        .map(data => data.transactionType)
        .filter(t => t != null);
      const mostCommonTransactionType = getMostCommon(transactionTypes) || partner.transactionType || 'N/A';

      return {
        id: partner.id,
        name: partner.name,
        vertical: mostCommonVertical,
        transactionType: mostCommonTransactionType,
        volume: totalVolume,
        revenue: totalRevenue,
        earliestDate: dates.length > 0 ? dates[0] : null,
        latestDate: dates.length > 0 ? dates[dates.length - 1] : null,
        cpa: avgCpa,
        fileCount: partner.uploads.length,
        uploadsCount: partner.uploads.length,
        recordsCount: allCampaignData.length
      };
    }));

    return NextResponse.json({
      success: true,
      partners: partnerStats
    });

  } catch (error) {
    console.error('Partners fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch partner data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

// Helper function to get the most common value from an array
function getMostCommon<T>(arr: T[]): T | null {
  if (arr.length === 0) return null;
  
  const counts = arr.reduce((acc, val) => {
    acc[String(val)] = (acc[String(val)] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const maxCount = Math.max(...Object.values(counts));
  const mostCommon = Object.keys(counts).find(key => counts[key] === maxCount);
  
  return mostCommon ? arr.find(item => String(item) === mostCommon) || null : null;
}
