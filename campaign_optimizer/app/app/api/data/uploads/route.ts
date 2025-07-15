
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'completed';

    // Fetch uploads with campaign data counts
    const uploads = await prisma.upload.findMany({
      where: { status },
      include: {
        partner: true,
        _count: {
          select: {
            campaignData: true,
            analyses: true
          }
        }
      },
      orderBy: { uploadedAt: 'desc' },
      take: 50
    });

    return NextResponse.json({
      success: true,
      uploads: uploads.map(upload => ({
        id: upload.id,
        filename: upload.filename,
        originalName: upload.originalName,
        partnerName: upload.partner.name,
        vertical: upload.vertical,
        transactionType: upload.transactionType,
        targetCpa: upload.targetCpa,
        totalRows: upload.totalRows,
        validRows: upload.validRows,
        campaignDataCount: upload._count.campaignData,
        analysesCount: upload._count.analyses,
        uploadedAt: upload.uploadedAt,
        processedAt: upload.processedAt,
        status: upload.status
      }))
    });

  } catch (error) {
    console.error('Uploads fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch uploads' },
      { status: 500 }
    );
  }
}
