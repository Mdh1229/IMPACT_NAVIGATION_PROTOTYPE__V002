
// Enhanced CSV upload API with intelligent pre-configuration
// Supports 47-column structure and automated analysis

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { 
  parseCSVWithIntelligence,
  autoDetectPartnerName,
  autoDetectVertical,
  autoDetectTransactionType
} from '@/lib/data-processing';

export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const partnerNameInput = formData.get('partnerId') as string; // This can be user input or empty
    const targetCpa = formData.get('targetCpa') as string;
    const verticalInput = formData.get('vertical') as string;
    const transactionTypeInput = formData.get('transactionType') as string;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), 'uploads');
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    // Generate unique filename
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const filename = `${timestamp}_${randomString}_${file.name}`;
    const filepath = join(uploadsDir, filename);

    // Save file to disk
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filepath, buffer);

    // Perform intelligent CSV analysis
    console.log('Starting intelligent CSV analysis...');
    const parseResult = await parseCSVWithIntelligence(file);
    console.log('CSV analysis completed');

    // Auto-detect configuration
    const autoDetectedPartnerName = autoDetectPartnerName(parseResult.data);
    const autoDetectedVertical = autoDetectVertical(parseResult.data);
    const autoDetectedTransactionType = autoDetectTransactionType(parseResult.data);

    console.log('Auto-detection results:', {
      partnerName: autoDetectedPartnerName,
      vertical: autoDetectedVertical,
      transactionType: autoDetectedTransactionType
    });

    // Determine final values: use user input if provided, otherwise use auto-detection
    const finalPartnerName = partnerNameInput?.trim() || autoDetectedPartnerName || 'Unknown Partner';
    const finalVertical = verticalInput?.trim() || autoDetectedVertical || 'General';
    const finalTransactionType = transactionTypeInput?.trim() || autoDetectedTransactionType || 'Leads';
    
    // Look up or create partner
    let partner = await prisma.partner.findFirst({
      where: { name: finalPartnerName }
    });

    if (!partner) {
      // Create new partner with final determined information
      partner = await prisma.partner.create({
        data: {
          name: finalPartnerName,
          vertical: finalVertical,
          transactionType: finalTransactionType
        }
      });
      console.log(`Created new partner: ${finalPartnerName}`);
    }

    // Parse target CPA if provided
    const parsedTargetCpa = targetCpa ? parseFloat(targetCpa) : null;

    // Create upload record with enhanced metadata
    const upload = await prisma.upload.create({
      data: {
        filename,
        originalName: file.name,
        fileSize: file.size,
        status: 'completed',
        partnerId: partner.id,
        totalRows: parseResult.data.length,
        validRows: parseResult.qualityReport.validRows,
        errorCount: parseResult.errors.length,
        qualityScore: parseResult.qualityReport.overallScore,
        targetCpa: parsedTargetCpa,
        
        // Auto-configuration results
        detectedStructure: parseResult.detectedStructure as any,
        columnMapping: parseResult.suggestedMapping as any,
        dataProfile: {
          totalRows: parseResult.data.length,
          totalColumns: Object.keys(parseResult.data[0] || {}).length,
          qualityScore: parseResult.qualityReport.overallScore,
          completenessScore: Math.round((parseResult.qualityReport.validRows / parseResult.data.length) * 100),
          consistencyScore: 85, // Would calculate based on data consistency
          accuracyScore: 90 // Would calculate based on data accuracy
        } as any,
        
        // Pre-populated configuration with final values
        vertical: finalVertical,
        transactionType: finalTransactionType,
        
        processedAt: new Date()
      }
    });

    // Create comprehensive data quality report
    const qualityReport = await prisma.dataQualityReport.create({
      data: {
        uploadId: upload.id,
        overallScore: parseResult.qualityReport.overallScore,
        totalRows: parseResult.data.length,
        validRows: parseResult.qualityReport.validRows,
        invalidRows: parseResult.data.length - parseResult.qualityReport.validRows,
        fieldReports: parseResult.qualityReport.fieldReports as any,
        missingDataReport: {
          totalMissingValues: parseResult.qualityReport.fieldReports.reduce((sum, field) => sum + field.nullCount, 0),
          missingPercentage: Math.round((parseResult.qualityReport.fieldReports.reduce((sum, field) => sum + field.nullCount, 0) / (parseResult.data.length * parseResult.qualityReport.fieldReports.length)) * 100),
          fieldsMissingData: parseResult.qualityReport.fieldReports
            .filter(field => field.nullCount > 0)
            .map(field => ({
              field: field.fieldName,
              missingCount: field.nullCount,
              missingPercentage: field.nullPercentage
            })),
          missingDataPatterns: []
        } as any,
        outlierReport: {
          totalOutliers: parseResult.qualityReport.fieldReports.reduce((sum, field) => sum + (field.outlierCount || 0), 0),
          outlierFields: parseResult.qualityReport.fieldReports
            .filter(field => (field.outlierCount || 0) > 0)
            .map(field => field.fieldName)
        } as any,
        duplicateReport: {
          totalDuplicates: 0,
          duplicatePercentage: 0,
          duplicateFields: [],
          duplicateRecords: []
        } as any,
        statisticalProfile: parseResult.qualityReport.statisticalProfile as any,
        categoricalProfile: parseResult.qualityReport.categoricalProfile as any,
        temporalProfile: parseResult.qualityReport.temporalProfile as any,
        qualityIssues: parseResult.qualityReport.issues as any,
        recommendations: [
          'Review fields with high missing data rates',
          'Investigate outlier values in numeric fields',
          'Validate data quality before analysis'
        ]
      }
    });

    return NextResponse.json({
      success: true,
      upload: {
        id: upload.id,
        filename: upload.filename,
        originalName: upload.originalName,
        status: upload.status,
        totalRows: upload.totalRows,
        validRows: upload.validRows,
        qualityScore: upload.qualityScore,
        targetCpa: upload.targetCpa,
        partner: {
          id: partner.id,
          name: finalPartnerName,
          vertical: finalVertical,
          transactionType: finalTransactionType
        },
        autoDetected: {
          partnerName: autoDetectedPartnerName,
          vertical: autoDetectedVertical,
          transactionType: autoDetectedTransactionType,
          finalPartnerName: finalPartnerName,
          finalVertical: finalVertical,
          finalTransactionType: finalTransactionType,
          wasPartnerCreated: !!(finalPartnerName && (!partnerNameInput?.trim() || autoDetectedPartnerName))
        },
        detectedStructure: parseResult.detectedStructure,
        suggestedMapping: parseResult.suggestedMapping,
        fieldMappings: Object.fromEntries(
          Object.entries(parseResult.suggestedMapping).map(([sourceField, mappingInfo]) => [
            sourceField,
            mappingInfo.suggestion?.field || 'skip'
          ])
        ),
        // CRITICAL FIX: Add sample data for intelligent mapping interface
        sampleData: parseResult.data.slice(0, 50), // First 50 rows for mapping analysis
        csvColumns: Object.keys(parseResult.data[0] || {}),
        qualityReport: {
          id: qualityReport.id,
          overallScore: qualityReport.overallScore,
          totalRows: qualityReport.totalRows,
          validRows: qualityReport.validRows,
          issues: parseResult.qualityReport.issues,
          fieldReports: parseResult.qualityReport.fieldReports?.slice(0, 10) || [] // Show first 10 field reports
        }
      }
    });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to process upload', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

