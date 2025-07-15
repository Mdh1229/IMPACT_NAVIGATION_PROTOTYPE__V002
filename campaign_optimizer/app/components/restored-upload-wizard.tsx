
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
  Settings,
  MapPin,
  Clock,
  Users,
  Edit3,
  Save,
  ArrowRight,
  ArrowLeft,
  Database,
  Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { VERTICAL_OPTIONS, TRANSACTION_TYPE_OPTIONS, FIELD_GROUPS, COMPREHENSIVE_SCHEMA } from '@/lib/types';
import IntelligentFieldMappingInterface from './intelligent-field-mapping-interface';

interface UploadResult {
  success: boolean;
  upload: {
    id: string;
    filename: string;
    originalName: string;
    status: string;
    totalRows: number;
    validRows: number;
    qualityScore: number;
    targetCpa: number | null;
    partner: {
      id: string;
      name: string;
      vertical: string;
      transactionType: string;
    };
    autoDetected: {
      partnerName: string | null;
      vertical: string | null;
      transactionType: string | null;
      finalPartnerName: string;
      wasPartnerCreated: boolean;
    };
    fieldMappings: Record<string, string>;
    // CRITICAL FIX: Add sample data and CSV columns for intelligent mapping
    sampleData?: Record<string, any>[];
    csvColumns?: string[];
    qualityReport: {
      overallScore: number;
      totalRows: number;
      validRows: number;
      issues: string[];
      fieldReports: any[];
    };
  };
}

interface UploadStep {
  id: number;
  title: string;
  description: string;
  status: 'pending' | 'active' | 'completed' | 'error';
}

