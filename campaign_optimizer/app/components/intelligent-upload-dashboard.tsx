
'use client';

import { useState, useCallback, useEffect } from 'react';
import { Upload, FileText, CheckCircle, AlertTriangle, Database, Settings, BarChart3, MapPin, Clock, Users, Target, Zap, Info, AlertCircle, Search, RotateCcw, Eye, ArrowRight, Lightbulb, Star, TrendingUp, Shuffle, X, ChevronLeft, ChevronRight, DownloadCloud, Plus, Minus, Brain, Wand2, RefreshCw, Save, Play } from 'lucide-react';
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
import { Switch } from '@/components/ui/switch';
import { 
  parseCSV, 
  suggestColumnMappingsEnhanced,
  suggestColumnMappings, 
  performDataQualityCheck, 
  transformCampaignData,
  autoPopulatePartnerName,
  validateMutuallyExclusiveFields,
  validateRequiredFields,
  validateVolumeFieldRestrictions,
  suggestVolumeFields,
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
  VOLUME_BLACKLIST_FIELDS,
  FieldMappingConfig,
  CpaConfiguration,
  CpaConfigByCoverage
} from '@/lib/types';

interface UploadStep {
  id: 'upload' | 'mapping' | 'validation' | 'complete';
  title: string;
  description: string;
  status: 'pending' | 'active' | 'completed' | 'error';
  canGoBack?: boolean;
}

interface VolumeColumnCandidate {
  column: string;
  sum: number;
  nonEmptyCount: number;
  confidence: number;
  reason: string;
}

interface ProcessingState {
  phase: 'idle' | 'uploading' | 'parsing' | 'analyzing' | 'mapping' | 'validating' | 'saving';
  progress: number;
  message: string;
  error?: string;
}

// Utility functions for improved UI
const getSchemaFieldsAlphabetically = () => {
  const fields = Object.keys(COMPREHENSIVE_SCHEMA);
  return fields.sort((a, b) => {
    // Get display names for sorting
    const aDisplay = COMPREHENSIVE_SCHEMA[a as keyof typeof COMPREHENSIVE_SCHEMA];
    const bDisplay = COMPREHENSIVE_SCHEMA[b as keyof typeof COMPREHENSIVE_SCHEMA];
    return aDisplay.localeCompare(bDisplay);
  });
};

const getFieldsByGroupAlphabetically = () => {
  const groupedFields: Record<string, Array<{key: string, display: string}>> = {};
  
  Object.entries(FIELD_GROUPS).forEach(([groupName, groupInfo]) => {
    groupedFields[groupName] = groupInfo.fields.map(field => ({
      key: field,
      display: COMPREHENSIVE_SCHEMA[field]
    })).sort((a, b) => a.display.localeCompare(b.display));
  });
  
  return groupedFields;
};

const getVolumeWarningMessage = (columnName: string): string | null => {
  const columnLower = columnName.toLowerCase();
  
  // Check for ID field patterns
  if (columnLower.includes('_id') || columnLower.includes('id_') || 
      columnLower.endsWith('id') || columnLower.includes('account') ||
      columnLower.includes('campaign_id') || columnLower.includes('group_id')) {
    return `⚠️ Volume should not be mapped to ID field '${columnName}'. Volume should represent counts of activities, not identifiers.`;
  }
  
  // Check against blacklisted field types
  const isBlacklisted = VOLUME_BLACKLIST_FIELDS.some(blacklistedField => {
    const blacklistedPattern = blacklistedField.toLowerCase().replace(/([A-Z])/g, '_$1').toLowerCase();
    return columnLower.includes(blacklistedPattern) || 
           columnLower.includes(blacklistedField.toLowerCase());
  });
  
  if (isBlacklisted) {
    return `🚫 Volume cannot be mapped to '${columnName}'. This field type is not appropriate for volume counting.`;
  }
  
  return null;
};

// Additional helper functions for the component
const getConfidenceLevel = (confidence: number): 'high' | 'medium' | 'low' => {
  if (confidence >= 0.8) return 'high';
  if (confidence >= 0.5) return 'medium';
  return 'low';
};

const getConfidenceIcon = (confidence: number) => {
  const level = getConfidenceLevel(confidence);
  if (level === 'high') return <CheckCircle className="h-4 w-4 text-green-500" />;
  if (level === 'medium') return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
  return <AlertCircle className="h-4 w-4 text-red-500" />;
};

