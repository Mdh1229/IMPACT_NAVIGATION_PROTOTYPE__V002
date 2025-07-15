
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { FlexibleDataProcessor, SchemaDetectionResult } from '@/lib/flexible-data-processor';
import * as fs from 'fs';
import * as path from 'path';

export const dynamic = 'force-dynamic';

interface FlexibleUploadResponse {
  success: boolean;
  uploadId: string;
  schemaDetection: SchemaDetectionResult;
  recordsProcessed: number;
  dataPreview: any[];
  recommendations: {
    analysisTemplates: string[];
    nextSteps: string[];
    optimizationOpportunities: string[];
  };
  qualityReport: {
    overallScore: number;
    issues: string[];
    strengths: string[];
  };
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const partnerName = formData.get('partnerName') as string || 'Unknown Partner';
    const campaignType = formData.get('campaignType') as string || 'auto_detect';
    const userMappings = formData.get('userMappings') as string;
    
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (!file.name.toLowerCase().endsWith('.csv')) {
      return NextResponse.json(
        { error: 'Only CSV files are supported' },
        { status: 400 }
      );
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    const filename = `${timestamp}_${randomId}_${file.name}`;
    const filepath = path.join(uploadsDir, filename);

    // Save file
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    fs.writeFileSync(filepath, buffer);

    // Read file content for processing
    const csvContent = buffer.toString('utf-8');

    // Perform schema detection and analysis
    const schemaDetection = FlexibleDataProcessor.detectSchema(csvContent);
    
    // Parse user mappings if provided
    let parsedUserMappings: Record<string, string> | undefined;
    if (userMappings) {
      try {
        parsedUserMappings = JSON.parse(userMappings);
      } catch (error) {
        console.error('Failed to parse user mappings:', error);
      }
    }

    // Process the dataset using flexible processor
    const processedData = FlexibleDataProcessor.processFlexibleDataset(
      csvContent,
      schemaDetection,
      parsedUserMappings
    );

    // Find or create partner
    let partner = await prisma.partner.findFirst({
      where: { name: partnerName }
    });

    if (!partner) {
      partner = await prisma.partner.create({
        data: {
          name: partnerName,
          vertical: inferVerticalFromSchema(schemaDetection.detectedSchema.type),
          transactionType: inferTransactionType(schemaDetection.detectedSchema.type)
        }
      });
    }

    // Create upload record
    const upload = await prisma.upload.create({
      data: {
        filename: file.name,
        originalName: file.name,
        originalPath: filepath,
        partnerId: partner.id,
        status: 'processing',
        uploadDate: new Date(),
        fileSize: buffer.length,
        rowCount: processedData.length,
        qualityScore: Math.round(schemaDetection.dataQualityAssessment.overallScore * 100),
        analysisResults: {
          schemaDetection: schemaDetection,
          detectedType: schemaDetection.detectedSchema.type,
          confidence: schemaDetection.confidence,
          applicableTemplates: schemaDetection.analysisTemplates
        } as any
      }
    });

    // Store processed campaign data
    const campaignDataRecords = processedData.map(row => ({
      uploadId: upload.id,
      date: parseDate(row.date), // Enhanced: flexible date field
      state: row.state || 'Unknown',
      revenue: parseNumber(row.revenue) || 0,
      conversions: parseNumber(row.conversions) || 0,
      campaignName: row.campaign || row.campaign_name || 'Unknown Campaign',
      source: row.source || row.advertising_source || 'Unknown Source',
      keyword: row.keyword || null,
      age: parseNumber(row.age) || null,
      gender: row.gender || null,
      deviceType: row.device || row.device_type || null,
      hour: parseNumber(row.hour) || null,
      weekday: row.weekday || null,
      additionalData: {
        originalRow: row,
        derivedMetrics: calculateDerivedMetrics(row, schemaDetection.detectedSchema),
        qualityFlags: assessRowQuality(row)
      } as any
    }));

    // Batch insert campaign data
    if (campaignDataRecords.length > 0) {
      const batchSize = 1000;
      for (let i = 0; i < campaignDataRecords.length; i += batchSize) {
        const batch = campaignDataRecords.slice(i, i + batchSize);
        await prisma.campaignData.createMany({
          data: batch,
          skipDuplicates: true
        });
      }
    }

    // Update upload status
    await prisma.upload.update({
      where: { id: upload.id },
      data: { status: 'completed' }
    });

    // Generate insights and recommendations
    const recommendations = generateRecommendations(schemaDetection, processedData);
    const qualityReport = generateQualityReport(schemaDetection.dataQualityAssessment);

    // Preview data (first 5 rows)
    const dataPreview = processedData.slice(0, 5);

    const response: FlexibleUploadResponse = {
      success: true,
      uploadId: upload.id,
      schemaDetection,
      recordsProcessed: processedData.length,
      dataPreview,
      recommendations,
      qualityReport
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Flexible upload processing error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to process upload',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }

}

// Helper functions  
function inferVerticalFromSchema(schemaType: string): string {
    switch (schemaType) {
      case 'medicare_campaign': return 'Healthcare';
      case 'ecommerce_campaign': return 'E-commerce';
      case 'lead_generation': return 'B2B Services';
      case 'display_advertising': return 'Brand Marketing';
      default: return 'General';
    }
  }

function inferTransactionType(schemaType: string): string {
    switch (schemaType) {
      case 'medicare_campaign': return 'Lead';
      case 'ecommerce_campaign': return 'Sale';
      case 'lead_generation': return 'Lead';
      case 'display_advertising': return 'Impression';
      default: return 'Conversion';
    }
  }

function parseDate(dateValue: any): Date {
    if (!dateValue) return new Date();
    
    try {
      const parsed = new Date(dateValue);
      return isNaN(parsed.getTime()) ? new Date() : parsed;
    } catch {
      return new Date();
    }
  }

function parseNumber(value: any): number | null {
    if (value === null || value === undefined || value === '') return null;
    const parsed = parseFloat(value);
    return isNaN(parsed) ? null : parsed;
  }

function calculateDerivedMetrics(row: any, schema: any): Record<string, number> {
    const derived: Record<string, number> = {};
    
    // Calculate common metrics based on available data
    if (row.revenue && row.conversions && row.conversions > 0) {
      derived.cpa = row.revenue / row.conversions;
    }
    
    if (row.conversions && row.impressions && row.impressions > 0) {
      derived.conversion_rate = (row.conversions / row.impressions) * 100;
    }
    
    if (row.revenue && row.cost && row.cost > 0) {
      derived.roas = row.revenue / row.cost;
    }
    
    if (row.clicks && row.impressions && row.impressions > 0) {
      derived.ctr = (row.clicks / row.impressions) * 100;
    }
    
    return derived;
  }

function assessRowQuality(row: any): string[] {
    const flags: string[] = [];
    
    if (!row.date) flags.push('missing_date');
    if (!row.revenue || row.revenue <= 0) flags.push('invalid_revenue');
    if (!row.conversions || row.conversions <= 0) flags.push('no_conversions');
    if (!row.state) flags.push('missing_geography');
    
    return flags;
  }

function generateRecommendations(
    schemaDetection: SchemaDetectionResult, 
    processedData: any[]
  ): FlexibleUploadResponse['recommendations'] {
    
    const analysisTemplates = schemaDetection.analysisTemplates;
    const nextSteps: string[] = [];
    const optimizationOpportunities: string[] = [];

    // Schema-specific recommendations
    switch (schemaDetection.detectedSchema.type) {
      case 'medicare_campaign':
        nextSteps.push('Run geographic performance analysis');
        nextSteps.push('Analyze age-based targeting effectiveness');
        nextSteps.push('Review source quality and bid optimization');
        optimizationOpportunities.push('State-level bid adjustments based on CPA variance');
        optimizationOpportunities.push('Age demographic targeting refinement');
        optimizationOpportunities.push('Temporal ad scheduling optimization');
        break;
        
      case 'ecommerce_campaign':
        nextSteps.push('Conduct product category performance analysis');
        nextSteps.push('Analyze customer lifetime value by segment');
        nextSteps.push('Review cross-channel attribution');
        optimizationOpportunities.push('Product category budget reallocation');
        optimizationOpportunities.push('Customer acquisition cost optimization');
        optimizationOpportunities.push('Seasonal trend capitalization');
        break;
        
      case 'lead_generation':
        nextSteps.push('Assess lead quality by source');
        nextSteps.push('Analyze industry-specific performance');
        nextSteps.push('Review qualification criteria effectiveness');
        optimizationOpportunities.push('Lead source quality improvement');
        optimizationOpportunities.push('Industry targeting expansion');
        optimizationOpportunities.push('Lead scoring model enhancement');
        break;
        
      default:
        nextSteps.push('Run comprehensive performance analysis');
        nextSteps.push('Identify key performance drivers');
        optimizationOpportunities.push('Performance variance analysis');
        optimizationOpportunities.push('Efficiency improvement identification');
    }

    // Data quality-based recommendations
    if (schemaDetection.dataQualityAssessment.overallScore < 0.8) {
      nextSteps.push('Address data quality issues before analysis');
    }

    if (processedData.length > 1000) {
      nextSteps.push('Consider advanced statistical analysis with large dataset');
      optimizationOpportunities.push('Machine learning-based optimization opportunities');
    }

    return {
      analysisTemplates,
      nextSteps,
      optimizationOpportunities
    };
  }

function generateQualityReport(
    assessment: SchemaDetectionResult['dataQualityAssessment']
  ): FlexibleUploadResponse['qualityReport'] {
    
    const issues: string[] = [];
    const strengths: string[] = [];

    // Identify issues
    Object.entries(assessment.missingData).forEach(([field, missingRate]) => {
      if (missingRate > 0.3) {
        issues.push(`High missing data rate in ${field}: ${(missingRate * 100).toFixed(1)}%`);
      }
    });

    if (assessment.overallScore < 0.6) {
      issues.push('Low overall data quality score - consider data cleaning');
    }

    // Identify strengths
    if (assessment.overallScore > 0.8) {
      strengths.push('High overall data quality score');
    }

    Object.entries(assessment.fieldQuality).forEach(([field, quality]) => {
      if (quality > 0.9) {
        strengths.push(`Excellent data completeness in ${field}`);
      }
    });

    if (issues.length === 0) {
      strengths.push('No significant data quality issues detected');
    }

    return {
      overallScore: assessment.overallScore,
      issues,
      strengths
    };
  }
