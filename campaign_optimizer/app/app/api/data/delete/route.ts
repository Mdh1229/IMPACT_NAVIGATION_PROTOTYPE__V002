
import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { unlink } from 'fs/promises';
import { join } from 'path';

export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'recent', 'partner', 'all'
    const partnerId = searchParams.get('partnerId');
    const uploadId = searchParams.get('uploadId');

    switch (type) {
      case 'recent':
        return await deleteRecentFile(uploadId);
      
      case 'partner':
        return await deletePartnerData(partnerId);
      
      case 'all':
        return await deleteAllData();
      
      default:
        return NextResponse.json({ error: 'Invalid delete type' }, { status: 400 });
    }
  } catch (error) {
    console.error('Delete operation error:', error);
    return NextResponse.json(
      { error: 'Failed to perform delete operation', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

async function deleteRecentFile(uploadId: string | null) {
  if (!uploadId) {
    return NextResponse.json({ error: 'Upload ID is required for recent file deletion' }, { status: 400 });
  }

  try {
    // Get upload details first
    const upload = await prisma.upload.findUnique({
      where: { id: uploadId }
    });

    if (!upload) {
      return NextResponse.json({ error: 'Upload not found' }, { status: 404 });
    }

    // Delete related data first (cascade should handle this, but being explicit)
    await prisma.campaignData.deleteMany({
      where: { uploadId: uploadId }
    });

    await prisma.analysis.deleteMany({
      where: { uploadId: uploadId }
    });

    await prisma.dataQualityReport.deleteMany({
      where: { uploadId: uploadId }
    });

    // Delete the upload record
    await prisma.upload.delete({
      where: { id: uploadId }
    });

    // Try to delete the physical file
    try {
      const filePath = join(process.cwd(), 'uploads', upload.filename);
      await unlink(filePath);
    } catch (fileError) {
      console.warn('Could not delete physical file:', fileError);
      // Continue - the database record is deleted which is most important
    }

    return NextResponse.json({
      success: true,
      message: 'Recent file deleted successfully',
      deletedUpload: {
        id: upload.id,
        filename: upload.originalName
      }
    });

  } catch (error) {
    console.error('Recent file deletion error:', error);
    return NextResponse.json(
      { error: 'Failed to delete recent file', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

async function deletePartnerData(partnerId: string | null) {
  if (!partnerId) {
    return NextResponse.json({ error: 'Partner ID is required for partner data deletion' }, { status: 400 });
  }

  try {
    // Get partner details first
    const partner = await prisma.partner.findUnique({
      where: { id: partnerId },
      include: {
        uploads: true
      }
    });

    if (!partner) {
      return NextResponse.json({ error: 'Partner not found' }, { status: 404 });
    }

    // Get all upload IDs for this partner
    const uploadIds = partner.uploads.map(upload => upload.id);

    // Delete all related data for this partner
    if (uploadIds.length > 0) {
      await prisma.campaignData.deleteMany({
        where: { uploadId: { in: uploadIds } }
      });

      await prisma.analysis.deleteMany({
        where: { uploadId: { in: uploadIds } }
      });

      await prisma.dataQualityReport.deleteMany({
        where: { uploadId: { in: uploadIds } }
      });
    }

    // Delete uploads
    await prisma.upload.deleteMany({
      where: { partnerId: partnerId }
    });

    // Finally, delete the partner record itself
    await prisma.partner.delete({
      where: { id: partnerId }
    });

    // Try to delete physical files
    for (const upload of partner.uploads) {
      try {
        const filePath = join(process.cwd(), 'uploads', upload.filename);
        await unlink(filePath);
      } catch (fileError) {
        console.warn('Could not delete physical file:', upload.filename, fileError);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Partner '${partner.name}' and all associated data deleted successfully`,
      deletedCounts: {
        uploads: partner.uploads.length,
        partner: partner.name,
        partnerDeleted: true
      }
    });

  } catch (error) {
    console.error('Partner data deletion error:', error);
    return NextResponse.json(
      { error: 'Failed to delete partner data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

async function deleteAllData() {
  try {
    // Get all uploads for file cleanup
    const allUploads = await prisma.upload.findMany({
      select: { filename: true }
    });

    // Delete all data in correct order (respecting foreign key constraints)
    await prisma.campaignData.deleteMany({});
    await prisma.analysis.deleteMany({});
    await prisma.dataQualityReport.deleteMany({});
    await prisma.upload.deleteMany({});
    await prisma.partner.deleteMany({});

    // Try to delete all physical files
    let deletedFiles = 0;
    for (const upload of allUploads) {
      try {
        const filePath = join(process.cwd(), 'uploads', upload.filename);
        await unlink(filePath);
        deletedFiles++;
      } catch (fileError) {
        console.warn('Could not delete physical file:', upload.filename, fileError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'All data deleted successfully',
      deletedCounts: {
        uploads: allUploads.length,
        physicalFiles: deletedFiles
      }
    });

  } catch (error) {
    console.error('Delete all data error:', error);
    return NextResponse.json(
      { error: 'Failed to delete all data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
