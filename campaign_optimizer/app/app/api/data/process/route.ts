
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import Papa from 'papaparse';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { transformCampaignData } from '@/lib/data-processing';
import { FieldMappingConfig } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('Received processing request:', body);
    
    // Support both old and new parameter formats
    const uploadId = body.uploadId;
    const columnMapping = body.columnMapping;
    const partnerName = body.partnerName;
    const targetCpa = body.targetCpa;
    const vertical = body.vertical;
    const transactionType = body.transactionType;
    const cpaTargetsByCoverage = body.cpaTargetsByCoverage;

    // Enhanced validation with better error messages
    if (!uploadId) {
      return NextResponse.json(
        { error: 'uploadId is required' },
        { status: 400 }
      );
    }

    if (!columnMapping || typeof columnMapping !== 'object') {
      return NextResponse.json(
        { error: 'columnMapping is required and must be an object' },
        { status: 400 }
      );
    }

    // Get upload record to find the file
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

    console.log('Found upload record:', {
      id: upload.id,
      filename: upload.filename,
      status: upload.status
    });

    // Enhanced configuration validation
    if (!partnerName?.trim()) {
      return NextResponse.json(
        { error: 'partnerName is required and cannot be empty' },
        { status: 400 }
      );
    }

    if (!targetCpa || targetCpa <= 0) {
      return NextResponse.json(
        { error: 'targetCpa is required and must be greater than 0' },
        { status: 400 }
      );
    }

    if (!vertical?.trim()) {
      return NextResponse.json(
        { error: 'vertical is required and cannot be empty' },
        { status: 400 }
      );
    }

    if (!transactionType?.trim()) {
      return NextResponse.json(
        { error: 'transactionType is required and cannot be empty' },
        { status: 400 }
      );
    }

    // Check if required fields are mapped
    const mappedFields = Object.values(columnMapping);
    const requiredFields = ['date', 'revenue'];
    const missingFields = requiredFields.filter(field => !mappedFields.includes(field));
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required field mappings: ${missingFields.join(', ')}. Please map at least date and revenue fields.` },
        { status: 400 }
      );
    }

    // Use existing partner from upload or update if needed
    let partner = upload.partner;
    
    // Update partner if configuration has changed
    if (partnerName.trim() !== partner.name || 
        vertical.trim() !== (partner.vertical || '') ||
        transactionType.trim() !== (partner.transactionType || '')) {
      
      try {
        partner = await prisma.partner.update({
          where: { id: partner.id },
          data: {
            name: partnerName.trim(),
            vertical: vertical.trim(),
            transactionType: transactionType.trim(),
            defaultTargetCpa: targetCpa,
            cpaTargetsByCoverage: cpaTargetsByCoverage as any
          }
        });
        console.log('Updated partner configuration');
      } catch (error) {
        console.error('Partner update error:', error);
        return NextResponse.json(
          { error: 'Failed to update partner configuration' },
          { status: 500 }
        );
      }
    }

    // Read and validate the uploaded file
    let fileContent: string;
    try {
      const filePath = join(process.cwd(), 'uploads', upload.filename);
      console.log('Reading file from:', filePath);
      fileContent = await readFile(filePath, 'utf-8');
      
      if (!fileContent || fileContent.trim().length === 0) {
        throw new Error('File is empty or corrupted');
      }
      console.log('File read successfully, content length:', fileContent.length);
    } catch (error) {
      console.error('File read error:', error);
      await prisma.upload.update({
        where: { id: upload.id },
        data: { status: 'failed' }
      });
      
      return NextResponse.json(
        { error: 'Failed to read uploaded file. Please try uploading again.' },
        { status: 500 }
      );
    }

    // Parse CSV with enhanced error handling
    let parseResult: Papa.ParseResult<Record<string, any>>;
    try {
      parseResult = await new Promise<Papa.ParseResult<Record<string, any>>>((resolve, reject) => {
        Papa.parse(fileContent, {
          header: true,
          skipEmptyLines: true,
          dynamicTyping: true,
          complete: resolve,
          error: reject
        });
      });

      if (parseResult.errors.length > 0) {
        console.warn('CSV parsing warnings:', parseResult.errors);
      }

      if (!parseResult.data || parseResult.data.length === 0) {
        throw new Error('No data rows found in CSV file');
      }
    } catch (error) {
      console.error('CSV parsing error:', error);
      await prisma.upload.update({
        where: { id: upload.id },
        data: { status: 'failed' }
      });
      
      return NextResponse.json(
        { error: 'Failed to parse CSV file. Please check file format and try again.' },
        { status: 400 }
      );
    }

    const csvData = parseResult.data;
    
    // Enhanced data transformation with better error handling
    let transformResult;
    try {
      // Create config object for transformation
      const transformConfig = {
        partnerName: partnerName.trim(),
        targetCpa,
        vertical: vertical.trim(),
        transactionType: transactionType.trim(),
        cpaTargetsByCoverage
      };

      console.log('Starting data transformation with config:', transformConfig);
      console.log('Column mapping:', columnMapping);
      console.log('CSV data sample:', csvData.slice(0, 2));

      transformResult = transformCampaignData(
        csvData,
        columnMapping,
        upload.id,
        transformConfig
      );

      if (!transformResult.campaignData || transformResult.campaignData.length === 0) {
        throw new Error('No valid data rows could be processed');
      }
      
      console.log('Data transformation completed:', {
        totalRows: transformResult.campaignData.length,
        errorCount: transformResult.errors.length
      });
    } catch (error) {
      console.error('Data transformation error:', error);
      await prisma.upload.update({
        where: { id: upload.id },
        data: { 
          status: 'failed',
          errorCount: 1
        }
      });
      
      return NextResponse.json(
        { error: `Data transformation failed: ${error instanceof Error ? error.message : 'Unknown error'}` },
        { status: 400 }
      );
    }

    const { campaignData, errors } = transformResult;

    // Enhanced database operations with transaction
    try {
      console.log('Starting database transaction...');
      
      const result = await prisma.$transaction(async (tx) => {
        // Insert campaign data in batches to handle large datasets
        const batchSize = 1000;
        let insertedCount = 0;
        
        console.log(`Processing ${campaignData.length} rows in batches of ${batchSize}`);
        
        for (let i = 0; i < campaignData.length; i += batchSize) {
          const batch = campaignData.slice(i, i + batchSize);
          console.log(`Processing batch ${Math.floor(i/batchSize) + 1}, rows ${i+1} to ${Math.min(i + batchSize, campaignData.length)}`);
          
          try {
            // Transform data to match Prisma schema
            const prismaData = batch.map(row => {
              // Remove auto-generated fields and ensure required fields are present
              const { id, createdAt, ...cleanRow } = row as any;
              
              // Ensure required fields have values
              if (!cleanRow.date) {
                cleanRow.date = new Date(); // Use current date as fallback
              }
              if (cleanRow.revenue === undefined || cleanRow.revenue === null) {
                cleanRow.revenue = 0; // Use 0 as fallback for revenue
              }
              
              // Ensure numeric fields are properly typed
              if (cleanRow.revenue) cleanRow.revenue = Number(cleanRow.revenue);
              if (cleanRow.volume) cleanRow.volume = Number(cleanRow.volume);
              if (cleanRow.age) cleanRow.age = Number(cleanRow.age);
              if (cleanRow.hour) cleanRow.hour = Number(cleanRow.hour);
              if (cleanRow.disposSale) cleanRow.disposSale = Number(cleanRow.disposSale);
              if (cleanRow.disposInvalid) cleanRow.disposInvalid = Number(cleanRow.disposInvalid);
              if (cleanRow.disposContacted) cleanRow.disposContacted = Number(cleanRow.disposContacted);
              if (cleanRow.disposQuoted) cleanRow.disposQuoted = Number(cleanRow.disposQuoted);
              if (cleanRow.conversions) cleanRow.conversions = Number(cleanRow.conversions);
              if (cleanRow.salesConversions) cleanRow.salesConversions = Number(cleanRow.salesConversions);
              
              return {
                uploadId: upload.id,
                ...cleanRow
              };
            });

            const batchResult = await tx.campaignData.createMany({
              data: prismaData,
              skipDuplicates: true
            });
            insertedCount += batchResult.count;
            console.log(`Batch inserted: ${batchResult.count} rows`);
          } catch (batchError) {
            console.error(`Batch ${Math.floor(i/batchSize) + 1} error:`, batchError);
            throw batchError;
          }
        }

        // Update upload record with final results
        await tx.upload.update({
          where: { id: upload.id },
          data: {
            status: 'completed',
            totalRows: csvData.length,
            validRows: insertedCount,
            errorCount: errors.length,
            columnMapping: columnMapping as any,
            targetCpa,
            vertical: vertical.trim(),
            transactionType: transactionType.trim(),
            processedAt: new Date()
          }
        });

        console.log(`Transaction completed: ${insertedCount} rows inserted`);
        return insertedCount;
      });

      // Calculate summary statistics
      const totalRevenue = campaignData.reduce((sum, row) => sum + (parseFloat((row as any).revenue?.toString() || '0') || 0), 0);
      const totalConversions = campaignData.reduce((sum, row) => sum + (parseInt((row as any).disposSale?.toString() || '0') || 0), 0);
      const totalVolume = campaignData.length;
      const averageCpa = totalConversions > 0 ? totalRevenue / totalConversions : 0;
      const conversionRate = totalVolume > 0 ? (totalConversions / totalVolume) * 100 : 0;

      return NextResponse.json({
        success: true,
        processedRows: result,
        totalRows: csvData.length,
        errors: errors.slice(0, 10), // Limit error details in response
        uploadId: upload.id,
        summary: {
          totalRows: totalVolume,
          totalRevenue,
          totalConversions,
          totalVolume,
          averageCpa,
          conversionRate
        },
        message: `Successfully processed ${result} of ${csvData.length} rows`
      });

    } catch (dbError) {
      console.error('Database transaction error:', dbError);
      
      // Try to update upload status to failed
      try {
        await prisma.upload.update({
          where: { id: upload.id },
          data: { status: 'failed' }
        });
      } catch (updateError) {
        console.error('Failed to update upload status:', updateError);
      }
      
      return NextResponse.json(
        { error: 'Failed to save data to database. Please try again or contact support.' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Unexpected data processing error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred during data processing' },
      { status: 500 }
    );
  }
}
