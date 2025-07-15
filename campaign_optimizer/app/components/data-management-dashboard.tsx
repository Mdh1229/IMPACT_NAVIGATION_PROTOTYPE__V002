
'use client';

import { useState, useCallback, useEffect } from 'react';
import { Upload, FileText, CheckCircle, AlertTriangle, Database, Settings, BarChart3, MapPin, Clock, Users, Target, Zap, Info, AlertCircle, Search, RotateCcw, Eye, ArrowRight, Lightbulb, Star, TrendingUp, Shuffle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { 
  parseCSV, 
  suggestColumnMappingsEnhanced,
  suggestColumnMappings, 
  performDataQualityCheck, 
  transformCampaignData,
  autoPopulatePartnerName,
  validateMutuallyExclusiveFields,
  validateRequiredFields,
  extractCoverageTypes,
  validateCpaConfiguration,
  convertToSimpleMapping
} from '@/lib/data-processing';
import { 
  ColumnMapping, 
  EnhancedColumnMapping,
  MappingSuggestion,
  DataQualityCheck, 
  COMPREHENSIVE_SCHEMA,
  FIELD_GROUPS,
  VERTICAL_OPTIONS,
  TRANSACTION_TYPE_OPTIONS,
  DISPO_STATUS_STAGES,
  REQUIRED_FIELDS,
  FieldMappingConfig,
  CpaConfiguration,
  CpaConfigByCoverage
} from '@/lib/types';

interface UploadStep {
  id: 'upload' | 'mapping' | 'validation' | 'complete';
  title: string;
  description: string;
  status: 'pending' | 'active' | 'completed' | 'error';
}

export default function DataManagementDashboard() {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState<UploadStep['id']>('upload');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [csvData, setCsvData] = useState<Record<string, any>[]>([]);
  const [csvColumns, setCsvColumns] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({});
  const [enhancedMapping, setEnhancedMapping] = useState<EnhancedColumnMapping>({});
  const [qualityChecks, setQualityChecks] = useState<DataQualityCheck[]>([]);
  const [partnerName, setPartnerName] = useState('');
  const [targetCpa, setTargetCpa] = useState<number>(50);
  const [vertical, setVertical] = useState<string>('');
  const [transactionType, setTransactionType] = useState<string>('');
  const [dragOver, setDragOver] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [mappingErrors, setMappingErrors] = useState<string[]>([]);
  const [autoMappingApplied, setAutoMappingApplied] = useState(false);
  
  // Enhanced UI state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [mappingView, setMappingView] = useState<'enhanced' | 'simple'>('enhanced');
  const [showDataPreview, setShowDataPreview] = useState(true);
  const [draggedColumn, setDraggedColumn] = useState<string | null>(null);
  const [highlightedTarget, setHighlightedTarget] = useState<string | null>(null);

  // CPA Configuration state
  const [cpaConfiguration, setCpaConfiguration] = useState<CpaConfiguration>({
    defaultTargetCpa: 50,
    useMultipleCpaTargets: false,
    cpaTargetsByCoverage: {},
    fallbackCpa: 50
  });
  const [availableCoverageTypes, setAvailableCoverageTypes] = useState<string[]>([]);
  const [cpaConfigErrors, setCpaConfigErrors] = useState<string[]>([]);
  const [showAdvancedCpa, setShowAdvancedCpa] = useState(false);

  const steps: UploadStep[] = [
    {
      id: 'upload',
      title: 'Upload Data',
      description: 'Choose your campaign CSV file',
      status: currentStep === 'upload' ? 'active' : csvData.length > 0 ? 'completed' : 'pending'
    },
    {
      id: 'mapping',
      title: 'Map Columns',
      description: 'Map CSV columns to our schema',
      status: currentStep === 'mapping' ? 'active' : 
              Object.keys(columnMapping).length > 0 ? 'completed' : 'pending'
    },
    {
      id: 'validation',
      title: 'Validate Data',
      description: 'Check data quality and integrity',
      status: currentStep === 'validation' ? 'active' : 
              qualityChecks.length > 0 ? 'completed' : 'pending'
    },
    {
      id: 'complete',
      title: 'Ready for Analysis',
      description: 'Data is ready for optimization',
      status: currentStep === 'complete' ? 'completed' : 'pending'
    }
  ];

  const handleFileDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleFileDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleFileDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const csvFile = files.find(file => file.type === 'text/csv' || file.name.endsWith('.csv'));
    
    if (csvFile) {
      await handleFileUpload(csvFile);
    } else {
      toast({
        title: 'Invalid File Type',
        description: 'Please upload a CSV file.',
        variant: 'destructive'
      });
    }
  }, [toast]);

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleFileUpload(file);
    }
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setUploadProgress(0);
    setFile(file);

    try {
      // Simulate progress for UI feedback
      setUploadProgress(10);
      
      // First upload the file to the server
      const formData = new FormData();
      formData.append('file', file);

      setUploadProgress(30);

      const uploadResponse = await fetch('/api/upload/csv', {
        method: 'POST',
        body: formData,
      });

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      const uploadResult = await uploadResponse.json();
      setUploadProgress(60);
      
      // Then parse the CSV for column mapping
      const result = await parseCSV(file);
      setUploadProgress(80);
      
      if (result.errors.length > 0) {
        toast({
          title: 'Parsing Warnings',
          description: `Found ${result.errors.length} parsing issues`,
          variant: 'destructive'
        });
      }

      setCsvData(result.data);
      setCsvColumns(result.meta.fields || []);
      
      // Enhanced auto-mapping with confidence scores
      const enhancedSuggestions = suggestColumnMappingsEnhanced(result.meta.fields || []);
      setEnhancedMapping(enhancedSuggestions);
      
      // Legacy mapping for backward compatibility
      const legacyMapping = suggestColumnMappings(result.meta.fields || []);
      setColumnMapping(legacyMapping);
      setAutoMappingApplied(true);
      
      // Auto-populate partner name from data
      const autoPartnerName = autoPopulatePartnerName(result.data);
      if (autoPartnerName && !partnerName) {
        setPartnerName(autoPartnerName);
      }
      
      // Validate mappings
      const requiredErrors = validateRequiredFields(legacyMapping);
      const exclusiveErrors = validateMutuallyExclusiveFields(legacyMapping);
      setMappingErrors([...requiredErrors.errors, ...exclusiveErrors.errors]);
      
      // Store the server filename for later processing
      setFile(prev => {
        if (prev) {
          // Add server filename to file object for later use
          (prev as any).serverFileName = uploadResult.fileName;
        }
        return prev;
      });
      
      setUploadProgress(100);
      setCurrentStep('mapping');
      
      // Count high-confidence mappings
      const highConfidenceMappings = Object.values(enhancedSuggestions).filter(
        (mapping: any) => mapping.suggestion.confidence >= 0.8
      ).length;
      
      toast({
        title: 'File Uploaded Successfully',
        description: `Parsed ${result.data.length} rows with ${result.meta.fields?.length} columns. Found ${highConfidenceMappings} high-confidence mappings.`
      });

    } catch (error) {
      toast({
        title: 'Upload Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: 'destructive'
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleColumnMappingChange = (csvColumn: string, schemaField: string) => {
    const newMapping = {
      ...columnMapping,
      [csvColumn]: schemaField as keyof typeof COMPREHENSIVE_SCHEMA | 'skip'
    };
    
    setColumnMapping(newMapping);
    
    // Update enhanced mapping with user selection
    if (enhancedMapping[csvColumn]) {
      setEnhancedMapping(prev => ({
        ...prev,
        [csvColumn]: {
          ...prev[csvColumn],
          userSelected: schemaField as keyof typeof COMPREHENSIVE_SCHEMA | 'skip'
        }
      }));
    }
    
    // Detect coverage types if coverageType field is mapped
    if (schemaField === 'coverageType' && csvData.length > 0) {
      const coverageTypes = extractCoverageTypes(csvData, newMapping);
      setAvailableCoverageTypes(coverageTypes);
      
      // Initialize CPA targets for detected coverage types
      if (coverageTypes.length > 0) {
        setCpaConfiguration(prev => ({
          ...prev,
          cpaTargetsByCoverage: coverageTypes.reduce((acc, type) => {
            acc[type] = prev.defaultTargetCpa;
            return acc;
          }, {} as CpaConfigByCoverage)
        }));
        setShowAdvancedCpa(true);
      }
    }
    
    // Validate mappings when they change
    const requiredErrors = validateRequiredFields(newMapping);
    const exclusiveErrors = validateMutuallyExclusiveFields(newMapping);
    setMappingErrors([...requiredErrors.errors, ...exclusiveErrors.errors]);
  };

  // Enhanced drag and drop handlers
  const handleDragStart = (e: React.DragEvent, csvColumn: string) => {
    setDraggedColumn(csvColumn);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', csvColumn);
  };

  const handleDragEnd = () => {
    setDraggedColumn(null);
    setHighlightedTarget(null);
  };

  const handleDragOver = (e: React.DragEvent, targetField?: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (targetField) {
      setHighlightedTarget(targetField);
    }
  };

  const handleDragLeave = () => {
    setHighlightedTarget(null);
  };

  const handleDrop = (e: React.DragEvent, targetField: string) => {
    e.preventDefault();
    const csvColumn = e.dataTransfer.getData('text/plain');
    if (csvColumn) {
      handleColumnMappingChange(csvColumn, targetField);
    }
    setHighlightedTarget(null);
    setDraggedColumn(null);
  };

  // Confidence level helpers
  const getConfidenceLevel = (confidence: number): 'high' | 'medium' | 'low' | 'none' => {
    if (confidence >= 0.8) return 'high';
    if (confidence >= 0.6) return 'medium';
    if (confidence >= 0.3) return 'low';
    return 'none';
  };

  const getConfidenceIcon = (confidence: number) => {
    const level = getConfidenceLevel(confidence);
    switch (level) {
      case 'high': return <Star className="h-3 w-3" />;
      case 'medium': return <TrendingUp className="h-3 w-3" />;
      case 'low': return <Lightbulb className="h-3 w-3" />;
      default: return null;
    }
  };

  // Filter functions
  const filteredColumns = csvColumns.filter(column =>
    column.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSchemaFields = Object.keys(COMPREHENSIVE_SCHEMA).filter(field =>
    field.toLowerCase().includes(searchTerm.toLowerCase()) ||
    field.replace(/([A-Z])/g, ' $1').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Get data preview for a column
  const getColumnPreview = (column: string): string[] => {
    return csvData.slice(0, 5).map(row => row[column]).filter(val => val != null);
  };

  // Bulk actions
  const acceptAllHighConfidenceMappings = () => {
    const newMapping = { ...columnMapping };
    let changesCount = 0;

    Object.entries(enhancedMapping).forEach(([column, mapping]) => {
      if (mapping.suggestion.confidence >= 0.8 && mapping.suggestion.field !== 'skip') {
        newMapping[column] = mapping.suggestion.field;
        changesCount++;
      }
    });

    setColumnMapping(newMapping);
    
    const requiredErrors = validateRequiredFields(newMapping);
    const exclusiveErrors = validateMutuallyExclusiveFields(newMapping);
    setMappingErrors([...requiredErrors.errors, ...exclusiveErrors.errors]);

    toast({
      title: 'High-Confidence Mappings Applied',
      description: `Applied ${changesCount} high-confidence mapping suggestions.`
    });
  };

  const clearAllMappings = () => {
    const clearedMapping = Object.keys(columnMapping).reduce((acc, key) => {
      acc[key] = 'skip';
      return acc;
    }, {} as ColumnMapping);
    
    setColumnMapping(clearedMapping);
    setAutoMappingApplied(false);
    
    // Clear user selections in enhanced mapping
    setEnhancedMapping(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        updated[key] = { ...updated[key], userSelected: 'skip' };
      });
      return updated;
    });
    
    const requiredErrors = validateRequiredFields(clearedMapping);
    const exclusiveErrors = validateMutuallyExclusiveFields(clearedMapping);
    setMappingErrors([...requiredErrors.errors, ...exclusiveErrors.errors]);
  };

  // Reset auto-mapping function
  const resetAutoMapping = () => {
    if (csvData.length > 0) {
      // Enhanced auto-mapping
      const enhancedSuggestions = suggestColumnMappingsEnhanced(csvData);
      setEnhancedMapping(enhancedSuggestions);
      
      // Legacy mapping for backward compatibility
      const suggestions = suggestColumnMappings(csvData);
      setColumnMapping(suggestions);
      setAutoMappingApplied(true);
      
      const requiredErrors = validateRequiredFields(suggestions);
      const exclusiveErrors = validateMutuallyExclusiveFields(suggestions);
      setMappingErrors([...requiredErrors.errors, ...exclusiveErrors.errors]);
      
      // Count high-confidence mappings
      const highConfidenceMappings = Object.values(enhancedSuggestions).filter(
        (mapping: any) => mapping.suggestion.confidence >= 0.8
      ).length;
      
      toast({
        title: 'Auto-mapping Applied',
        description: `Found ${highConfidenceMappings} high-confidence mappings. Review and adjust as needed.`
      });
    }
  };

  // CPA Configuration handlers
  const handleCpaConfigurationChange = (updates: Partial<CpaConfiguration>) => {
    const newConfig = { ...cpaConfiguration, ...updates };
    setCpaConfiguration(newConfig);
    
    // Validate CPA configuration
    const errors = validateCpaConfiguration(newConfig);
    setCpaConfigErrors(errors);
  };

  const handleCoverageTypeCpaChange = (coverageType: string, cpa: number) => {
    setCpaConfiguration(prev => ({
      ...prev,
      cpaTargetsByCoverage: {
        ...prev.cpaTargetsByCoverage,
        [coverageType]: cpa
      }
    }));
    
    // Validate updated configuration
    const newConfig = {
      ...cpaConfiguration,
      cpaTargetsByCoverage: {
        ...cpaConfiguration.cpaTargetsByCoverage,
        [coverageType]: cpa
      }
    };
    const errors = validateCpaConfiguration(newConfig);
    setCpaConfigErrors(errors);
  };

  const toggleMultipleCpaTargets = () => {
    const newUseMultiple = !cpaConfiguration.useMultipleCpaTargets;
    setCpaConfiguration(prev => ({
      ...prev,
      useMultipleCpaTargets: newUseMultiple
    }));
    
    if (newUseMultiple && availableCoverageTypes.length === 0) {
      // Try to detect coverage types from current mapping
      if (csvData.length > 0) {
        const coverageTypes = extractCoverageTypes(csvData, columnMapping);
        setAvailableCoverageTypes(coverageTypes);
        
        if (coverageTypes.length > 0) {
          setCpaConfiguration(prev => ({
            ...prev,
            cpaTargetsByCoverage: coverageTypes.reduce((acc, type) => {
              acc[type] = prev.defaultTargetCpa;
              return acc;
            }, {} as CpaConfigByCoverage)
          }));
        }
      }
    }
  };



  const validateData = async () => {
    if (!csvData.length || !columnMapping) return;

    // Perform data quality checks
    const analysis = await performDataQualityCheck(csvData);
    // Convert DataQualityAnalysis to DataQualityCheck[] format
    const checks = analysis.fieldReports?.map((report: any) => ({
      column: report.fieldName || '',
      totalRows: analysis.totalRows || 0,
      nullCount: report.nullCount || 0,
      nullPercentage: report.nullPercentage || 0,
      uniqueCount: report.uniqueCount || 0,
      duplicateCount: report.duplicateCount || 0,
      outlierCount: report.outlierCount || 0,
      dataType: report.dataType || 'string',
      isValid: !report.issues || report.issues.length === 0,
      issues: report.issues || []
    })) || [];
    setQualityChecks(checks);
    setCurrentStep('validation');

    // Check if we have required fields mapped
    const requiredFields = ['date', 'revenue', 'volume', 'conversions'];
    const mappedFields = Object.values(columnMapping);
    const missingRequired = requiredFields.filter(field => !mappedFields.includes(field as any));

    if (missingRequired.length > 0) {
      toast({
        title: 'Missing Required Fields',
        description: `Please map these required fields: ${missingRequired.join(', ')}`,
        variant: 'destructive'
      });
      return;
    }

    // Check overall data quality
    const criticalIssues = checks.filter(check => !check.isValid);
    if (criticalIssues.length > 0) {
      toast({
        title: 'Data Quality Issues',
        description: `Found ${criticalIssues.length} critical issues that need attention`,
        variant: 'destructive'
      });
    } else {
      toast({
        title: 'Data Validation Passed',
        description: 'Your data is ready for analysis!'
      });
      setCurrentStep('complete');
    }
  };

  const saveAndProceed = async () => {
    if (!partnerName.trim()) {
      toast({
        title: 'Partner Name Required',
        description: 'Please enter a partner name before proceeding',
        variant: 'destructive'
      });
      return;
    }

    if (!file || !(file as any).serverFileName) {
      toast({
        title: 'No File Found',
        description: 'Please upload a file first',
        variant: 'destructive'
      });
      return;
    }

    setProcessing(true);

    try {
      // Validate required configuration
      if (!cpaConfiguration.defaultTargetCpa || cpaConfiguration.defaultTargetCpa <= 0) {
        toast({
          title: 'Target CPA Required',
          description: 'Please enter a valid default target CPA greater than 0',
          variant: 'destructive'
        });
        setProcessing(false);
        return;
      }

      // Validate CPA configuration
      const cpaErrors = validateCpaConfiguration(cpaConfiguration);
      if (cpaErrors.length > 0) {
        toast({
          title: 'CPA Configuration Issues',
          description: cpaErrors.join(', '),
          variant: 'destructive'
        });
        setProcessing(false);
        return;
      }

      if (!vertical) {
        toast({
          title: 'Vertical Required',
          description: 'Please select a vertical',
          variant: 'destructive'
        });
        setProcessing(false);
        return;
      }

      if (!transactionType) {
        toast({
          title: 'Transaction Type Required',
          description: 'Please select a transaction type',
          variant: 'destructive'
        });
        setProcessing(false);
        return;
      }

      // Call the comprehensive data processing API
      const response = await fetch('/api/data/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: (file as any).serverFileName,
          columnMapping,
          config: {
            partnerName,
            targetCpa: cpaConfiguration.defaultTargetCpa,
            cpaConfiguration,
            vertical,
            transactionType
          }
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Data processing failed');
      }

      const result = await response.json();
      
      if (result.errors && result.errors.length > 0) {
        toast({
          title: 'Data Processing Issues',
          description: `${result.errors.length} rows had issues during processing`,
          variant: 'destructive'
        });
      }

      // Also store summary in localStorage for the analysis page
      localStorage.setItem('campaignData', JSON.stringify({
        partnerName,
        uploadId: result.uploadId,
        processedRows: result.processedRows,
        totalRows: result.totalRows,
        mapping: columnMapping,
        uploadDate: new Date().toISOString()
      }));

      toast({
        title: 'Data Saved Successfully',
        description: `${result.processedRows} of ${result.totalRows} rows saved to database. Ready for analysis!`
      });

      // Navigate to analysis page after short delay
      setTimeout(() => {
        window.location.href = '/analysis';
      }, 1000);

    } catch (error) {
      toast({
        title: 'Save Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: 'destructive'
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Progress Steps */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Data Upload Progress
          </CardTitle>
          <CardDescription>
            Follow these steps to prepare your campaign data for analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-start space-x-3">
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step.status === 'completed' ? 'bg-green-100 text-green-800' :
                  step.status === 'active' ? 'bg-primary text-primary-foreground' :
                  'bg-muted text-muted-foreground'
                }`}>
                  {step.status === 'completed' ? <CheckCircle className="h-4 w-4" /> : index + 1}
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-medium">{step.title}</h4>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Step 1: File Upload */}
      {currentStep === 'upload' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload Campaign Data
            </CardTitle>
            <CardDescription>
              Upload your CSV file containing campaign performance data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Partner Name Input */}
              <div className="space-y-2">
                <Label htmlFor="partner-name">Partner/Client Name</Label>
                <Input
                  id="partner-name"
                  placeholder="Enter partner or client name"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                />
              </div>

              {/* File Upload Area */}
              <div
                className={`upload-area cursor-pointer ${dragOver ? 'drag-over' : ''}`}
                onDragOver={handleFileDragOver}
                onDragLeave={handleFileDragLeave}
                onDrop={handleFileDrop}
                onClick={() => document.getElementById('file-upload')?.click()}
              >
                <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">
                  Drop your CSV file here
                </h3>
                <p className="text-muted-foreground mb-4">
                  or click anywhere to browse files
                </p>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileInput}
                  className="hidden"
                  id="file-upload"
                />
                <Button variant="outline" className="pointer-events-none" disabled={uploading}>
                  {uploading ? 'Uploading...' : 'Browse Files'}
                </Button>
              </div>

              {file && (
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <FileText className="h-4 w-4" />
                  <span>{file.name} ({(file.size / 1024).toFixed(1)} KB)</span>
                </div>
              )}

              {uploading && (
                <div className="space-y-2">
                  <Progress value={uploadProgress} className="w-full" />
                  <p className="text-sm text-muted-foreground text-center">
                    {uploadProgress < 30 ? 'Uploading file...' :
                     uploadProgress < 60 ? 'Processing upload...' :
                     uploadProgress < 80 ? 'Parsing CSV data...' :
                     uploadProgress < 100 ? 'Analyzing columns...' : 'Complete!'}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Enhanced Column Mapping */}
      {currentStep === 'mapping' && csvColumns.length > 0 && (
        <TooltipProvider>
          <div className="space-y-6">
            {/* Configuration Section */}
            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Campaign Configuration
                </CardTitle>
                <CardDescription>
                  Configure basic campaign settings and metadata
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="partner-name-mapping">Partner/Client Name</Label>
                    <Input
                      id="partner-name-mapping"
                      placeholder="Partner name (auto-populated if available)"
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                      className="search-input"
                    />
                    {autoMappingApplied && partnerName && (
                      <p className="text-xs text-muted-foreground">Auto-populated from data</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="target-cpa" className="flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Default Target CPA ($)
                    </Label>
                    <Input
                      id="target-cpa"
                      type="number"
                      placeholder="50"
                      min="0.01"
                      step="0.01"
                      value={cpaConfiguration.defaultTargetCpa}
                      onChange={(e) => handleCpaConfigurationChange({ 
                        defaultTargetCpa: Number(e.target.value) 
                      })}
                      className="search-input"
                    />
                    <p className="text-xs text-muted-foreground">
                      Primary CPA target for optimization analysis
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="vertical">Vertical</Label>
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
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="transaction-type">Transaction Type</Label>
                    <Select value={transactionType} onValueChange={setTransactionType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {TRANSACTION_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Advanced CPA Configuration Section */}
            <Card className="hover-lift">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5" />
                      Advanced CPA Configuration
                    </CardTitle>
                    <CardDescription>
                      Configure multiple CPA targets by coverage type for precise optimization
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAdvancedCpa(!showAdvancedCpa)}
                  >
                    {showAdvancedCpa ? 'Hide Advanced' : 'Show Advanced'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Multiple CPA Targets Toggle */}
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Shuffle className="h-4 w-4" />
                        <span className="font-medium">Multiple CPA Targets by Coverage Type</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Set different target CPAs for different coverage types in your data
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={toggleMultipleCpaTargets}
                        disabled={availableCoverageTypes.length === 0}
                      >
                        {cpaConfiguration.useMultipleCpaTargets ? 'Disable' : 'Enable'}
                      </Button>
                    </div>
                  </div>

                  {/* Coverage Types Info */}
                  {availableCoverageTypes.length > 0 && (
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Info className="h-4 w-4 text-blue-500" />
                        <span className="text-sm font-medium">Detected Coverage Types</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {availableCoverageTypes.map((type) => (
                          <Badge key={type} variant="secondary" className="text-xs">
                            {type}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Advanced CPA Configuration Interface */}
                  {showAdvancedCpa && cpaConfiguration.useMultipleCpaTargets && (
                    <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4" />
                        <h4 className="font-medium">Coverage-Specific CPA Targets</h4>
                      </div>
                      
                      {availableCoverageTypes.length > 0 ? (
                        <div className="space-y-3">
                          {availableCoverageTypes.map((coverageType) => (
                            <div key={coverageType} className="flex items-center justify-between p-3 border rounded-lg bg-background">
                              <div className="space-y-1">
                                <span className="font-medium text-sm">{coverageType}</span>
                                <p className="text-xs text-muted-foreground">
                                  Target CPA for {coverageType} coverage
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">$</span>
                                <Input
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  value={cpaConfiguration.cpaTargetsByCoverage?.[coverageType] || cpaConfiguration.defaultTargetCpa}
                                  onChange={(e) => handleCoverageTypeCpaChange(coverageType, Number(e.target.value))}
                                  className="w-24 text-right"
                                />
                              </div>
                            </div>
                          ))}
                          
                          {/* Fallback CPA */}
                          <div className="flex items-center justify-between p-3 border rounded-lg bg-orange-50 dark:bg-orange-950/20">
                            <div className="space-y-1">
                              <span className="font-medium text-sm flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 text-orange-500" />
                                Fallback CPA
                              </span>
                              <p className="text-xs text-muted-foreground">
                                CPA for unmapped or new coverage types
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-muted-foreground">$</span>
                              <Input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={cpaConfiguration.fallbackCpa || cpaConfiguration.defaultTargetCpa}
                                onChange={(e) => handleCpaConfigurationChange({ 
                                  fallbackCpa: Number(e.target.value) 
                                })}
                                className="w-24 text-right"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <Alert>
                          <Info className="h-4 w-4" />
                          <AlertDescription>
                            Map a "Coverage Type" column in your data to enable coverage-specific CPA targets.
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  )}

                  {/* CPA Configuration Validation */}
                  {cpaConfigErrors.length > 0 && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        <div className="space-y-1">
                          <p className="font-medium">CPA Configuration Issues:</p>
                          {cpaConfigErrors.map((error, index) => (
                            <p key={index} className="text-sm">• {error}</p>
                          ))}
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* CPA Configuration Summary */}
                  {cpaConfiguration.useMultipleCpaTargets && availableCoverageTypes.length > 0 && (
                    <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm font-medium text-green-700 dark:text-green-300">
                          CPA Configuration Summary
                        </span>
                      </div>
                      <div className="text-xs text-green-600 dark:text-green-400 space-y-1">
                        <p>• Default CPA: ${cpaConfiguration.defaultTargetCpa}</p>
                        <p>• Coverage-specific targets: {Object.keys(cpaConfiguration.cpaTargetsByCoverage || {}).length}</p>
                        <p>• Fallback CPA: ${cpaConfiguration.fallbackCpa || cpaConfiguration.defaultTargetCpa}</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Enhanced Column Mapping Section */}
            <Card className="hover-lift">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Settings className="h-5 w-5" />
                      Intelligent Field Mapping
                    </CardTitle>
                    <CardDescription>
                      Drag and drop CSV columns to target fields, or use our intelligent auto-mapping suggestions
                    </CardDescription>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant={mappingView === 'enhanced' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setMappingView('enhanced')}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      Enhanced
                    </Button>
                    <Button
                      variant={mappingView === 'simple' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setMappingView('simple')}
                    >
                      Simple
                    </Button>
                  </div>
                </div>
                
                {/* Status and Controls */}
                <div className="flex items-center justify-between pt-4">
                  <div className="flex items-center gap-2">
                    {autoMappingApplied && (
                      <Badge variant="secondary" className="flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        Auto-mapped
                      </Badge>
                    )}
                    {mappingErrors.length === 0 ? (
                      <Badge variant="default" className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Valid
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        {mappingErrors.length} issues
                      </Badge>
                    )}
                    
                    {Object.values(enhancedMapping).filter(m => m.suggestion.confidence >= 0.8).length > 0 && (
                      <Badge variant="outline" className="flex items-center gap-1">
                        <Star className="h-3 w-3" />
                        {Object.values(enhancedMapping).filter(m => m.suggestion.confidence >= 0.8).length} high-confidence
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="outline" size="sm" onClick={acceptAllHighConfidenceMappings}>
                          <Star className="h-4 w-4 mr-1" />
                          Accept High-Confidence
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Accept all mappings with 80%+ confidence</p>
                      </TooltipContent>
                    </Tooltip>
                    
                    <Button variant="outline" size="sm" onClick={resetAutoMapping}>
                      <RotateCcw className="h-4 w-4 mr-1" />
                      Re-analyze
                    </Button>
                    
                    <Button variant="outline" size="sm" onClick={clearAllMappings}>
                      <X className="h-4 w-4 mr-1" />
                      Clear All
                    </Button>
                  </div>
                </div>

                {/* Search and Filter */}
                <div className="pt-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search columns and fields..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 search-input"
                    />
                  </div>
                </div>

                {/* Validation Errors */}
                {mappingErrors.length > 0 && (
                  <Alert className="mt-4">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      <div className="space-y-1">
                        <p className="font-medium">Mapping Issues:</p>
                        {mappingErrors.map((error, index) => (
                          <p key={index} className="text-sm">• {error}</p>
                        ))}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}
              </CardHeader>
              <CardContent>
                {mappingView === 'enhanced' ? (
                  /* Enhanced Side-by-Side Mapping Interface */
                  <div className="mapping-container slide-in-from-left">
                    {/* CSV Columns Panel */}
                    <div className="space-y-4">
                      <div className="field-group-header">
                        <FileText className="h-4 w-4" />
                        <h3>CSV Columns ({filteredColumns.length})</h3>
                      </div>
                      
                      <div className="mapping-source-list">
                        {filteredColumns.map((column) => {
                          const mapping = enhancedMapping[column];
                          const currentMapping = columnMapping[column] || 'skip';
                          const isHighConfidence = mapping?.suggestion.confidence >= 0.8;
                          const previewData = getColumnPreview(column);
                          
                          return (
                            <div
                              key={column}
                              className={`mapping-column-item ${
                                currentMapping !== 'skip' ? 'mapped' : ''
                              } ${draggedColumn === column ? 'dragging' : ''}`}
                              draggable
                              onDragStart={(e) => handleDragStart(e, column)}
                              onDragEnd={handleDragEnd}
                            >
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-sm truncate">{column}</span>
                                  {mapping && (
                                    <div className={`confidence-indicator confidence-${getConfidenceLevel(mapping.suggestion.confidence)}`}>
                                      {getConfidenceIcon(mapping.suggestion.confidence)}
                                      <span>{Math.round(mapping.suggestion.confidence * 100)}%</span>
                                    </div>
                                  )}
                                </div>
                                
                                {mapping && mapping.suggestion.field !== 'skip' && (
                                  <div className="flex items-center gap-2 mt-1">
                                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground">
                                      {mapping.suggestion.field.replace(/([A-Z])/g, ' $1')}
                                    </span>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p className="text-xs">{mapping.suggestion.reasoning}</p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </div>
                                )}
                                
                                {showDataPreview && previewData.length > 0 && (
                                  <div className="data-preview mt-2">
                                    <div className="text-xs font-medium mb-1">Sample data:</div>
                                    <div className="text-xs space-y-1">
                                      {previewData.slice(0, 3).map((value, idx) => (
                                        <div key={idx} className="truncate">
                                          {String(value).length > 30 ? `${String(value).substring(0, 30)}...` : String(value)}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                              
                              <div className="flex items-center gap-2">
                                {currentMapping !== 'skip' && (
                                  <Badge variant="outline" className="text-xs">
                                    Mapped
                                  </Badge>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleColumnMappingChange(column, 'skip')}
                                  className="h-6 w-6 p-0"
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Target Fields Panel */}
                    <div className="space-y-4">
                      <div className="field-group-header">
                        <Target className="h-4 w-4" />
                        <h3>Target Fields</h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowDataPreview(!showDataPreview)}
                          className="ml-auto"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          {showDataPreview ? 'Hide' : 'Show'} Previews
                        </Button>
                      </div>
                      
                      <div className="mapping-target-list">
                        {Object.entries(FIELD_GROUPS)
                          .sort((a, b) => a[1].order - b[1].order)
                          .map(([groupName, groupData]) => (
                            <div key={groupName} className="space-y-3">
                              <div className="field-group-header">
                                {groupName === 'Core Required' && <Target className="h-4 w-4 text-red-500" />}
                                {groupName === 'Basic Information' && <Info className="h-4 w-4 text-blue-500" />}
                                {groupName === 'Core Dimensions' && <MapPin className="h-4 w-4 text-green-500" />}
                                {groupName === 'Advanced Dimensions' && <Settings className="h-4 w-4 text-purple-500" />}
                                {groupName === 'Demographics' && <Users className="h-4 w-4 text-orange-500" />}
                                {groupName === 'Technical' && <Database className="h-4 w-4 text-gray-500" />}
                                {groupName === 'Sales/Dispo Status' && <BarChart3 className="h-4 w-4 text-blue-500" />}
                                {groupName === 'Transaction Identifiers' && <FileText className="h-4 w-4 text-indigo-500" />}
                                <span className="text-sm font-medium">{groupName}</span>
                              </div>
                              
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                {groupData.fields
                                  .filter(field => !searchTerm || 
                                    field.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                    field.replace(/([A-Z])/g, ' $1').toLowerCase().includes(searchTerm.toLowerCase())
                                  )
                                  .map((field) => {
                                    const mappedColumn = Object.entries(columnMapping).find(([_, mapping]) => mapping === field)?.[0];
                                    const isMapped = Boolean(mappedColumn);
                                    const isRequired = REQUIRED_FIELDS.includes(field as any);
                                    
                                    return (
                                      <div
                                        key={field}
                                        className={`mapping-target-item ${
                                          highlightedTarget === field ? 'can-drop' : ''
                                        } ${isMapped ? 'mapped' : ''}`}
                                        onDragOver={(e) => handleDragOver(e, field)}
                                        onDragLeave={() => handleDragLeave()}
                                        onDrop={(e) => handleDrop(e, field)}
                                      >
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2">
                                            <span className={`text-sm font-medium ${isRequired ? 'text-red-600 dark:text-red-400' : ''}`}>
                                              {field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                                              {isRequired && <span className="text-red-500 ml-1">*</span>}
                                            </span>
                                          </div>
                                          
                                          {mappedColumn && (
                                            <div className="flex items-center gap-2 mt-1">
                                              <span className="text-xs text-muted-foreground">← {mappedColumn}</span>
                                              {enhancedMapping[mappedColumn] && (
                                                <div className={`confidence-indicator confidence-${getConfidenceLevel(enhancedMapping[mappedColumn].suggestion.confidence)}`}>
                                                  {getConfidenceIcon(enhancedMapping[mappedColumn].suggestion.confidence)}
                                                  <span>{Math.round(enhancedMapping[mappedColumn].suggestion.confidence * 100)}%</span>
                                                </div>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                        
                                        {isMapped && (
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => mappedColumn && handleColumnMappingChange(mappedColumn, 'skip')}
                                            className="h-6 w-6 p-0"
                                          >
                                            <X className="h-3 w-3" />
                                          </Button>
                                        )}
                                      </div>
                                    );
                                  })}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Comprehensive Dropdown-Based Interface */
                  <div className="space-y-6 slide-in-from-right">
                    <div className="grid grid-cols-1 gap-6">
                      {/* CSV Columns with Dropdowns */}
                      <div className="space-y-4">
                        <div className="field-group-header">
                          <FileText className="h-4 w-4" />
                          <h3>Column Mapping ({csvColumns.length} columns)</h3>
                          <div className="ml-auto flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {Object.values(columnMapping).filter(m => m !== 'skip').length} mapped
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowDataPreview(!showDataPreview)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              {showDataPreview ? 'Hide' : 'Show'} Previews
                            </Button>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          {filteredColumns.map((column) => {
                            const mapping = enhancedMapping[column];
                            const currentMapping = columnMapping[column] || 'skip';
                            const isRequired = currentMapping !== 'skip' && REQUIRED_FIELDS.includes(currentMapping as any);
                            const previewData = getColumnPreview(column);
                            
                            // Create grouped options for dropdown
                            const getGroupedOptions = () => {
                              const groups: Array<{groupName: string, options: Array<{value: string, label: string, isRequired?: boolean}>}> = [];
                              
                              // Add None/Unmapped option
                              groups.push({
                                groupName: 'Actions',
                                options: [{ value: 'skip', label: '🚫 Skip Column / Unmapped' }]
                              });
                              
                              // Add grouped field options
                              Object.entries(FIELD_GROUPS)
                                .sort((a, b) => a[1].order - b[1].order)
                                .forEach(([groupName, groupData]) => {
                                  const options = groupData.fields.map(field => ({
                                    value: field,
                                    label: field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
                                    isRequired: REQUIRED_FIELDS.includes(field as any)
                                  }));
                                  
                                  groups.push({
                                    groupName,
                                    options
                                  });
                                });
                              
                              return groups;
                            };
                            
                            return (
                              <div
                                key={column}
                                className={`p-4 border rounded-lg space-y-3 transition-all duration-200 ${
                                  currentMapping !== 'skip' 
                                    ? 'border-primary/50 bg-primary/5' 
                                    : 'border-border hover:border-primary/30'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex-1 min-w-0 space-y-2">
                                    <div className="flex items-center gap-2">
                                      <Label className="text-sm font-medium truncate">{column}</Label>
                                      {mapping && (
                                        <div className={`confidence-indicator confidence-${getConfidenceLevel(mapping.suggestion.confidence)}`}>
                                          {getConfidenceIcon(mapping.suggestion.confidence)}
                                          <span className="text-xs">{Math.round(mapping.suggestion.confidence * 100)}%</span>
                                        </div>
                                      )}
                                      {isRequired && (
                                        <Badge variant="destructive" className="text-xs px-1 py-0">
                                          Required
                                        </Badge>
                                      )}
                                    </div>
                                    
                                    {/* Auto-mapping suggestion info */}
                                    {mapping && mapping.suggestion.field !== 'skip' && (
                                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <Lightbulb className="h-3 w-3" />
                                        <span>Auto-suggested: {mapping.suggestion.field.replace(/([A-Z])/g, ' $1')}</span>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <Info className="h-3 w-3 cursor-help" />
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            <p className="text-xs max-w-xs">{mapping.suggestion.reasoning}</p>
                                          </TooltipContent>
                                        </Tooltip>
                                      </div>
                                    )}
                                    
                                    {/* Data preview */}
                                    {showDataPreview && previewData.length > 0 && (
                                      <div className="data-preview">
                                        <div className="text-xs font-medium mb-1 text-muted-foreground">Sample data:</div>
                                        <div className="text-xs space-y-1">
                                          {previewData.slice(0, 3).map((value, idx) => (
                                            <div key={idx} className="truncate text-muted-foreground/80">
                                              {String(value).length > 40 ? `${String(value).substring(0, 40)}...` : String(value)}
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                  
                                  <div className="flex-shrink-0 w-64">
                                    <Select
                                      value={currentMapping}
                                      onValueChange={(value) => handleColumnMappingChange(column, value)}
                                    >
                                      <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select target field..." />
                                      </SelectTrigger>
                                      <SelectContent className="max-h-80">
                                        {getGroupedOptions().map((group) => (
                                          <div key={group.groupName}>
                                            {group.groupName !== 'Actions' && (
                                              <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground border-b">
                                                {group.groupName}
                                              </div>
                                            )}
                                            {group.options.map((option) => (
                                              <SelectItem 
                                                key={option.value} 
                                                value={option.value}
                                                className={option.isRequired ? 'text-red-600 dark:text-red-400' : ''}
                                              >
                                                <div className="flex items-center justify-between w-full">
                                                  <span>{option.label}</span>
                                                  {option.isRequired && (
                                                    <span className="text-red-500 ml-2">*</span>
                                                  )}
                                                </div>
                                              </SelectItem>
                                            ))}
                                            {group.groupName !== 'Actions' && (
                                              <div className="border-b border-border my-1"></div>
                                            )}
                                          </div>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </div>
                                
                                {/* Current mapping info */}
                                {currentMapping !== 'skip' && (
                                  <div className="flex items-center gap-2 pt-2 border-t">
                                    <CheckCircle className="h-4 w-4 text-green-500" />
                                    <span className="text-sm text-green-600 dark:text-green-400">
                                      Mapped to: {currentMapping.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                                    </span>
                                    {(() => {
                                      const groupKey = Object.keys(FIELD_GROUPS).find(key => 
                                        (FIELD_GROUPS[key as keyof typeof FIELD_GROUPS].fields as readonly string[]).includes(currentMapping)
                                      ) as keyof typeof FIELD_GROUPS;
                                      return groupKey && FIELD_GROUPS[groupKey]?.description && (
                                        <span className="text-xs text-muted-foreground">
                                          ({FIELD_GROUPS[groupKey].description})
                                        </span>
                                      );
                                    })()}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      
                      {/* Mapping Summary */}
                      <Card className="bg-muted/50">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center gap-2">
                            <BarChart3 className="h-4 w-4" />
                            Mapping Summary
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Required Fields Status */}
                          <div className="space-y-2">
                            <div className="text-sm font-medium">Required Fields:</div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {REQUIRED_FIELDS.map((field) => {
                                const isMapped = Object.values(columnMapping).includes(field as any);
                                return (
                                  <div key={field} className={`flex items-center gap-2 p-2 rounded text-xs ${
                                    isMapped 
                                      ? 'bg-green-500/10 text-green-600 dark:text-green-400' 
                                      : 'bg-red-500/10 text-red-600 dark:text-red-400'
                                  }`}>
                                    {isMapped ? (
                                      <CheckCircle className="h-3 w-3" />
                                    ) : (
                                      <AlertTriangle className="h-3 w-3" />
                                    )}
                                    <span>{field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                          
                          {/* Field Groups Summary */}
                          <div className="space-y-2">
                            <div className="text-sm font-medium">Fields by Category:</div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                              {Object.entries(FIELD_GROUPS).map(([groupName, groupData]) => {
                                const mappedCount = groupData.fields.filter(field => 
                                  Object.values(columnMapping).includes(field as any)
                                ).length;
                                const totalCount = groupData.fields.length;
                                
                                return (
                                  <div key={groupName} className="p-2 border rounded">
                                    <div className="font-medium truncate">{groupName}</div>
                                    <div className="text-muted-foreground">
                                      {mappedCount}/{totalCount} mapped
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}
                
                {/* Common Action Bar for Both Interfaces */}
                <div className="flex justify-between items-center pt-6">
                  <div className="text-sm text-muted-foreground">
                    {Object.values(columnMapping).filter(m => m !== 'skip').length} fields mapped • 
                    {csvColumns.length} total columns •
                    {Object.values(enhancedMapping).filter(m => m.suggestion.confidence >= 0.8).length} high-confidence matches
                  </div>
                  <Button 
                    onClick={validateData}
                    disabled={mappingErrors.length > 0}
                    className="min-w-32"
                  >
                    {mappingErrors.length > 0 ? 'Fix Issues First' : 'Validate Data'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TooltipProvider>
      )}

      {/* Step 3: Data Validation */}
      {currentStep === 'validation' && qualityChecks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Data Quality Report
            </CardTitle>
            <CardDescription>
              Review data quality metrics and validation results
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Quality Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-muted rounded-lg">
                  <div className="text-2xl font-bold text-primary">{csvData.length}</div>
                  <div className="text-sm text-muted-foreground">Total Rows</div>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {qualityChecks.filter(c => c.isValid).length}
                  </div>
                  <div className="text-sm text-muted-foreground">Valid Columns</div>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <div className="text-2xl font-bold text-red-600">
                    {qualityChecks.filter(c => !c.isValid).length}
                  </div>
                  <div className="text-sm text-muted-foreground">Issues Found</div>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {Object.values(columnMapping).filter(m => m !== 'skip').length}
                  </div>
                  <div className="text-sm text-muted-foreground">Mapped Fields</div>
                </div>
              </div>

              {/* Detailed Quality Checks */}
              <div className="space-y-2">
                <h4 className="font-medium">Column Quality Details</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {qualityChecks.map((check) => (
                    <div key={check.column} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        {check.isValid ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-red-600" />
                        )}
                        <div>
                          <div className="font-medium">{check.column}</div>
                          <div className="text-sm text-muted-foreground">
                            {check.uniqueCount} unique values, {check.nullPercentage.toFixed(1)}% missing
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {check.issues.length > 0 && (
                          <Badge variant="destructive">{check.issues.length} issues</Badge>
                        )}
                        <Badge variant={check.isValid ? 'default' : 'destructive'}>
                          {check.isValid ? 'Valid' : 'Issues'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={() => setCurrentStep('complete')} disabled={qualityChecks.some(c => !c.isValid)}>
                  Proceed to Analysis
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Ready for Analysis */}
      {currentStep === 'complete' && (
        <div className="space-y-6">
          {/* Configuration Review Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-blue-600" />
                Configuration Review
              </CardTitle>
              <CardDescription>
                Review your campaign configuration before starting the analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Basic Configuration */}
                <div className="space-y-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Basic Configuration
                  </h4>
                  <div className="space-y-3 pl-6">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Partner Name:</span>
                      <span className="text-sm font-medium">{partnerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Vertical:</span>
                      <span className="text-sm font-medium">{vertical}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Transaction Type:</span>
                      <span className="text-sm font-medium">{transactionType}</span>
                    </div>
                  </div>
                </div>

                {/* CPA Configuration */}
                <div className="space-y-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    CPA Configuration
                  </h4>
                  <div className="space-y-3 pl-6">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Default Target CPA:</span>
                      <span className="text-sm font-medium">${cpaConfiguration.defaultTargetCpa}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Multiple CPA Targets:</span>
                      <Badge variant={cpaConfiguration.useMultipleCpaTargets ? "default" : "secondary"} className="text-xs">
                        {cpaConfiguration.useMultipleCpaTargets ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>
                    {cpaConfiguration.useMultipleCpaTargets && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Coverage Types:</span>
                        <span className="text-sm font-medium">{Object.keys(cpaConfiguration.cpaTargetsByCoverage || {}).length}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Data Summary Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-green-600" />
                Data Summary
              </CardTitle>
              <CardDescription>
                Overview of your processed campaign data
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/20 dark:to-blue-900/20 rounded-lg">
                  <div className="text-3xl font-bold text-blue-600 animate-count-up">
                    {csvData.length.toLocaleString()}
                  </div>
                  <div className="text-sm text-blue-700 dark:text-blue-300">Campaign Records</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/20 dark:to-green-900/20 rounded-lg">
                  <div className="text-3xl font-bold text-green-600 animate-count-up">
                    {Object.values(columnMapping).filter(m => m !== 'skip').length}
                  </div>
                  <div className="text-sm text-green-700 dark:text-green-300">Mapped Fields</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/20 dark:to-purple-900/20 rounded-lg">
                  <div className="text-3xl font-bold text-purple-600 animate-count-up">
                    {REQUIRED_FIELDS.filter(field => Object.values(columnMapping).includes(field as any)).length}
                  </div>
                  <div className="text-sm text-purple-700 dark:text-purple-300">Required Fields</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950/20 dark:to-orange-900/20 rounded-lg">
                  <div className="text-3xl font-bold text-orange-600 animate-count-up">
                    {availableCoverageTypes.length}
                  </div>
                  <div className="text-sm text-orange-700 dark:text-orange-300">Coverage Types</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Validation Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                Validation Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {/* Mapping Validation */}
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span className="font-medium">Column Mapping</span>
                  </div>
                  {mappingErrors.length === 0 ? (
                    <Badge variant="default" className="flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Valid
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      {mappingErrors.length} issues
                    </Badge>
                  )}
                </div>

                {/* CPA Configuration Validation */}
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    <span className="font-medium">CPA Configuration</span>
                  </div>
                  {cpaConfigErrors.length === 0 ? (
                    <Badge variant="default" className="flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Valid
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      {cpaConfigErrors.length} issues
                    </Badge>
                  )}
                </div>

                {/* Required Fields Validation */}
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    <span className="font-medium">Required Configuration</span>
                  </div>
                  {partnerName && vertical && transactionType ? (
                    <Badge variant="default" className="flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Complete
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Incomplete
                    </Badge>
                  )}
                </div>
              </div>

              {/* Overall Validation Summary */}
              {(mappingErrors.length > 0 || cpaConfigErrors.length > 0 || !partnerName || !vertical || !transactionType) && (
                <Alert variant="destructive" className="mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-1">
                      <p className="font-medium">Please resolve the following issues before proceeding:</p>
                      {mappingErrors.map((error, index) => (
                        <p key={`mapping-${index}`} className="text-sm">• {error}</p>
                      ))}
                      {cpaConfigErrors.map((error, index) => (
                        <p key={`cpa-${index}`} className="text-sm">• {error}</p>
                      ))}
                      {!partnerName && <p className="text-sm">• Partner name is required</p>}
                      {!vertical && <p className="text-sm">• Vertical selection is required</p>}
                      {!transactionType && <p className="text-sm">• Transaction type is required</p>}
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Submit Section */}
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                Ready to Start Analysis
              </CardTitle>
              <CardDescription>
                All configurations are complete. Start the optimization analysis now.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  size="lg" 
                  onClick={saveAndProceed} 
                  disabled={processing || mappingErrors.length > 0 || cpaConfigErrors.length > 0 || !partnerName || !vertical || !transactionType}
                  className="px-8 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
                >
                  {processing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing Data...
                    </>
                  ) : (
                    <>
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Submit & Start Analysis
                    </>
                  )}
                </Button>
                <Button variant="outline" size="lg" onClick={() => setCurrentStep('mapping')} disabled={processing}>
                  <ArrowRight className="h-4 w-4 mr-2 rotate-180" />
                  Back to Mapping
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
