
import { Suspense } from 'react';
import EnterpriseAnalyticsDashboard from '@/components/enterprise-analytics-dashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, TrendingUp, Target, BarChart3 } from 'lucide-react';

export const dynamic = 'force-dynamic';

async function getUploads() {
  try {
    const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/data/uploads`, {
      cache: 'no-store'
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch uploads');
    }
    
    return response.json();
  } catch (error) {
    console.error('Error fetching uploads:', error);
    return [];
  }
}

async function getCampaignData() {
  try {
    const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/data/campaign`, {
      cache: 'no-store'
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch campaign data');
    }
    
    return response.json();
  } catch (error) {
    console.error('Error fetching campaign data:', error);
    return [];
  }
}

function LoadingState() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-center h-96">
        <div className="text-center space-y-4">
          <Brain className="h-16 w-16 animate-pulse mx-auto text-blue-500" />
          <div className="text-xl font-medium">Initializing Enterprise Analytics...</div>
          <div className="text-sm text-muted-foreground max-w-md">
            Loading advanced statistical analysis, pattern recognition, and optimization engines
          </div>
        </div>
      </div>
    </div>
  );
}

function NoDataState() {
  return (
    <div className="container mx-auto p-6">
      <div className="text-center space-y-6 py-12">
        <div className="space-y-4">
          <BarChart3 className="h-16 w-16 mx-auto text-gray-400" />
          <h2 className="text-2xl font-bold">No Campaign Data Available</h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Upload campaign data to unlock powerful enterprise-level analytics including 
            AI-powered insights, multi-dimensional analysis, and optimization recommendations.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mt-12">
          <Card>
            <CardHeader className="text-center">
              <Brain className="h-8 w-8 mx-auto text-blue-500 mb-2" />
              <CardTitle className="text-lg">AI-Powered Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-center">
                Automated pattern recognition, anomaly detection, and intelligent recommendations 
                powered by advanced statistical analysis
              </CardDescription>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="text-center">
              <Target className="h-8 w-8 mx-auto text-green-500 mb-2" />
              <CardTitle className="text-lg">Goal-Seeking Optimization</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-center">
                Scenario modeling, what-if analysis, and optimization algorithms to achieve 
                your target CPA and performance goals
              </CardDescription>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="text-center">
              <TrendingUp className="h-8 w-8 mx-auto text-purple-500 mb-2" />
              <CardTitle className="text-lg">Executive Reporting</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-center">
                Professional-grade reports with strategic recommendations, risk assessments, 
                and actionable business intelligence
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

async function AnalysisContent() {
  try {
    // Get available uploads
    const uploads = await getUploads();
    
    // Ensure uploads is always an array
    const uploadsArray = Array.isArray(uploads) ? uploads : [];
    
    if (uploadsArray.length === 0) {
      return <NoDataState />;
    }
    
    // Use the most recent completed upload
    const latestUpload = uploadsArray
      .filter((upload: any) => upload?.status === 'completed')
      .sort((a: any, b: any) => {
        const dateA = a?.uploadedAt ? new Date(a.uploadedAt).getTime() : 0;
        const dateB = b?.uploadedAt ? new Date(b.uploadedAt).getTime() : 0;
        return dateB - dateA;
      })[0];
    
    if (!latestUpload) {
      return <NoDataState />;
    }
    
    // Get campaign data - the API will return the latest available data
    const campaignData = await getCampaignData();
    
    // Ensure campaign data is an array
    const campaignDataArray = Array.isArray(campaignData) ? campaignData : [];
    
    if (campaignDataArray.length === 0) {
      return <NoDataState />;
    }
    
    return (
      <div className="container mx-auto">
        <EnterpriseAnalyticsDashboard 
          campaignData={campaignDataArray}
          uploadId={latestUpload.id}
        />
      </div>
    );
  } catch (error) {
    console.error('Error loading analysis data:', error);
    return <NoDataState />;
  }
}

export default function AnalysisPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <AnalysisContent />
    </Suspense>
  );
}