export default function RestoredUploadWizard() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [partnerName, setPartnerName] = useState<string>('');
  const [targetCpa, setTargetCpa] = useState<string>('');
  const [vertical, setVertical] = useState<string>('');
  const [transactionType, setTransactionType] = useState<string>('');
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [fieldMappings, setFieldMappings] = useState<Record<string, string>>({});
  const [sampleData, setSampleData] = useState<Record<string, any>[]>([]);
  const [csvColumns, setCsvColumns] = useState<string[]>([]);
  const [mappingValidation, setMappingValidation] = useState<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
  }>({ isValid: false, errors: [], warnings: [] });
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const uploadSteps: UploadStep[] = [
    { 
      id: 1, 
      title: 'File Upload', 
      description: 'Select your campaign data CSV file', 
      status: currentStep === 1 ? 'active' : currentStep > 1 ? 'completed' : 'pending' 
    },
    { 
      id: 2, 
      title: 'Partner & Target', 
      description: 'Configure partner info and target CPA', 
      status: currentStep === 2 ? 'active' : currentStep > 2 ? 'completed' : 'pending' 
    },
    { 
      id: 3, 
      title: 'Field Mapping', 
      description: 'Review and adjust field mappings', 
      status: currentStep === 3 ? 'active' : currentStep > 3 ? 'completed' : 'pending' 
    },
    { 
      id: 4, 
      title: 'Complete', 
      description: 'Data processed and ready for analysis', 
      status: currentStep === 4 ? 'completed' : 'pending' 
    }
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

  const handleInitialUpload = async () => {
    if (!selectedFile) {
      toast({
        title: "No File Selected",
        description: "Please select a CSV file to upload.",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      // Don't require partner name at this stage - let auto-detection work
      if (partnerName.trim()) {
        formData.append('partnerId', partnerName.trim());
      }
      if (targetCpa.trim()) {
        formData.append('targetCpa', targetCpa.trim());
      }
      if (vertical.trim() && vertical !== 'auto') {
        formData.append('vertical', vertical.trim());
      }
      if (transactionType.trim() && transactionType !== 'auto') {
        formData.append('transactionType', transactionType.trim());
      }

      const response = await fetch('/api/upload/csv', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result: UploadResult = await response.json();
      setUploadResult(result);
      
      // CRITICAL FIX: Store sample data and CSV columns for intelligent mapping
      if (result.upload.sampleData && result.upload.csvColumns) {
        setSampleData(result.upload.sampleData);
        setCsvColumns(result.upload.csvColumns);
      }
      
      // Initialize field mappings with detected mappings
      setFieldMappings(result.upload.fieldMappings);
      
      // Update partner name with auto-detected value if not manually entered
      if (!partnerName.trim() && result.upload.autoDetected.partnerName) {
        setPartnerName(result.upload.autoDetected.partnerName);
      }
      
      // Update vertical and transaction type with auto-detected values if not manually entered
      if ((!vertical.trim() || vertical === 'auto') && result.upload.autoDetected.vertical) {
        setVertical(result.upload.autoDetected.vertical);
      }
      if ((!transactionType.trim() || transactionType === 'auto') && result.upload.autoDetected.transactionType) {
        setTransactionType(result.upload.autoDetected.transactionType);
      }

      setCurrentStep(2);
      toast({
        title: "Upload Successful",
        description: `Processed ${result.upload.totalRows} records. Partner: ${result.upload.partner.name}`,
      });

    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Failed to upload file.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handlePartnerConfirmation = () => {
    if (!uploadResult) return;
    
    // Update partner name if changed
    if (partnerName !== uploadResult.upload.partner.name) {
      toast({
        title: "Partner Name Updated",
        description: `Partner name updated to: ${partnerName}`,
      });
    }
    
    setCurrentStep(3);
  };



  const handleFinalizeProcessing = async () => {
    if (!uploadResult) {
      toast({
        title: "No Upload Data",
        description: "Please complete the upload process first.",
        variant: "destructive"
      });
      return;
    }

    if (!partnerName.trim()) {
      toast({
        title: "Partner Name Required",
        description: "Please enter a partner name.",
        variant: "destructive"
      });
      return;
    }

    // CRITICAL FIX: Sterilize partner name to lowercase
    const sterilizedPartnerName = partnerName.trim().toLowerCase();

    if (!targetCpa || parseFloat(targetCpa) <= 0) {
      toast({
        title: "Target CPA Required",
        description: "Please enter a valid target CPA.",
        variant: "destructive"
      });
      return;
    }

    // Check intelligent mapping validation
    if (!mappingValidation.isValid) {
      toast({
        title: "Field Mapping Issues",
        description: `Please fix the following issues: ${mappingValidation.errors.join(', ')}`,
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Call the data processing API with the upload ID and configuration
      const response = await fetch('/api/data/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uploadId: uploadResult.upload.id,
          columnMapping: fieldMappings,
          partnerName: sterilizedPartnerName,
          targetCpa: parseFloat(targetCpa),
          vertical: vertical || 'general',
          transactionType: transactionType || 'conversion'
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Data processing failed');
      }

      const result = await response.json();
      
      if (result.success) {
        setCurrentStep(4);
        toast({
          title: "Processing Complete",
          description: `Successfully processed ${result.summary?.totalRows || 'all'} rows. Your data is now ready for analysis!`,
        });

        // Navigate to analysis page after a short delay
        setTimeout(() => {
          window.location.href = '/analysis';
        }, 2000);
      } else {
        throw new Error(result.errors?.join(', ') || 'Processing failed');
      }

    } catch (error) {
      console.error('Processing error:', error);
      toast({
        title: "Processing Failed",
        description: error instanceof Error ? error.message : "Failed to process data.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getQualityColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Campaign Data Upload</h1>
          <p className="text-muted-foreground mt-2">
            Step-by-step upload with user control over partner configuration and field mapping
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
            <h3 className="text-lg font-semibold">{uploadSteps[currentStep - 1]?.title}</h3>
            <p className="text-muted-foreground">{uploadSteps[currentStep - 1]?.description}</p>
          </div>
        </CardContent>
      </Card>

      <AnimatePresence mode="wait">
        {/* Step 1: File Upload */}
        {currentStep === 1 && (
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
                  Upload your CSV file. Partner name and configuration will be auto-detected but you can override them.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="partner-name">Partner Name (Optional)</Label>
                    <Input
                      id="partner-name"
                      placeholder="Will be auto-detected from CSV"
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Leave blank to use auto-detection from CSV data
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="target-cpa">Target CPA ($)</Label>
                    <Input
                      id="target-cpa"
                      type="number"
                      placeholder="e.g., 50.00"
                      value={targetCpa}
                      onChange={(e) => setTargetCpa(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Your target cost per acquisition goal
                    </p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="vertical">Vertical (Optional)</Label>
                    <Select value={vertical} onValueChange={setVertical}>
                      <SelectTrigger>
                        <SelectValue placeholder="Auto-detect or select vertical" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Auto-detect from CSV</SelectItem>
                        {VERTICAL_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Will be auto-detected if not specified
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="transaction-type">Transaction Type (Optional)</Label>
                    <Select value={transactionType} onValueChange={setTransactionType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Auto-detect or select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Auto-detect from CSV</SelectItem>
                        {TRANSACTION_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Will be auto-detected if not specified
                    </p>
                  </div>
                </div>
                
                <div className="upload-area border-border hover:border-primary/50 bg-card">
                  <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <div className="space-y-2">
                    <Label htmlFor="file-upload" className="cursor-pointer">
                      <span className="text-lg font-medium text-card-foreground">Choose CSV file or drag and drop</span>
                      <Input
                        id="file-upload"
                        type="file"
                        accept=".csv"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Supports CSV files up to 100MB with 47-column structure
                    </p>
                  </div>
                  {selectedFile && (
                    <div className="mt-4 p-3 bg-primary/10 border border-primary/20 rounded-lg">
                      <div className="flex items-center justify-center gap-2">
                        <FileText className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium text-primary">
                          {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <Button 
                  onClick={handleInitialUpload} 
                  disabled={!selectedFile || isUploading}
                  className="w-full"
                  size="lg"
                >
                  {isUploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Uploading & Analyzing...
                    </>
                  ) : (
                    <>
                      <Brain className="mr-2 h-4 w-4" />
                      Upload & Auto-Detect Configuration
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 2: Partner & Target CPA Configuration */}
        {currentStep === 2 && uploadResult && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Auto-Detection Results */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5" />
                    Auto-Detection Results
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-accent/30 border border-border rounded-lg">
                    <h4 className="font-semibold text-card-foreground mb-2 flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Successfully Detected:
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Partner Name:</span>
                        <Badge variant="outline">{uploadResult.upload.autoDetected.partnerName || 'Not detected'}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Vertical:</span>
                        <Badge variant="outline">{uploadResult.upload.autoDetected.vertical || 'General'}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Transaction Type:</span>
                        <Badge variant="outline">{uploadResult.upload.autoDetected.transactionType || 'Conversion'}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Records Processed:</span>
                        <Badge variant="secondary">{uploadResult.upload.totalRows.toLocaleString()}</Badge>
                      </div>
                    </div>
                  </div>

                  {uploadResult.upload.autoDetected.wasPartnerCreated && (
                    <Alert>
                      <CheckCircle className="h-4 w-4" />
                      <AlertDescription>
                        New partner "{uploadResult.upload.partner.name}" was automatically created.
                      </AlertDescription>
                    </Alert>
                  )}

                  <div>
                    <h5 className="font-medium mb-2">Data Quality Score</h5>
                    <div className="flex items-center gap-2">
                      <Progress value={uploadResult.upload.qualityScore} className="flex-1" />
                      <span className={`font-medium ${getQualityColor(uploadResult.upload.qualityScore)}`}>
                        {uploadResult.upload.qualityScore}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Configuration */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Review & Edit Configuration
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="final-partner-name">Partner Name</Label>
                    <Input
                      id="final-partner-name"
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                      placeholder="Enter partner name"
                    />
                    <p className="text-xs text-muted-foreground">
                      You can edit the auto-detected partner name
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="final-target-cpa">Target CPA ($)</Label>
                    <Input
                      id="final-target-cpa"
                      type="number"
                      value={targetCpa}
                      onChange={(e) => setTargetCpa(e.target.value)}
                      placeholder="e.g., 50.00"
                    />
                    <p className="text-xs text-muted-foreground">
                      Set your cost per acquisition goal for analysis
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="final-vertical">Vertical</Label>
                      <Select value={vertical} onValueChange={setVertical}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select vertical" />
                        </SelectTrigger>
                        <SelectContent>
                          {VERTICAL_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        Select the business vertical for this campaign
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="final-transaction-type">Transaction Type</Label>
                      <Select value={transactionType} onValueChange={setTransactionType}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select transaction type" />
                        </SelectTrigger>
                        <SelectContent>
                          {TRANSACTION_TYPE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        Select the type of transactions being tracked
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 space-y-2">
                    <Label>Additional Notes (Optional)</Label>
                    <Textarea
                      placeholder="Add any notes about this upload or campaign..."
                      className="min-h-[80px]"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep(1)}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to File Upload
              </Button>
              <Button onClick={handlePartnerConfirmation}>
                Continue to Field Mapping
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Intelligent Field Mapping */}
        {currentStep === 3 && uploadResult && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <IntelligentFieldMappingInterface
              csvColumns={csvColumns.length > 0 ? csvColumns : Object.keys(fieldMappings)}
              sampleData={sampleData}
              onMappingChange={setFieldMappings}
              onValidationChange={(isValid, errors, warnings) => {
                setMappingValidation({ isValid, errors, warnings });
              }}
            />

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep(2)}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Configuration
              </Button>
              <Button 
                onClick={handleFinalizeProcessing} 
                disabled={isProcessing || !mappingValidation.isValid}
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Finalizing...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Finalize & Complete Upload
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 4: Complete */}
        {currentStep === 4 && uploadResult && (
          <motion.div
            key="step4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <Card>
              <CardContent className="p-8 text-center">
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-green-700 mb-2">Upload Complete!</h3>
                <p className="text-muted-foreground mb-6">
                  Your campaign data has been successfully processed and is ready for analysis.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="p-4 bg-card border border-border rounded-lg hover-lift">
                    <Database className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                    <div className="text-lg font-bold text-card-foreground">
                      {uploadResult.upload.totalRows.toLocaleString()}
                    </div>
                    <div className="text-sm text-muted-foreground">Records Processed</div>
                  </div>
                  <div className="p-4 bg-card border border-border rounded-lg hover-lift">
                    <Target className="h-8 w-8 text-green-500 mx-auto mb-2" />
                    <div className="text-lg font-bold text-card-foreground">
                      {uploadResult.upload.partner.name}
                    </div>
                    <div className="text-sm text-muted-foreground">Partner Configured</div>
                  </div>
                  <div className="p-4 bg-card border border-border rounded-lg hover-lift">
                    <MapPin className="h-8 w-8 text-purple-500 mx-auto mb-2" />
                    <div className="text-lg font-bold text-card-foreground">
                      {Object.values(fieldMappings).filter(v => v !== 'skip').length}
                    </div>
                    <div className="text-sm text-muted-foreground">Fields Mapped</div>
                  </div>
                  <div className="p-4 bg-card border border-border rounded-lg hover-lift">
                    <BarChart3 className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
                    <div className="text-lg font-bold text-card-foreground">
                      {targetCpa ? `$${targetCpa}` : 'Not Set'}
                    </div>
                    <div className="text-sm text-muted-foreground">Target CPA</div>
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
