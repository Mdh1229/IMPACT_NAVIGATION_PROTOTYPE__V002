const { analyzeDataQuality, generateStatisticalProfile, performMultiDimensionalAnalysis } = require('./lib/data-processing');

// Sample campaign data for testing
const sampleData = [
  { date_et: '6/23/2025', revenue: 30, state: 'TX', campaign_name: 'Health Plan One', volume: 1, dispo_sale: 0 },
  { date_et: '6/23/2025', revenue: 50, state: 'CA', campaign_name: 'Health Plan One', volume: 1, dispo_sale: 1 },
  { date_et: '6/21/2025', revenue: 30, state: 'FL', campaign_name: 'Health Plan One', volume: 1, dispo_sale: 0 },
  { date_et: '6/21/2025', revenue: 50, state: 'NY', campaign_name: 'Health Plan One', volume: 1, dispo_sale: 1 },
  { date_et: '5/15/2025', revenue: 25, state: 'TX', campaign_name: 'Health Plan One', volume: 1, dispo_sale: 1 }
];

async function testAnalysis() {
  try {
    console.log('Testing Statistical Analysis Engine...\n');
    
    // Test data quality analysis
    console.log('1. Data Quality Analysis:');
    const qualityResult = await analyzeDataQuality(sampleData);
    console.log(`- Overall Score: ${qualityResult.overallScore}%`);
    console.log(`- Total Rows: ${qualityResult.totalRows}`);
    console.log(`- Valid Rows: ${qualityResult.validRows}`);
    console.log(`- Field Reports: ${qualityResult.fieldReports.length} fields analyzed`);
    
    console.log('\n2. Statistical Profile:');
    console.log(`- Numeric Fields: ${qualityResult.statisticalProfile.numericFields.length}`);
    console.log(`- Categorical Fields: ${qualityResult.categoricalProfile.categoricalFields.length}`);
    console.log(`- Date Fields: ${qualityResult.temporalProfile.dateFields.length}`);
    
    console.log('\n✅ Statistical Analysis Engine: WORKING');
    
  } catch (error) {
    console.error('❌ Analysis Error:', error.message);
  }
}

testAnalysis();
