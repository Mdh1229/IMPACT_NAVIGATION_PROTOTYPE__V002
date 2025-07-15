
'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  AlertTriangle, 
  Brain,
  BarChart3,
  Target,
  Zap,
  Database,
  Settings,
  TrendingUp,
  MapPin,
  Clock,
  Users
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface FlexibleUploadResult {
  success: boolean;
  uploadId: string;
  schemaDetection: {
    detectedSchema: {
      type: string;
      name: string;
      description: string;
    };
    confidence: number;
    mappingRecommendations: Array<{
      sourceField: string;
      targetField: string;
      confidence: number;
    }>;
    analysisTemplates: string[];
  };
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

interface UploadStep {
  id: number;
  title: string;
  description: string;
  status: 'pending' | 'active' | 'completed' | 'error';
}

// Helper functions
const getSchemaIcon = (schemaType: string) => {
  switch (schemaType) {
    case 'medicare_campaign': return <Users className="h-5 w-5 text-blue-500" />;
    case 'ecommerce_campaign': return <TrendingUp className="h-5 w-5 text-green-500" />;
    case 'lead_generation': return <Target className="h-5 w-5 text-purple-500" />;
    case 'display_advertising': return <BarChart3 className="h-5 w-5 text-orange-500" />;
    default: return <Database className="h-5 w-5 text-gray-500" />;
  }
};

const getQualityColor = (score: number) => {
  if (score >= 0.8) return 'text-green-600';
  if (score >= 0.6) return 'text-yellow-600';
  return 'text-red-600';
};

export default function EnhancedFlexibleUploadDashboard() {
  const [uploadStep, setUploadStep] = useState<number>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [partnerName, setPartnerName] = useState<string>('');
  const [campaignType, setCampaignType] = useState<string>('auto_detect');
  const [uploadResult, setUploadResult] = useState<FlexibleUploadResult | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [fieldMappings, setFieldMappings] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const uploadSteps: UploadStep[] = [
    { id: 1, title: 'Data Upload', description: 'Select and upload your campaign data file', status: uploadStep === 1 ? 'active' : uploadStep > 1 ? 'completed' : 'pending' },
    { id: 2, title: 'Schema Detection', description: 'AI-powered analysis of your data structure', status: uploadStep === 2 ? 'active' : uploadStep > 2 ? 'completed' : 'pending' },
    { id: 3, title: 'Field Mapping', description: 'Configure data field mappings and validations', status: uploadStep === 3 ? 'active' : uploadStep > 3 ? 'completed' : 'pending' },
    { id: 4, title: 'Processing Complete', description: 'Data processed and ready for advanced analysis', status: uploadStep === 4 ? 'completed' : 'pending' }
  ];

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.name.toLowerCase().endsWith('.csv')) {
        toast({
          title: "Invalid File Type",
          description: "Please select a CSV file.",
          variant: "destructive"
        });
        return;
      }
      setSelectedFile(file);
    }
  }, [toast]);

  const handleUploadAndDetect = async () => {
    if (!selectedFile) {
      toast({
        title: "No File Selected",
        description: "Please select a CSV file to upload.",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    setUploadStep(2);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('partnerName', partnerName || 'Unknown Partner');
      formData.append('campaignType', campaignType);

      const response = await fetch('/api/upload/flexible', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result: FlexibleUploadResult = await response.json();
      setUploadResult(result);
      
      // Initialize field mappings with detected mappings
      const initialMappings: Record<string, string> = {};
      result.schemaDetection.mappingRecommendations.forEach(mapping => {
        if (mapping.confidence > 0.7) {
          initialMappings[mapping.targetField] = mapping.sourceField;
        }
      });
      setFieldMappings(initialMappings);

      setUploadStep(3);
      toast({
        title: "Upload Successful",
        description: `Processed ${result.recordsProcessed} records with ${(result.schemaDetection.confidence * 100).toFixed(0)}% schema confidence.`,
      });

    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Failed to upload file.",
        variant: "destructive"
      });
      setUploadStep(1);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFinalizeProcessing = () => {
    setUploadStep(4);
    toast({
      title: "Processing Complete",
      description: "Your data is now ready for advanced analysis and insights generation.",
    });
  };



  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Intelligent Data Upload</h1>
          <p className="text-muted-foreground mt-2">
            AI-powered data analysis and configuration for optimal campaign optimization
          </p>
        </div>
      </div>

      {/* Progress Steps */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            {uploadSteps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  step.status === 'completed' ? 'bg-green-500 border-green-500 text-white' :
                  step.status === 'active' ? 'bg-blue-500 border-blue-500 text-white' :
                  'border-gray-300 text-gray-400'
                }`}>
                  {step.status === 'completed' ? <CheckCircle className="w-5 h-5" /> : step.id}
                </div>
                {index < uploadSteps.length - 1 && (
                  <div className={`w-20 h-0.5 mx-4 ${
                    step.status === 'completed' ? 'bg-green-500' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="text-center">
            <h3 className="text-lg font-semibold">{uploadSteps[uploadStep - 1]?.title}</h3>
            <p className="text-muted-foreground">{uploadSteps[uploadStep - 1]?.description}</p>
          </div>
        </CardContent>
      </Card>

      <AnimatePresence mode="wait">
        {/* Step 1: File Upload */}
        {uploadStep === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Upload Campaign Data
                </CardTitle>
                <CardDescription>
                  Upload your campaign data CSV file. Our AI will automatically detect the data structure and suggest optimal configurations.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="partner-name">Partner/Client Name</Label>
                    <Input
                      id="partner-name"
                      placeholder="Enter partner or client name"
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="campaign-type">Campaign Type (Optional)</Label>
                    <Select value={campaignType} onValueChange={setCampaignType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Auto-detect campaign type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto_detect">Auto-detect</SelectItem>
                        <SelectItem value="medicare_campaign">Medicare/Healthcare</SelectItem>
                        <SelectItem value="ecommerce_campaign">E-commerce</SelectItem>
                        <SelectItem value="lead_generation">Lead Generation</SelectItem>
                        <SelectItem value="display_advertising">Display Advertising</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <div className="space-y-2">
                    <Label htmlFor="file-upload" className="cursor-pointer">
                      <span className="text-lg font-medium">Choose CSV file or drag and drop</span>
                      <Input
                        id="file-upload"
                        type="file"
                        accept=".csv"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Supports CSV files up to 100MB
                    </p>
                  </div>
                  {selectedFile && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center justify-center gap-2">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-600">
                          {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <Button 
                  onClick={handleUploadAndDetect} 
                  disabled={!selectedFile || isUploading}
                  className="w-full"
                  size="lg"
                >
                  {isUploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Brain className="mr-2 h-4 w-4" />
                      Upload & Analyze Data Structure
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 2: Schema Detection Results */}
        {uploadStep === 2 && isUploading && (
          <motion.div
            key="step2-loading"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <Card>
              <CardContent className="p-8 text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Analyzing Data Structure</h3>
                <p className="text-muted-foreground">
                  Our AI is examining your data to detect schema patterns and optimize field mappings...
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 3: Field Mapping and Configuration */}
        {uploadStep === 3 && uploadResult && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Schema Detection Results */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {getSchemaIcon(uploadResult.schemaDetection.detectedSchema.type)}
                    Schema Detection Results
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-semibold text-blue-900">
                      {uploadResult.schemaDetection.detectedSchema.name}
                    </h4>
                    <p className="text-sm text-blue-700 mt-1">
                      {uploadResult.schemaDetection.detectedSchema.description}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="secondary">
                        {(uploadResult.schemaDetection.confidence * 100).toFixed(0)}% confidence
                      </Badge>
                      <Badge variant="outline">
                        {uploadResult.recordsProcessed.toLocaleString()} records
                      </Badge>
                    </div>
                  </div>

                  <div>
                    <h5 className="font-medium mb-2">Data Quality Assessment</h5>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Overall Quality Score</span>
                        <span className={`font-medium ${getQualityColor(uploadResult.qualityReport.overallScore)}`}>
                          {(uploadResult.qualityReport.overallScore * 100).toFixed(0)}%
                        </span>
                      </div>
                      <Progress 
                        value={uploadResult.qualityReport.overallScore * 100} 
                        className="h-2"
                      />
                    </div>
                  </div>

                  {uploadResult.qualityReport.strengths.length > 0 && (
                    <div>
                      <h5 className="font-medium mb-2 text-green-700">Strengths</h5>
                      <ul className="text-sm space-y-1">
                        {uploadResult.qualityReport.strengths.map((strength, index) => (
                          <li key={index} className="flex items-center gap-2">
                            <CheckCircle className="h-3 w-3 text-green-600" />
                            {strength}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {uploadResult.qualityReport.issues.length > 0 && (
                    <div>
                      <h5 className="font-medium mb-2 text-yellow-700">Issues to Address</h5>
                      <ul className="text-sm space-y-1">
                        {uploadResult.qualityReport.issues.map((issue, index) => (
                          <li key={index} className="flex items-center gap-2">
                            <AlertTriangle className="h-3 w-3 text-yellow-600" />
                            {issue}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Recommendations */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5" />
                    Analysis Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h5 className="font-medium mb-2">Recommended Analysis Templates</h5>
                    <div className="space-y-2">
                      {uploadResult.recommendations.analysisTemplates.map((template, index) => (
                        <Badge key={index} variant="outline" className="mr-2">
                          {template.replace('_', ' ').toUpperCase()}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h5 className="font-medium mb-2">Next Steps</h5>
                    <ul className="text-sm space-y-1">
                      {uploadResult.recommendations.nextSteps.map((step, index) => (
                        <li key={index} className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                          {step}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h5 className="font-medium mb-2">Optimization Opportunities</h5>
                    <ul className="text-sm space-y-1">
                      {uploadResult.recommendations.optimizationOpportunities.map((opportunity, index) => (
                        <li key={index} className="flex items-center gap-2">
                          <TrendingUp className="h-3 w-3 text-green-600" />
                          {opportunity}
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Field Mappings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Field Mapping Configuration
                </CardTitle>
                <CardDescription>
                  Review and adjust how your data fields map to our analysis framework
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {uploadResult.schemaDetection.mappingRecommendations.map((mapping, index) => (
                    <div key={index} className="p-3 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-sm">{mapping.targetField}</span>
                        <Badge 
                          variant={mapping.confidence > 0.8 ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {(mapping.confidence * 100).toFixed(0)}%
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Maps to: <span className="font-mono">{mapping.sourceField}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex justify-end">
                  <Button onClick={handleFinalizeProcessing} size="lg">
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Finalize Configuration
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 4: Processing Complete */}
        {uploadStep === 4 && uploadResult && (
          <motion.div
            key="step4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <Card>
              <CardContent className="p-8 text-center">
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-green-700 mb-2">Processing Complete!</h3>
                <p className="text-muted-foreground mb-6">
                  Your data has been successfully processed and is ready for advanced analysis.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <Database className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                    <div className="text-lg font-bold text-blue-700">
                      {uploadResult.recordsProcessed.toLocaleString()}
                    </div>
                    <div className="text-sm text-blue-600">Records Processed</div>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <Brain className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <div className="text-lg font-bold text-green-700">
                      {(uploadResult.schemaDetection.confidence * 100).toFixed(0)}%
                    </div>
                    <div className="text-sm text-green-600">Schema Confidence</div>
                  </div>
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <Target className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                    <div className="text-lg font-bold text-purple-700">
                      {uploadResult.recommendations.optimizationOpportunities.length}
                    </div>
                    <div className="text-sm text-purple-600">Opportunities Identified</div>
                  </div>
                </div>

                <div className="flex justify-center gap-4">
                  <Button size="lg" className="px-8">
                    <BarChart3 className="mr-2 h-4 w-4" />
                    Start Analysis
                  </Button>
                  <Button variant="outline" size="lg" className="px-8">
                    <Zap className="mr-2 h-4 w-4" />
                    Generate Insights
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
