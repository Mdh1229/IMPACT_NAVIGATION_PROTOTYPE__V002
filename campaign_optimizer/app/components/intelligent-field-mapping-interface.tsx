
'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle, 
  AlertTriangle, 
  Edit3, 
  RefreshCw,
  Brain,
  Target,
  MapPin,
  ArrowRight,
  Info,
  CheckCircle2,
  AlertCircle,
  Settings
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { intelligentAutoMapper } from '@/lib/intelligent-auto-mapping';
import type { AutoMappingResult } from '@/lib/intelligent-auto-mapping';

interface IntelligentFieldMappingProps {
  csvColumns: string[];
  sampleData: Record<string, any>[];
  onMappingChange: (mappings: Record<string, string>) => void;
  onValidationChange: (isValid: boolean, errors: string[], warnings: string[]) => void;
}

interface MappingState {
  [csvColumn: string]: {
    autoMapping: AutoMappingResult;
    userOverride?: string;
    isEditing: boolean;
  };
}

export default function IntelligentFieldMappingInterface({
  csvColumns,
  sampleData,
  onMappingChange,
  onValidationChange
}: IntelligentFieldMappingProps) {
  const [mappingState, setMappingState] = useState<MappingState>({});
  const [isLoading, setIsLoading] = useState(true);
  const [showAllFields, setShowAllFields] = useState(false);

  useEffect(() => {
    // Generate intelligent auto-mappings
    const generateAutoMappings = async () => {
      setIsLoading(true);
      
      try {
        const autoMappings = intelligentAutoMapper.autoMapFields(csvColumns, sampleData);
        
        const newMappingState: MappingState = {};
        for (const [csvColumn, autoResult] of Object.entries(autoMappings)) {
          newMappingState[csvColumn] = {
            autoMapping: autoResult,
            isEditing: false
          };
        }
        
        setMappingState(newMappingState);
        updateParentCallbacks(newMappingState);
      } catch (error) {
        console.error('Failed to generate auto-mappings:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (csvColumns.length > 0 && sampleData.length > 0) {
      generateAutoMappings();
    }
  }, [csvColumns, sampleData]);

  const updateParentCallbacks = (currentMappingState: MappingState) => {
    // Convert to simple mapping format for parent component
    const simpleMappings: Record<string, string> = {};
    for (const [csvColumn, state] of Object.entries(currentMappingState)) {
      simpleMappings[csvColumn] = state.userOverride || state.autoMapping.targetField;
    }
    
    onMappingChange(simpleMappings);
    
    // Validate mappings
    const validation = intelligentAutoMapper.validateMapping(
      Object.fromEntries(
        Object.entries(currentMappingState).map(([csvColumn, state]) => [
          csvColumn, 
          state.userOverride ? 
            { targetField: state.userOverride, confidence: 1, matchType: 'exact' as const, reasoning: 'User override', category: 'User Override' } :
            state.autoMapping
        ])
      )
    );
    
    onValidationChange(validation.isValid, validation.errors, validation.warnings);
  };

  const handleOverrideMapping = (csvColumn: string, newTargetField: string) => {
    setMappingState(prev => {
      const updated = {
        ...prev,
        [csvColumn]: {
          ...prev[csvColumn],
          userOverride: newTargetField === prev[csvColumn].autoMapping.targetField ? undefined : newTargetField,
          isEditing: false
        }
      };
      updateParentCallbacks(updated);
      return updated;
    });
  };

  const toggleEditing = (csvColumn: string) => {
    setMappingState(prev => ({
      ...prev,
      [csvColumn]: {
        ...prev[csvColumn],
        isEditing: !prev[csvColumn].isEditing
      }
    }));
  };

  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-50';
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getConfidenceText = (confidence: number): string => {
    if (confidence >= 0.8) return 'High';
    if (confidence >= 0.6) return 'Medium';
    return 'Low';
  };

  const groupMappingsByCategory = () => {
    const grouped: Record<string, Array<[string, MappingState[string]]>> = {
      'High Confidence': [],
      'Medium Confidence': [],
      'Low Confidence': [],
      'Skipped': []
    };

    Object.entries(mappingState).forEach(([csvColumn, state]) => {
      const finalTargetField = state.userOverride || state.autoMapping.targetField;
      
      if (finalTargetField === 'skip') {
        grouped['Skipped'].push([csvColumn, state]);
      } else if (state.autoMapping.confidence >= 0.8) {
        grouped['High Confidence'].push([csvColumn, state]);
      } else if (state.autoMapping.confidence >= 0.6) {
        grouped['Medium Confidence'].push([csvColumn, state]);
      } else {
        grouped['Low Confidence'].push([csvColumn, state]);
      }
    });

    return grouped;
  };

  const getAvailableTargetFields = () => {
    const availableFields = intelligentAutoMapper.getAvailableTargetFields();
    const flatFields: Array<{ value: string; label: string; category: string }> = [];
    
    // Add skip option
    flatFields.push({ value: 'skip', label: 'Skip (Don\'t Map)', category: 'Control' });
    
    // Add all available fields
    Object.entries(availableFields).forEach(([category, fields]) => {
      fields.forEach(field => {
        const description = intelligentAutoMapper.getFieldDescription(field);
        flatFields.push({
          value: field,
          label: `${field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`,
          category
        });
      });
    });
    
    return flatFields;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-foreground">Analyzing CSV fields and generating intelligent mappings...</p>
        </CardContent>
      </Card>
    );
  }

  const groupedMappings = groupMappingsByCategory();
  const validation = intelligentAutoMapper.validateMapping(
    Object.fromEntries(
      Object.entries(mappingState).map(([csvColumn, state]) => [
        csvColumn, 
        state.userOverride ? 
          { targetField: state.userOverride, confidence: 1, matchType: 'exact' as const, reasoning: 'User override', category: 'User Override' } :
          state.autoMapping
      ])
    )
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-blue-500" />
            Intelligent Field Mapping
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            AI has automatically mapped your CSV columns to target fields. Review and confirm the mappings below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {groupedMappings['High Confidence'].length}
              </div>
              <div className="text-sm text-green-700">High Confidence</div>
            </div>
            <div className="text-center p-3 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">
                {groupedMappings['Medium Confidence'].length}
              </div>
              <div className="text-sm text-yellow-700">Medium Confidence</div>
            </div>
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">
                {groupedMappings['Low Confidence'].length}
              </div>
              <div className="text-sm text-red-700">Low Confidence</div>
            </div>
          </div>

          {/* Validation Status */}
          {validation.errors.length > 0 && (
            <Alert className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="font-medium">Validation Errors:</div>
                <ul className="list-disc list-inside mt-1">
                  {validation.errors.map((error, index) => (
                    <li key={index} className="text-sm">{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {validation.warnings.length > 0 && (
            <Alert className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <div className="font-medium">Recommendations:</div>
                <ul className="list-disc list-inside mt-1">
                  {validation.warnings.map((warning, index) => (
                    <li key={index} className="text-sm">{warning}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAllFields(!showAllFields)}
            >
              <Settings className="h-4 w-4 mr-2" />
              {showAllFields ? 'Show Grouped View' : 'Show All Fields'}
            </Button>
            
            <div className="text-sm text-foreground font-medium">
              {Object.values(mappingState).filter(s => (s.userOverride || s.autoMapping.targetField) !== 'skip').length} fields mapped, {groupedMappings['Skipped'].length} skipped
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mapping Interface */}
      <div className="space-y-4">
        {showAllFields ? (
          // Show all fields in a simple list
          <Card>
            <CardHeader>
              <CardTitle>All Fields</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(mappingState).map(([csvColumn, state]) => (
                  <MappingRow
                    key={csvColumn}
                    csvColumn={csvColumn}
                    state={state}
                    onEdit={() => toggleEditing(csvColumn)}
                    onOverride={handleOverrideMapping}
                    availableFields={getAvailableTargetFields()}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          // Show grouped view
          Object.entries(groupedMappings).map(([category, mappings]) => {
            if (mappings.length === 0) return null;
            
            return (
              <Card key={category}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    {category === 'High Confidence' && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                    {category === 'Medium Confidence' && <AlertTriangle className="h-5 w-5 text-yellow-500" />}
                    {category === 'Low Confidence' && <AlertCircle className="h-5 w-5 text-red-500" />}
                    {category === 'Skipped' && <MapPin className="h-5 w-5 text-gray-500" />}
                    {category}
                    <Badge variant="outline">{mappings.length}</Badge>
                  </CardTitle>
                  {category === 'High Confidence' && (
                    <CardDescription className="text-muted-foreground">
                      These fields were mapped with high confidence. Review and confirm.
                    </CardDescription>
                  )}
                  {category === 'Medium Confidence' && (
                    <CardDescription className="text-muted-foreground">
                      These fields were mapped with medium confidence. Please review carefully.
                    </CardDescription>
                  )}
                  {category === 'Low Confidence' && (
                    <CardDescription className="text-muted-foreground">
                      These fields need your attention. Please review and adjust as needed.
                    </CardDescription>
                  )}
                  {category === 'Skipped' && (
                    <CardDescription className="text-muted-foreground">
                      These fields will be skipped during analysis.
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {mappings.map(([csvColumn, state]) => (
                      <MappingRow
                        key={csvColumn}
                        csvColumn={csvColumn}
                        state={state}
                        onEdit={() => toggleEditing(csvColumn)}
                        onOverride={handleOverrideMapping}
                        availableFields={getAvailableTargetFields()}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

interface MappingRowProps {
  csvColumn: string;
  state: MappingState[string];
  onEdit: () => void;
  onOverride: (csvColumn: string, targetField: string) => void;
  availableFields: Array<{ value: string; label: string; category: string }>;
}

function MappingRow({ csvColumn, state, onEdit, onOverride, availableFields }: MappingRowProps) {
  const finalTargetField = state.userOverride || state.autoMapping.targetField;
  const isOverridden = !!state.userOverride;
  const confidence = state.autoMapping.confidence;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-4 border rounded-lg ${
        finalTargetField === 'skip' 
          ? 'bg-gray-50 border-gray-200' 
          : 'bg-white border-border hover:border-primary/50'
      } transition-all duration-200`}
    >
      <div className="space-y-3">
        {/* Column Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="font-medium text-foreground">{csvColumn}</div>
            {!isOverridden && (
              <Badge 
                variant="outline" 
                className={`text-xs ${
                  confidence >= 0.8 ? 'border-green-500 text-green-700' :
                  confidence >= 0.6 ? 'border-yellow-500 text-yellow-700' :
                  'border-red-500 text-red-700'
                }`}
              >
                {Math.round(confidence * 100)}% confidence
              </Badge>
            )}
            {isOverridden && (
              <Badge variant="default" className="text-xs">
                User Override
              </Badge>
            )}
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={onEdit}
            className="h-8 w-8 p-0"
          >
            <Edit3 className="h-4 w-4" />
          </Button>
        </div>

        {/* Mapping Display/Edit */}
        {state.isEditing ? (
          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">Map to target field:</Label>
            <Select
              value={finalTargetField}
              onValueChange={(value) => {
                onOverride(csvColumn, value);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {availableFields
                  .reduce((acc, field) => {
                    if (!acc.find(category => category.name === field.category)) {
                      acc.push({ name: field.category, fields: [] });
                    }
                    acc.find(category => category.name === field.category)?.fields.push(field);
                    return acc;
                  }, [] as Array<{ name: string; fields: typeof availableFields }>)
                  .map(category => (
                    <div key={category.name}>
                      <div className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {category.name}
                      </div>
                      {category.fields.map(field => (
                        <SelectItem key={field.value} value={field.value}>
                          {field.label}
                        </SelectItem>
                      ))}
                    </div>
                  ))
                }
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-foreground font-medium">Maps to:</span>
              <ArrowRight className="h-4 w-4 text-foreground" />
              <span className="font-medium text-foreground">
                {finalTargetField === 'skip' 
                  ? 'Skip (Don\'t Map)' 
                  : finalTargetField.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                }
              </span>
            </div>
          </div>
        )}

        {/* Reasoning */}
        {!state.isEditing && (
          <div className="text-sm text-muted-foreground">
            <Info className="h-3 w-3 inline mr-1" />
            {isOverridden ? 'User override applied' : state.autoMapping.reasoning}
          </div>
        )}

        {/* Sample Values */}
        {/* {!state.isEditing && sampleData.length > 0 && (
          <div className="text-xs text-muted-foreground">
            <span className="font-medium">Sample values:</span>{' '}
            {sampleData.slice(0, 3)
              .map(row => row[csvColumn])
              .filter(v => v != null && v !== '')
              .slice(0, 3)
              .join(', ')}
            {sampleData.length > 3 && '...'}
          </div>
        )} */}
      </div>
    </motion.div>
  );
}