export default function IntelligentUploadDashboard() {
  const { toast } = useToast();
  
  // Core state
  const [currentStep, setCurrentStep] = useState<UploadStep['id']>('upload');
  const [processingState, setProcessingState] = useState<ProcessingState>({
    phase: 'idle',
    progress: 0,
    message: ''
  });
  
  // File and data state
  const [file, setFile] = useState<File | null>(null);
  const [csvData, setCsvData] = useState<Record<string, any>[]>([]);
  const [csvColumns, setCsvColumns] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({});
  const [enhancedMapping, setEnhancedMapping] = useState<EnhancedColumnMapping>({});
  const [qualityChecks, setQualityChecks] = useState<DataQualityCheck[]>([]);
  const [volumeCandidates, setVolumeCandidates] = useState<VolumeColumnCandidate[]>([]);
  
  // Configuration state
  const [partnerName, setPartnerName] = useState('');
  const [targetCpa, setTargetCpa] = useState<number>(50);
  const [vertical, setVertical] = useState<string>('');
  const [transactionType, setTransactionType] = useState<string>('');
  
  // UI state
  const [dragOver, setDragOver] = useState(false);
  const [mappingErrors, setMappingErrors] = useState<string[]>([]);
  const [autoMappingApplied, setAutoMappingApplied] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [showDataPreview, setShowDataPreview] = useState(true);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  
  // CPA Configuration state
  const [cpaConfiguration, setCpaConfiguration] = useState<CpaConfiguration>({
    defaultTargetCpa: 50,
    useMultipleCpaTargets: false,
    cpaTargetsByCoverage: {},
    fallbackCpa: 50
  });
  const [availableCoverageTypes, setAvailableCoverageTypes] = useState<string[]>([]);
  const [cpaConfigErrors, setCpaConfigErrors] = useState<string[]>([]);



  const steps: UploadStep[] = [
    {
      id: 'upload',
      title: 'Upload Data',
      description: 'Choose your campaign CSV file',
      status: currentStep === 'upload' ? 'active' : csvData.length > 0 ? 'completed' : 'pending',
      canGoBack: false
    },
    {
      id: 'mapping',
      title: 'Smart Mapping',
      description: 'AI-powered column mapping with intelligence',
      status: currentStep === 'mapping' ? 'active' : 
              Object.keys(columnMapping).length > 0 ? 'completed' : 'pending',
      canGoBack: true
    },
    {
      id: 'validation',
      title: 'Validate & Optimize',
      description: 'Smart validation with auto-corrections',
      status: currentStep === 'validation' ? 'active' : 
              qualityChecks.length > 0 ? 'completed' : 'pending',
      canGoBack: true
    },
    {
      id: 'complete',
      title: 'Ready for Analysis',
      description: 'Data optimized and ready',
      status: currentStep === 'complete' ? 'completed' : 'pending',
      canGoBack: true
    }
  ];

  // Auto-save functionality
  useEffect(() => {
    if (autoSaveEnabled && Object.keys(columnMapping).length > 0) {
      const saveData = {
        columnMapping,
        partnerName,
        targetCpa,
        vertical,
        transactionType,
        cpaConfiguration,
        timestamp: Date.now()
      };
      localStorage.setItem('uploadProgress', JSON.stringify(saveData));
    }
  }, [columnMapping, partnerName, targetCpa, vertical, transactionType, cpaConfiguration, autoSaveEnabled]);

  // Load saved progress on mount
  useEffect(() => {
    const savedProgress = localStorage.getItem('uploadProgress');
    if (savedProgress) {
      try {
        const data = JSON.parse(savedProgress);
        const timeDiff = Date.now() - data.timestamp;
        
        // Only restore if saved less than 1 hour ago
        if (timeDiff < 3600000) {
          if (data.columnMapping) setColumnMapping(data.columnMapping);
          if (data.partnerName) setPartnerName(data.partnerName);
          if (data.targetCpa) setTargetCpa(data.targetCpa);
          if (data.vertical) setVertical(data.vertical);
          if (data.transactionType) setTransactionType(data.transactionType);
          if (data.cpaConfiguration) setCpaConfiguration(data.cpaConfiguration);
          
          toast({
            title: 'Progress Restored',
            description: 'Your previous mapping has been restored',
            variant: 'default'
          });
        }
      } catch (error) {
        console.warn('Failed to restore progress:', error);
      }
    }
  }, []);

  // Step navigation functions
  const goToStep = (stepId: UploadStep['id']) => {
    const step = steps.find(s => s.id === stepId);
    if (step?.canGoBack || stepId === 'upload') {
      setCurrentStep(stepId);
      setProcessingState({ phase: 'idle', progress: 0, message: '' });
    }
  };

  const goBack = () => {
    const currentIndex = steps.findIndex(s => s.id === currentStep);
    if (currentIndex > 0) {
      const previousStep = steps[currentIndex - 1];
      setCurrentStep(previousStep.id);
      setProcessingState({ phase: 'idle', progress: 0, message: '' });
      
      toast({
        title: 'Returned to Previous Step',
        description: `Back to ${previousStep.title}`,
      });
    }
  };

  const goNext = () => {
    const currentIndex = steps.findIndex(s => s.id === currentStep);
    if (currentIndex < steps.length - 1) {
      const nextStep = steps[currentIndex + 1];
      setCurrentStep(nextStep.id);
    }
  };

  // Intelligent volume column detection
  const detectVolumeColumns = useCallback((data: Record<string, any>[], columns: string[]) => {
    const candidates: VolumeColumnCandidate[] = [];
    
    // Known volume column patterns
    const volumePatterns = [
      /volume/i, /clicks/i, /impressions/i, /visits/i, /traffic/i, /count/i, /qty/i, /quantity/i
    ];
    
    columns.forEach(column => {
      try {
        const values = data.map(row => Number(row[column])).filter(val => !isNaN(val) && val >= 0);
        
        if (values.length > 0) {
          const sum = values.reduce((acc, val) => acc + val, 0);
          const nonEmptyCount = values.length;
          const totalCount = data.length;
          const fillRate = nonEmptyCount / totalCount;
          
          let confidence = 0;
          let reason = '';
          
          // Pattern matching
          const patternMatch = volumePatterns.some(pattern => pattern.test(column));
          if (patternMatch) {
            confidence += 0.6;
            reason += 'Pattern match. ';
          }
          
          // Data characteristics
          if (fillRate > 0.8) {
            confidence += 0.2;
            reason += 'High fill rate. ';
          }
          
          if (sum > 0) {
            confidence += 0.1;
            reason += 'Positive sum. ';
          }
          
          // Higher sums suggest more likely volume columns
          if (sum > 1000) {
            confidence += 0.1;
            reason += 'Large total volume. ';
          }
          
          candidates.push({
            column,
            sum,
            nonEmptyCount,
            confidence,
            reason: reason.trim()
          });
        }
      } catch (error) {
        console.warn(`Error analyzing column ${column}:`, error);
      }
    });
    
    // Sort by confidence, then by sum
    candidates.sort((a, b) => {
      if (Math.abs(a.confidence - b.confidence) < 0.1) {
        return b.sum - a.sum;
      }
      return b.confidence - a.confidence;
    });
    
    return candidates;
  }, []);

  // Intelligent mapping with conflict resolution
  const applyIntelligentMapping = useCallback((data: Record<string, any>[], columns: string[]) => {
    setProcessingState({
      phase: 'mapping',
      progress: 20,
      message: 'Analyzing column patterns...'
    });

    // Enhanced auto-mapping
    const enhancedSuggestions = suggestColumnMappingsEnhanced(columns);
    setEnhancedMapping(enhancedSuggestions);
    
    setProcessingState({
      phase: 'mapping',
      progress: 40,
      message: 'Detecting volume columns...'
    });

    // Detect volume columns
    const volumeCands = detectVolumeColumns(data, columns);
    setVolumeCandidates(volumeCands);
    
    setProcessingState({
      phase: 'mapping',
      progress: 60,
      message: 'Resolving mapping conflicts...'
    });

    // Create initial mapping with intelligent conflict resolution
    const newMapping: ColumnMapping = {};
    const usedFields = new Set<string>();
    
    // First pass: High confidence mappings only
    Object.entries(enhancedSuggestions).forEach(([column, mapping]: [string, any]) => {
      if (mapping.suggestion.confidence >= 0.8 && 
          mapping.suggestion.field !== 'skip' && 
          !usedFields.has(mapping.suggestion.field)) {
        newMapping[column] = mapping.suggestion.field;
        usedFields.add(mapping.suggestion.field);
      }
    });
    
    // Smart volume column selection
    if (volumeCands.length > 0) {
      const bestVolumeColumn = volumeCands[0];
      // Only use if not already mapped to something else with high confidence
      if (!Object.values(newMapping).includes('volume')) {
        newMapping[bestVolumeColumn.column] = 'volume';
        usedFields.add('volume');
      }
    }
    
    // Second pass: Medium confidence mappings for unmapped required fields
    REQUIRED_FIELDS.forEach(requiredField => {
      if (!usedFields.has(requiredField)) {
        const candidates = Object.entries(enhancedSuggestions).filter(([column, mapping]: [string, any]) => 
          mapping.suggestion.field === requiredField && 
          mapping.suggestion.confidence >= 0.5 &&
          !Object.keys(newMapping).includes(column)
        );
        
        if (candidates.length > 0) {
          const bestCandidate = candidates.sort((a: any, b: any) => 
            b[1].suggestion.confidence - a[1].suggestion.confidence
          )[0];
          
          newMapping[bestCandidate[0]] = requiredField as any;
          usedFields.add(requiredField);
        }
      }
    });
    
    // Third pass: Fill remaining columns with best available suggestions
    Object.entries(enhancedSuggestions).forEach(([column, mapping]: [string, any]) => {
      if (!Object.keys(newMapping).includes(column) && 
          mapping.suggestion.field !== 'skip' && 
          !usedFields.has(mapping.suggestion.field) &&
          mapping.suggestion.confidence >= 0.3) {
        newMapping[column] = mapping.suggestion.field;
        usedFields.add(mapping.suggestion.field);
      }
    });
    
    // Mark unmapped columns as skip
    columns.forEach(column => {
      if (!Object.keys(newMapping).includes(column)) {
        newMapping[column] = 'skip';
      }
    });

    setProcessingState({
      phase: 'mapping',
      progress: 80,
      message: 'Validating mappings...'
    });

    setColumnMapping(newMapping);
    setAutoMappingApplied(true);
    
    // Validate mappings
    const requiredErrors = validateRequiredFields(newMapping);
    const exclusiveErrors = validateMutuallyExclusiveFields(newMapping);
    setMappingErrors([...requiredErrors.errors, ...exclusiveErrors.errors]);
    
    // Auto-populate partner name
    const autoPartnerName = autoPopulatePartnerName(data);
    if (autoPartnerName && !partnerName) {
      setPartnerName(autoPartnerName);
    }
    
    // Detect coverage types for advanced CPA configuration
    if (Object.values(newMapping).includes('coverageType')) {
      const coverageTypes = extractCoverageTypes(data, newMapping);
      setAvailableCoverageTypes(coverageTypes);
      
      if (coverageTypes.length > 0) {
        setCpaConfiguration(prev => ({
          ...prev,
          cpaTargetsByCoverage: coverageTypes.reduce((acc: any, type: any) => {
            acc[type] = prev.defaultTargetCpa;
            return acc;
          }, {} as CpaConfigByCoverage)
        }));
      }
    }

    setProcessingState({
      phase: 'mapping',
      progress: 100,
      message: 'Mapping complete!'
    });

    // Count successful mappings
    const mappedFields = Object.values(newMapping).filter(field => field !== 'skip').length;
    const highConfidenceCount = Object.values(enhancedSuggestions).filter(
      (mapping: any) => mapping.suggestion.confidence >= 0.8
    ).length;

    toast({
      title: 'Intelligent Mapping Applied',
      description: `Mapped ${mappedFields} columns with ${highConfidenceCount} high-confidence matches`,
    });

    setTimeout(() => {
      setProcessingState({ phase: 'idle', progress: 0, message: '' });
    }, 1000);
  }, [partnerName, detectVolumeColumns]);

  // Enhanced file upload with robust error handling
  const handleFileUpload = async (file: File) => {
    try {
      setProcessingState({
        phase: 'uploading',
        progress: 0,
        message: 'Starting upload...'
      });
      
      setFile(file);

      // Validate file
      if (!file.name.endsWith('.csv') && !file.name.endsWith('.txt')) {
        throw new Error('Only CSV and TXT files are supported');
      }

      if (file.size > 50 * 1024 * 1024) { // 50MB limit
        throw new Error('File size too large. Maximum 50MB allowed.');
      }

      setProcessingState({
        phase: 'uploading',
        progress: 10,
        message: 'Uploading file to server...'
      });

      // Upload to server
      const formData = new FormData();
      formData.append('file', file);

      const uploadResponse = await fetch('/api/upload/csv', {
        method: 'POST',
        body: formData,
      });

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      const uploadResult = await uploadResponse.json();
      
      setProcessingState({
        phase: 'parsing',
        progress: 40,
        message: 'Parsing CSV data...'
      });

      // Parse CSV
      const result = await parseCSV(file);
      
      if (result.errors.length > 0) {
        console.warn('CSV parsing warnings:', result.errors);
        toast({
          title: 'Parsing Warnings',
          description: `Found ${result.errors.length} non-critical parsing issues`,
          variant: 'default'
        });
      }

      if (!result.data || result.data.length === 0) {
        throw new Error('No data found in CSV file');
      }

      if (!result.meta.fields || result.meta.fields.length === 0) {
        throw new Error('No columns found in CSV file');
      }

      setProcessingState({
        phase: 'analyzing',
        progress: 60,
        message: 'Analyzing data structure...'
      });

      setCsvData(result.data);
      setCsvColumns(result.meta.fields);
      
      // Store server filename
      (file as any).serverFileName = uploadResult.fileName;
      
      setProcessingState({
        phase: 'analyzing',
        progress: 80,
        message: 'Applying intelligent mapping...'
      });

      // Apply intelligent mapping
      await new Promise(resolve => setTimeout(resolve, 500)); // Let UI update
      applyIntelligentMapping(result.data, result.meta.fields);
      
      setProcessingState({
        phase: 'analyzing',
        progress: 100,
        message: 'Upload complete!'
      });

      // Move to mapping step
      setTimeout(() => {
        setCurrentStep('mapping');
        setProcessingState({ phase: 'idle', progress: 0, message: '' });
      }, 1000);

      toast({
        title: 'File Uploaded Successfully',
        description: `Processed ${result.data.length} rows with ${result.meta.fields.length} columns`,
      });

    } catch (error) {
      setProcessingState({
        phase: 'idle',
        progress: 0,
        message: '',
        error: error instanceof Error ? error.message : 'Upload failed'
      });
      
      toast({
        title: 'Upload Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: 'destructive'
      });
    }
  };

  // File drop handlers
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
  }, []);

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleFileUpload(file);
    }
  };

  // Enhanced column mapping with validation
  const handleColumnMappingChange = (csvColumn: string, schemaField: string) => {
    try {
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
      
      // Smart conflict resolution for volume fields
      if (schemaField === 'volume') {
        // Remove volume mapping from other columns
        Object.keys(newMapping).forEach(otherColumn => {
          if (otherColumn !== csvColumn && newMapping[otherColumn] === 'volume') {
            newMapping[otherColumn] = 'skip';
          }
        });
        setColumnMapping(newMapping);
      }
      
      // Detect coverage types if coverageType field is mapped
      if (schemaField === 'coverageType' && csvData.length > 0) {
        const coverageTypes = extractCoverageTypes(csvData, newMapping);
        setAvailableCoverageTypes(coverageTypes);
        
        if (coverageTypes.length > 0) {
          setCpaConfiguration(prev => ({
            ...prev,
            cpaTargetsByCoverage: coverageTypes.reduce((acc: any, type: any) => {
              acc[type] = prev.defaultTargetCpa;
              return acc;
            }, {} as CpaConfigByCoverage)
          }));
        }
      }
      
      // Validate mappings
      const requiredErrors = validateRequiredFields(newMapping);
      const exclusiveErrors = validateMutuallyExclusiveFields(newMapping);
      setMappingErrors([...requiredErrors.errors, ...exclusiveErrors.errors]);
      
      // Success feedback for important mappings
      if (REQUIRED_FIELDS.includes(schemaField as any)) {
        toast({
          title: 'Required Field Mapped',
          description: `Successfully mapped ${schemaField}`,
        });
      }
      
    } catch (error) {
      toast({
        title: 'Mapping Error',
        description: 'Failed to update column mapping',
        variant: 'destructive'
      });
    }
  };

  // Bulk mapping operations
  const acceptAllHighConfidenceMappings = () => {
    try {
      const newMapping = { ...columnMapping };
      let changesCount = 0;

      Object.entries(enhancedMapping).forEach(([column, mapping]) => {
        if (mapping.suggestion.confidence >= 0.8 && 
            mapping.suggestion.field !== 'skip' &&
            !Object.values(newMapping).includes(mapping.suggestion.field)) {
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
        description: `Applied ${changesCount} high-confidence suggestions`,
      });
    } catch (error) {
      toast({
        title: 'Bulk Mapping Failed',
        description: 'Failed to apply bulk mappings',
        variant: 'destructive'
      });
    }
  };

  const clearAllMappings = () => {
    try {
      const clearedMapping = Object.keys(columnMapping).reduce((acc, key) => {
        acc[key] = 'skip';
        return acc;
      }, {} as ColumnMapping);
      
      setColumnMapping(clearedMapping);
      setAutoMappingApplied(false);
      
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

      toast({
        title: 'Mappings Cleared',
        description: 'All column mappings have been cleared',
      });
    } catch (error) {
      toast({
        title: 'Clear Failed',
        description: 'Failed to clear mappings',
        variant: 'destructive'
      });
    }
  };

  // Enhanced data validation
  const validateData = async () => {
    try {
      if (!csvData.length || !columnMapping) {
        throw new Error('No data or mappings available for validation');
      }

      setProcessingState({
        phase: 'validating',
        progress: 20,
        message: 'Performing data quality checks...'
      });

      // Perform comprehensive data quality checks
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

      setProcessingState({
        phase: 'validating',
        progress: 60,
        message: 'Checking required fields...'
      });

      // Validate required fields
      const requiredFields = REQUIRED_FIELDS;
      const mappedFields = Object.values(columnMapping).filter(field => field !== 'skip');
      const missingRequired = requiredFields.filter(field => !mappedFields.includes(field as any));

      if (missingRequired.length > 0) {
        setMappingErrors(prev => [...prev, `Missing required fields: ${missingRequired.join(', ')}`]);
        throw new Error(`Please map these required fields: ${missingRequired.join(', ')}`);
      }

      setProcessingState({
        phase: 'validating',
        progress: 80,
        message: 'Analyzing data quality...'
      });

      // Check overall data quality
      const criticalIssues = checks.filter((check: any) => !check.isValid);
      
      setProcessingState({
        phase: 'validating',
        progress: 100,
        message: 'Validation complete!'
      });

      if (criticalIssues.length > 0) {
        toast({
          title: 'Data Quality Issues Found',
          description: `Found ${criticalIssues.length} issues - please review and proceed with caution`,
          variant: 'destructive'
        });
      } else {
        toast({
          title: 'Data Validation Passed',
          description: 'Your data is ready for analysis!',
        });
        
        setTimeout(() => {
          setCurrentStep('complete');
        }, 1000);
      }

      setTimeout(() => {
        setProcessingState({ phase: 'idle', progress: 0, message: '' });
        setCurrentStep('validation');
      }, 1500);

    } catch (error) {
      setProcessingState({
        phase: 'idle',
        progress: 0,
        message: '',
        error: error instanceof Error ? error.message : 'Validation failed'
      });
      
      toast({
        title: 'Validation Failed',
        description: error instanceof Error ? error.message : 'Unknown validation error',
        variant: 'destructive'
      });
    }
  };

  // Enhanced save and proceed with comprehensive error handling
  const saveAndProceed = async () => {
    try {
      setProcessingState({
        phase: 'saving',
        progress: 0,
        message: 'Validating configuration...'
      });

      // Validate configuration
      if (!partnerName?.trim()) {
        throw new Error('Partner name is required');
      }

      if (!file || !(file as any).serverFileName) {
        throw new Error('No file found - please upload a file first');
      }

      if (!cpaConfiguration.defaultTargetCpa || cpaConfiguration.defaultTargetCpa <= 0) {
        throw new Error('Valid default target CPA is required');
      }

      if (!vertical) {
        throw new Error('Vertical selection is required');
      }

      if (!transactionType) {
        throw new Error('Transaction type selection is required');
      }

      setProcessingState({
        phase: 'saving',
        progress: 20,
        message: 'Validating CPA configuration...'
      });

      // Validate CPA configuration
      const cpaErrors = validateCpaConfiguration(cpaConfiguration);
      if (cpaErrors.length > 0) {
        throw new Error(`CPA configuration issues: ${cpaErrors.join(', ')}`);
      }

      setProcessingState({
        phase: 'saving',
        progress: 40,
        message: 'Preparing data for processing...'
      });

      // Final mapping validation
      const requiredErrors = validateRequiredFields(columnMapping);
      const exclusiveErrors = validateMutuallyExclusiveFields(columnMapping);
      const allErrors = [...requiredErrors.errors, ...exclusiveErrors.errors];
      
      if (allErrors.length > 0) {
        throw new Error(`Mapping validation failed: ${allErrors.join(', ')}`);
      }

      setProcessingState({
        phase: 'saving',
        progress: 60,
        message: 'Processing and saving data...'
      });

      // Call data processing API with comprehensive error handling
      const response = await fetch('/api/data/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: (file as any).serverFileName,
          columnMapping,
          config: {
            partnerName: partnerName.trim(),
            targetCpa: cpaConfiguration.defaultTargetCpa,
            cpaConfiguration,
            vertical,
            transactionType
          }
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Server error: ${response.status}`);
      }

      const result = await response.json();
      
      setProcessingState({
        phase: 'saving',
        progress: 80,
        message: 'Finalizing...'
      });

      if (result.errors && result.errors.length > 0) {
        console.warn('Data processing warnings:', result.errors);
        toast({
          title: 'Processing Completed with Warnings',
          description: `${result.errors.length} rows had issues but processing continued`,
        });
      }

      // Store results for analysis page
      localStorage.setItem('campaignData', JSON.stringify({
        partnerName: partnerName.trim(),
        uploadId: result.uploadId,
        processedRows: result.processedRows,
        totalRows: result.totalRows,
        mapping: columnMapping,
        uploadDate: new Date().toISOString(),
        cpaConfiguration
      }));

      // Clear progress save since we're done
      localStorage.removeItem('uploadProgress');

      setProcessingState({
        phase: 'saving',
        progress: 100,
        message: 'Success!'
      });

      toast({
        title: 'Data Saved Successfully',
        description: `${result.processedRows} of ${result.totalRows} rows processed and ready for analysis!`,
      });

      // Navigate to analysis page
      setTimeout(() => {
        window.location.href = '/analysis';
      }, 2000);

    } catch (error) {
      setProcessingState({
        phase: 'idle',
        progress: 0,
        message: '',
        error: error instanceof Error ? error.message : 'Save failed'
      });
      
      toast({
        title: 'Save Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: 'destructive'
      });
    }
  };

  // Utility functions
  const getColumnPreview = (column: string): string[] => {
    try {
      return csvData.slice(0, 5).map(row => row[column]).filter(val => val != null && val !== '');
    } catch {
      return [];
    }
  };

  const getConfidenceLevel = (confidence: number): 'high' | 'medium' | 'low' | 'none' => {
    if (confidence >= 0.8) return 'high';
    if (confidence >= 0.6) return 'medium';
    if (confidence >= 0.3) return 'low';
    return 'none';
  };

  const getConfidenceIcon = (confidence: number) => {
    const level = getConfidenceLevel(confidence);
    switch (level) {
      case 'high': return <Star className="h-3 w-3 text-yellow-500" />;
      case 'medium': return <TrendingUp className="h-3 w-3 text-blue-500" />;
      case 'low': return <Lightbulb className="h-3 w-3 text-gray-500" />;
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

  // Render breadcrumb navigation
  const renderBreadcrumb = () => (
    <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-6">
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center space-x-2">
          <button
            onClick={() => goToStep(step.id)}
            className={`flex items-center space-x-1 px-2 py-1 rounded hover:bg-muted transition-colors ${
              step.id === currentStep ? 'text-primary font-medium' : 
              step.status === 'completed' ? 'text-foreground hover:text-primary cursor-pointer' :
              'cursor-not-allowed opacity-50'
            }`}
            disabled={step.status === 'pending' && !step.canGoBack}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
              step.status === 'completed' ? 'bg-green-100 text-green-800' :
              step.status === 'active' ? 'bg-primary text-primary-foreground' :
              'bg-muted text-muted-foreground'
            }`}>
              {step.status === 'completed' ? <CheckCircle className="h-3 w-3" /> : index + 1}
            </span>
            <span>{step.title}</span>
          </button>
          {index < steps.length - 1 && <ChevronRight className="h-4 w-4" />}
        </div>
      ))}
    </div>
  );

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header with auto-save status */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Intelligent Data Upload</h1>
            <p className="text-muted-foreground">AI-powered upload with smart mapping and validation</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Save className="h-4 w-4" />
              <span className="text-sm">Auto-save</span>
              <Switch 
                checked={autoSaveEnabled} 
                onCheckedChange={setAutoSaveEnabled}
              />
            </div>
            {currentStep !== 'upload' && (
              <Button variant="outline" onClick={goBack} className="flex items-center space-x-2">
                <ChevronLeft className="h-4 w-4" />
                <span>Go Back</span>
              </Button>
            )}
          </div>
        </div>

        {/* Breadcrumb Navigation */}
        {renderBreadcrumb()}

        {/* Processing State Display */}
        {processingState.phase !== 'idle' && (
          <Card className="border-primary">
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Brain className="h-5 w-5 text-primary animate-pulse" />
                    <span className="font-medium">{processingState.message}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {processingState.progress}%
                  </span>
                </div>
                <Progress value={processingState.progress} className="h-2" />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Error Display */}
        {processingState.error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <span>{processingState.error}</span>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setProcessingState(prev => ({ ...prev, error: undefined }))}
              >
                Dismiss
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Step Content */}
        {currentStep === 'upload' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Upload Campaign Data
              </CardTitle>
              <CardDescription>
                Upload your CSV file and we'll intelligently analyze and map your data
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Partner Name Input */}
                <div className="space-y-2">
                  <Label htmlFor="partner-name">Partner/Client Name</Label>
                  <Input
                    id="partner-name"
                    placeholder="Enter partner or client name (will auto-populate from data if available)"
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                  />
                </div>

                {/* Enhanced File Upload Area */}
                <div
                  className={`relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200 ${
                    dragOver 
                      ? 'border-primary bg-primary/5 scale-105' 
                      : 'border-muted-foreground/25 hover:border-primary hover:bg-muted/50'
                  }`}
                  onDragOver={handleFileDragOver}
                  onDragLeave={handleFileDragLeave}
                  onDrop={handleFileDrop}
                  onClick={() => document.getElementById('file-upload')?.click()}
                >
                  <div className="space-y-4">
                    <DownloadCloud className="mx-auto h-16 w-16 text-muted-foreground" />
                    <div>
                      <h3 className="text-lg font-medium mb-2">
                        Drop your CSV file here
                      </h3>
                      <p className="text-muted-foreground mb-4">
                        or click anywhere to browse files
                      </p>
                    </div>
                    <input
                      type="file"
                      accept=".csv,.txt"
                      onChange={handleFileInput}
                      className="hidden"
                      id="file-upload"
                    />
                    <Button variant="outline" className="pointer-events-none">
                      <Upload className="h-4 w-4 mr-2" />
                      Browse Files
                    </Button>
                  </div>
                </div>

                {file && (
                  <div className="flex items-center space-x-3 p-3 bg-muted rounded-lg">
                    <FileText className="h-5 w-5 text-green-600" />
                    <div className="flex-1">
                      <p className="font-medium">{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(file.size / 1024).toFixed(1)} KB • {csvData.length} rows • {csvColumns.length} columns
                      </p>
                    </div>
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Enhanced Mapping Step */}
        {currentStep === 'mapping' && csvColumns.length > 0 && (
          <div className="space-y-6">
            {/* Configuration Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Campaign Configuration
                </CardTitle>
                <CardDescription>
                  Configure basic campaign settings and optimization targets
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="partner-name-mapping">Partner/Client Name *</Label>
                    <Input
                      id="partner-name-mapping"
                      placeholder="Required: Partner name"
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                      className={!partnerName ? 'border-red-500' : ''}
                    />
                    {autoMappingApplied && partnerName && (
                      <p className="text-xs text-green-600">✓ Auto-populated from data</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="target-cpa" className="flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Default Target CPA ($) *
                    </Label>
                    <Input
                      id="target-cpa"
                      type="number"
                      placeholder="50"
                      min="0.01"
                      step="0.01"
                      value={cpaConfiguration.defaultTargetCpa}
                      onChange={(e) => setCpaConfiguration(prev => ({ 
                        ...prev, 
                        defaultTargetCpa: Number(e.target.value) 
                      }))}
                      className={!cpaConfiguration.defaultTargetCpa || cpaConfiguration.defaultTargetCpa <= 0 ? 'border-red-500' : ''}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="vertical">Vertical *</Label>
                    <Select value={vertical} onValueChange={setVertical}>
                      <SelectTrigger className={!vertical ? 'border-red-500' : ''}>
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
                    <Label htmlFor="transaction-type">Transaction Type *</Label>
                    <Select value={transactionType} onValueChange={setTransactionType}>
                      <SelectTrigger className={!transactionType ? 'border-red-500' : ''}>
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

            {/* Smart Column Mapping */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      Smart Column Mapping
                    </CardTitle>
                    <CardDescription>
                      AI-powered mapping with confidence scoring and intelligent conflict resolution
                    </CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button variant="outline" size="sm" onClick={() => applyIntelligentMapping(csvData, csvColumns)}>
                      <Wand2 className="h-4 w-4 mr-2" />
                      Re-analyze
                    </Button>
                    <Button variant="outline" size="sm" onClick={acceptAllHighConfidenceMappings}>
                      <Star className="h-4 w-4 mr-2" />
                      Accept High Confidence
                    </Button>
                    <Button variant="outline" size="sm" onClick={clearAllMappings}>
                      <X className="h-4 w-4 mr-2" />
                      Clear All
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Mapping Errors Display - Improved contrast */}
                  {mappingErrors.length > 0 && (
                    <Alert variant="destructive" className="border-red-500 bg-red-50 dark:bg-red-950/50">
                      <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
                      <AlertDescription>
                        <div className="space-y-2">
                          <p className="font-semibold text-red-800 dark:text-red-200">Mapping Issues Found:</p>
                          <ul className="list-disc list-inside space-y-1">
                            {mappingErrors.map((error, index) => (
                              <li key={index} className="text-sm text-red-700 dark:text-red-300 font-medium">
                                {error}
                              </li>
                            ))}
                          </ul>
                          <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                            ⚠️ Please resolve these issues before proceeding to validation.
                          </p>
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Volume Column Candidates */}
                  {volumeCandidates.length > 0 && (
                    <Alert>
                      <Info className="h-4 w-4" />
                      <AlertDescription>
                        <div className="space-y-2">
                          <p className="font-medium">Volume Column Candidates Found:</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {volumeCandidates.slice(0, 3).map((candidate, index) => (
                              <div key={candidate.column} className="flex items-center justify-between p-2 bg-muted rounded text-sm">
                                <span className="font-medium">{candidate.column}</span>
                                <div className="flex items-center space-x-2">
                                  <Badge variant={index === 0 ? 'default' : 'secondary'}>
                                    {(candidate.confidence * 100).toFixed(0)}% confidence
                                  </Badge>
                                  <span className="text-muted-foreground">
                                    {candidate.sum.toLocaleString()} total
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                          {Object.values(columnMapping).includes('volume') && (
                            <p className="text-green-600 text-sm">✓ Best candidate automatically selected</p>
                          )}
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Search and Filters */}
                  <div className="flex items-center space-x-4">
                    <div className="flex-1">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search columns or fields..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Eye className="h-4 w-4" />
                      <span className="text-sm">Data Preview</span>
                      <Switch 
                        checked={showDataPreview} 
                        onCheckedChange={setShowDataPreview}
                      />
                    </div>
                  </div>

                  {/* Enhanced Mapping Table */}
                  <div className="border rounded-lg overflow-hidden">
                    <div className="max-h-96 overflow-y-auto">
                      <table className="w-full">
                        <thead className="bg-muted sticky top-0">
                          <tr>
                            <th className="text-left p-4 font-medium">CSV Column</th>
                            <th className="text-left p-4 font-medium">Mapped To</th>
                            <th className="text-left p-4 font-medium">Confidence</th>
                            {showDataPreview && <th className="text-left p-4 font-medium">Preview</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {filteredColumns.map((column) => {
                            const mapping = enhancedMapping[column];
                            const currentMapping = columnMapping[column] || 'skip';
                            const preview = showDataPreview ? getColumnPreview(column) : [];
                            
                            return (
                              <tr key={column} className="border-t hover:bg-muted/50">
                                <td className="p-4">
                                  <div className="space-y-1">
                                    <div className="font-medium">{column}</div>
                                    {mapping?.suggestion.reasoning && (
                                      <div className="text-xs text-muted-foreground">
                                        {mapping.suggestion.reasoning}
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td className="p-4">
                                  <div className="space-y-2">
                                    <Select 
                                      value={currentMapping} 
                                      onValueChange={(value) => {
                                        // Check for volume field restrictions before allowing the change
                                        if (value === 'volume') {
                                          const volumeWarning = getVolumeWarningMessage(column);
                                          if (volumeWarning) {
                                            toast({
                                              title: 'Volume Mapping Warning',
                                              description: volumeWarning,
                                              variant: 'destructive'
                                            });
                                            return; // Don't allow the mapping
                                          }
                                        }
                                        handleColumnMappingChange(column, value);
                                      }}
                                    >
                                      <SelectTrigger className="w-full">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="skip">
                                          <div className="flex items-center space-x-2">
                                            <X className="h-4 w-4 text-muted-foreground" />
                                            <span>Skip (Don't Use)</span>
                                          </div>
                                        </SelectItem>
                                        
                                        {/* Grouped and alphabetically sorted fields */}
                                        {Object.entries(FIELD_GROUPS)
                                          .sort((a, b) => a[1].order - b[1].order)
                                          .map(([groupName, groupInfo]) => (
                                            <div key={groupName}>
                                              <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground border-b">
                                                {groupName}
                                              </div>
                                              {groupInfo.fields
                                                .map(field => ({
                                                  key: field,
                                                  display: COMPREHENSIVE_SCHEMA[field],
                                                  label: field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1')
                                                }))
                                                .sort((a, b) => a.label.localeCompare(b.label))
                                                .map(({ key: field, display, label }) => (
                                                  <SelectItem key={field} value={field}>
                                                    <div className="flex items-center justify-between w-full">
                                                      <div className="flex items-center space-x-2">
                                                        <span>{label}</span>
                                                        {field === 'volume' && (
                                                          <Tooltip>
                                                            <TooltipTrigger>
                                                              <Info className="h-3 w-3 text-blue-500" />
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                              <p className="text-xs">Should contain numeric counts/quantities, not IDs</p>
                                                            </TooltipContent>
                                                          </Tooltip>
                                                        )}
                                                      </div>
                                                      <div className="flex items-center space-x-1">
                                                        {REQUIRED_FIELDS.includes(field as any) && (
                                                          <Badge variant="secondary" className="text-xs">Required</Badge>
                                                        )}
                                                        {(field === 'sales' || field === 'disposSale' || (field as string) === 'salesConversions') && (
                                                          <Badge variant="default" className="text-xs">Sales/Conv</Badge>
                                                        )}
                                                      </div>
                                                    </div>
                                                  </SelectItem>
                                                ))}
                                            </div>
                                          ))}
                                      </SelectContent>
                                    </Select>
                                    
                                    {/* Volume field warnings */}
                                    {currentMapping === 'volume' && (
                                      <div className="space-y-1">
                                        {(() => {
                                          const warning = getVolumeWarningMessage(column);
                                          if (warning) {
                                            return (
                                              <Alert variant="destructive" className="py-2">
                                                <AlertTriangle className="h-3 w-3" />
                                                <AlertDescription className="text-xs text-red-700 dark:text-red-400 font-medium">
                                                  {warning}
                                                </AlertDescription>
                                              </Alert>
                                            );
                                          }
                                          return null;
                                        })()}
                                        
                                        {/* Volume suggestions */}
                                        {(() => {
                                          const suggestions = suggestVolumeFields(csvColumns);
                                          if (suggestions.length > 0 && !suggestions.includes(column)) {
                                            return (
                                              <div className="text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 p-2 rounded">
                                                <span className="font-medium">💡 Better volume options: </span>
                                                {suggestions.slice(0, 3).join(', ')}
                                              </div>
                                            );
                                          }
                                          return null;
                                        })()}
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td className="p-4">
                                  {mapping && (
                                    <div className="flex items-center space-x-2">
                                      {getConfidenceIcon(mapping.suggestion.confidence)}
                                      <span className="text-sm">
                                        {(mapping.suggestion.confidence * 100).toFixed(0)}%
                                      </span>
                                      <Badge variant={
                                        getConfidenceLevel(mapping.suggestion.confidence) === 'high' ? 'default' :
                                        getConfidenceLevel(mapping.suggestion.confidence) === 'medium' ? 'secondary' :
                                        'outline'
                                      }>
                                        {getConfidenceLevel(mapping.suggestion.confidence)}
                                      </Badge>
                                    </div>
                                  )}
                                </td>
                                {showDataPreview && (
                                  <td className="p-4">
                                    <div className="text-xs text-muted-foreground max-w-48 truncate">
                                      {preview.slice(0, 3).join(', ')}
                                      {preview.length > 3 && '...'}
                                    </div>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mapping Summary */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-3 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {Object.values(columnMapping).filter(field => REQUIRED_FIELDS.includes(field as any)).length}
                      </div>
                      <div className="text-sm text-green-700">Required Fields</div>
                    </div>
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {Object.values(columnMapping).filter(field => field !== 'skip').length}
                      </div>
                      <div className="text-sm text-blue-700">Total Mapped</div>
                    </div>
                    <div className="text-center p-3 bg-yellow-50 rounded-lg">
                      <div className="text-2xl font-bold text-yellow-600">
                        {Object.values(enhancedMapping).filter((mapping: any) => 
                          mapping.suggestion.confidence >= 0.8
                        ).length}
                      </div>
                      <div className="text-sm text-yellow-700">High Confidence</div>
                    </div>
                    <div className="text-center p-3 bg-red-50 rounded-lg">
                      <div className="text-2xl font-bold text-red-600">
                        {mappingErrors.length}
                      </div>
                      <div className="text-sm text-red-700">Issues</div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-between">
                    <Button variant="outline" onClick={goBack}>
                      <ChevronLeft className="h-4 w-4 mr-2" />
                      Back to Upload
                    </Button>
                    <Button 
                      onClick={validateData}
                      disabled={mappingErrors.length > 0 || Object.values(columnMapping).filter(field => REQUIRED_FIELDS.includes(field as any)).length < REQUIRED_FIELDS.length}
                    >
                      Validate Data
                      <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Enhanced Validation Step */}
        {currentStep === 'validation' && (
          <div className="space-y-6">
            {/* Data Quality Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Data Quality Analysis
                </CardTitle>
                <CardDescription>
                  Comprehensive analysis of your data quality and optimization opportunities
                </CardDescription>
              </CardHeader>
              <CardContent>
                {qualityChecks.length > 0 ? (
                  <div className="space-y-6">
                    {/* Quality Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="text-center p-4 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">
                          {qualityChecks.filter(check => check.isValid).length}
                        </div>
                        <div className="text-sm text-green-700">Healthy Columns</div>
                      </div>
                      <div className="text-center p-4 bg-red-50 rounded-lg">
                        <div className="text-2xl font-bold text-red-600">
                          {qualityChecks.filter(check => !check.isValid).length}
                        </div>
                        <div className="text-sm text-red-700">Issues Found</div>
                      </div>
                      <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">
                          {qualityChecks.reduce((sum, check) => sum + check.totalRows, 0).toLocaleString()}
                        </div>
                        <div className="text-sm text-blue-700">Total Records</div>
                      </div>
                      <div className="text-center p-4 bg-purple-50 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600">
                          {((qualityChecks.filter(check => check.isValid).length / qualityChecks.length) * 100).toFixed(0)}%
                        </div>
                        <div className="text-sm text-purple-700">Data Quality</div>
                      </div>
                    </div>

                    {/* Detailed Quality Checks */}
                    <div className="space-y-4">
                      <h4 className="font-medium">Column Quality Details</h4>
                      <div className="space-y-3">
                        {qualityChecks.map((check) => (
                          <div key={check.column} className={`p-4 rounded-lg border ${
                            check.isValid ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                          }`}>
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-2">
                                <span className="font-medium">{check.column}</span>
                                {check.isValid ? (
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                ) : (
                                  <AlertTriangle className="h-4 w-4 text-red-600" />
                                )}
                              </div>
                              <Badge variant={check.isValid ? 'default' : 'destructive'}>
                                {check.isValid ? 'Healthy' : 'Issues'}
                              </Badge>
                            </div>
                            
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">Data Type:</span>
                                <span className="ml-2 font-medium">{check.dataType}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Unique Values:</span>
                                <span className="ml-2 font-medium">{check.uniqueCount.toLocaleString()}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Missing:</span>
                                <span className="ml-2 font-medium">{check.nullPercentage.toFixed(1)}%</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Total Rows:</span>
                                <span className="ml-2 font-medium">{check.totalRows.toLocaleString()}</span>
                              </div>
                            </div>
                            
                            {check.issues.length > 0 && (
                              <div className="mt-3 space-y-1">
                                <span className="text-sm font-medium text-red-700">Issues:</span>
                                <ul className="list-disc list-inside space-y-1">
                                  {check.issues.map((issue, index) => (
                                    <li key={index} className="text-sm text-red-600">{issue}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Click "Validate Data" to analyze your data quality</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex justify-between">
              <Button variant="outline" onClick={goBack}>
                <ChevronLeft className="h-4 w-4 mr-2" />
                Back to Mapping
              </Button>
              <div className="space-x-2">
                {qualityChecks.length === 0 && (
                  <Button onClick={validateData}>
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Validate Data
                  </Button>
                )}
                <Button 
                  onClick={() => setCurrentStep('complete')}
                  disabled={qualityChecks.length === 0}
                >
                  Proceed to Final Step
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Complete Step */}
        {currentStep === 'complete' && (
          <div className="space-y-6">
            {/* Final Review */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  Ready for Analysis
                </CardTitle>
                <CardDescription>
                  Review your configuration and save your data for optimization analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Configuration Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="font-medium">Campaign Configuration</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Partner:</span>
                          <span className="font-medium">{partnerName || 'Not set'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Target CPA:</span>
                          <span className="font-medium">${cpaConfiguration.defaultTargetCpa}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Vertical:</span>
                          <span className="font-medium">{vertical || 'Not set'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Transaction Type:</span>
                          <span className="font-medium">{transactionType || 'Not set'}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h4 className="font-medium">Data Summary</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">File:</span>
                          <span className="font-medium">{file?.name || 'No file'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Rows:</span>
                          <span className="font-medium">{csvData.length.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Columns:</span>
                          <span className="font-medium">{csvColumns.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Mapped Fields:</span>
                          <span className="font-medium">
                            {Object.values(columnMapping).filter(field => field !== 'skip').length}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Data Quality Summary */}
                  {qualityChecks.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="font-medium">Data Quality Summary</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-3 border rounded-lg">
                          <div className="text-lg font-bold text-green-600">
                            {qualityChecks.filter(check => check.isValid).length}
                          </div>
                          <div className="text-sm text-muted-foreground">Healthy Columns</div>
                        </div>
                        <div className="p-3 border rounded-lg">
                          <div className="text-lg font-bold text-red-600">
                            {qualityChecks.filter(check => !check.isValid).length}
                          </div>
                          <div className="text-sm text-muted-foreground">Issues Found</div>
                        </div>
                        <div className="p-3 border rounded-lg">
                          <div className="text-lg font-bold text-blue-600">
                            {((qualityChecks.filter(check => check.isValid).length / qualityChecks.length) * 100).toFixed(0)}%
                          </div>
                          <div className="text-sm text-muted-foreground">Overall Quality</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Configuration Errors */}
                  {(!partnerName || !vertical || !transactionType || cpaConfiguration.defaultTargetCpa <= 0) && (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        <div className="space-y-1">
                          <p className="font-medium">Please complete the following required fields:</p>
                          <ul className="list-disc list-inside space-y-1 text-sm">
                            {!partnerName && <li>Partner/Client Name</li>}
                            {(!cpaConfiguration.defaultTargetCpa || cpaConfiguration.defaultTargetCpa <= 0) && <li>Valid Target CPA</li>}
                            {!vertical && <li>Vertical</li>}
                            {!transactionType && <li>Transaction Type</li>}
                          </ul>
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex justify-between">
              <Button variant="outline" onClick={goBack}>
                <ChevronLeft className="h-4 w-4 mr-2" />
                Back to Validation
              </Button>
              <Button 
                onClick={saveAndProceed}
                disabled={!partnerName || !vertical || !transactionType || cpaConfiguration.defaultTargetCpa <= 0 || processingState.phase === 'saving'}
                size="lg"
              >
                {processingState.phase === 'saving' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Saving Data...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Save & Start Analysis
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
