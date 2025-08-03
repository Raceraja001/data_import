/**
 * Column Mapping Hook
 * 
 * Custom hook for managing column mappings with the ETL service backend.
 * Provides functionality for auto-mapping, validation, and persistence.
 */

import { useState, useCallback, useEffect } from 'react';
import { message } from 'antd';

interface SourceColumn {
  name: string;
  dataType: string;
  sampleValues: any[];
  nullCount: number;
  uniqueCount: number;
  totalCount: number;
}

interface TargetField {
  name: string;
  dataType: string;
  required: boolean;
  primaryKey: boolean;
  description?: string;
  aliases?: string[];
}

interface ColumnMapping {
  sourceColumn: string;
  targetField: string;
  dataType: string;
  confidence: 'high' | 'medium' | 'low' | 'none';
  score: number;
  transformationRules?: string[];
  isRequired: boolean;
  isPrimaryKey: boolean;
}

interface ValidationError {
  type: 'missing_required' | 'type_mismatch' | 'duplicate_mapping' | 'invalid_transformation';
  message: string;
  column?: string;
  field?: string;
}

interface MappingSuggestion {
  sourceColumn: string;
  targetField: string;
  confidence: 'high' | 'medium' | 'low';
  score: number;
  dataType: string;
  reason: string;
}

interface UseColumnMappingOptions {
  baseUrl?: string;
  sessionId?: string;
  onMappingsChange?: (mappings: ColumnMapping[]) => void;
  onValidationChange?: (isValid: boolean, errors: ValidationError[]) => void;
}

interface UseColumnMappingReturn {
  mappings: ColumnMapping[];
  validationErrors: ValidationError[];
  isValid: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  setMappings: (mappings: ColumnMapping[]) => void;
  addMapping: (mapping: ColumnMapping) => void;
  removeMapping: (targetField: string) => void;
  updateMapping: (mapping: ColumnMapping) => void;
  clearMappings: () => void;
  
  // Auto-mapping
  generateAutoMappings: (sourceColumns: SourceColumn[], targetFields: TargetField[]) => Promise<MappingSuggestion[]>;
  applyAutoMappings: (suggestions: MappingSuggestion[]) => void;
  
  // Validation
  validateMappings: (sourceColumns: SourceColumn[], targetFields: TargetField[]) => ValidationError[];
  
  // Persistence
  saveMappings: () => Promise<boolean>;
  loadMappings: () => Promise<ColumnMapping[]>;
}

export const useColumnMapping = (options: UseColumnMappingOptions = {}): UseColumnMappingReturn => {
  const {
    baseUrl = 'http://localhost:8001/api/v1',
    sessionId,
    onMappingsChange,
    onValidationChange
  } = options;

  const [mappings, setMappingsState] = useState<ColumnMapping[]>([]);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [isValid, setIsValid] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validate mappings
  const validateMappings = useCallback((
    sourceColumns: SourceColumn[], 
    targetFields: TargetField[]
  ): ValidationError[] => {
    const errors: ValidationError[] = [];

    // Check for required fields
    const requiredFields = targetFields.filter(f => f.required);
    const mappedFields = new Set(mappings.map(m => m.targetField));
    
    requiredFields.forEach(field => {
      if (!mappedFields.has(field.name)) {
        errors.push({
          type: 'missing_required',
          message: `Required field '${field.name}' is not mapped`,
          field: field.name
        });
      }
    });

    // Check for duplicate mappings
    const targetFieldCounts = new Map<string, number>();
    mappings.forEach(mapping => {
      const count = targetFieldCounts.get(mapping.targetField) || 0;
      targetFieldCounts.set(mapping.targetField, count + 1);
    });

    targetFieldCounts.forEach((count, field) => {
      if (count > 1) {
        errors.push({
          type: 'duplicate_mapping',
          message: `Target field '${field}' is mapped multiple times`,
          field
        });
      }
    });

    // Check for data type compatibility
    mappings.forEach(mapping => {
      const sourceColumn = sourceColumns.find(c => c.name === mapping.sourceColumn);
      const targetField = targetFields.find(f => f.name === mapping.targetField);
      
      if (sourceColumn && targetField) {
        const isCompatible = checkDataTypeCompatibility(
          sourceColumn.dataType, 
          mapping.dataType
        );
        
        if (!isCompatible) {
          errors.push({
            type: 'type_mismatch',
            message: `Incompatible data types: ${sourceColumn.dataType} → ${mapping.dataType}`,
            column: mapping.sourceColumn,
            field: mapping.targetField
          });
        }
      }
    });

    setValidationErrors(errors);
    const valid = errors.length === 0;
    setIsValid(valid);
    
    if (onValidationChange) {
      onValidationChange(valid, errors);
    }

    return errors;
  }, [mappings, onValidationChange]);

  // Check data type compatibility
  const checkDataTypeCompatibility = useCallback((sourceType: string, targetType: string): boolean => {
    // Exact match
    if (sourceType === targetType) return true;
    
    // String can accept anything
    if (targetType === 'string') return true;
    
    // Compatible numeric types
    if ((sourceType === 'integer' && targetType === 'decimal') ||
        (sourceType === 'decimal' && targetType === 'integer')) {
      return true;
    }
    
    // Date/datetime compatibility
    if ((sourceType === 'date' && targetType === 'datetime') ||
        (sourceType === 'datetime' && targetType === 'date')) {
      return true;
    }
    
    // String can be converted to most types (with validation)
    if (sourceType === 'string') {
      return ['integer', 'decimal', 'boolean', 'date', 'datetime', 'email', 'phone', 'url'].includes(targetType);
    }
    
    return false;
  }, []);

  // Set mappings with validation
  const setMappings = useCallback((newMappings: ColumnMapping[]) => {
    setMappingsState(newMappings);
    if (onMappingsChange) {
      onMappingsChange(newMappings);
    }
  }, [onMappingsChange]);

  // Add mapping
  const addMapping = useCallback((mapping: ColumnMapping) => {
    const newMappings = [...mappings, mapping];
    setMappings(newMappings);
  }, [mappings, setMappings]);

  // Remove mapping
  const removeMapping = useCallback((targetField: string) => {
    const newMappings = mappings.filter(m => m.targetField !== targetField);
    setMappings(newMappings);
  }, [mappings, setMappings]);

  // Update mapping
  const updateMapping = useCallback((updatedMapping: ColumnMapping) => {
    const newMappings = mappings.map(m => 
      m.targetField === updatedMapping.targetField ? updatedMapping : m
    );
    setMappings(newMappings);
  }, [mappings, setMappings]);

  // Clear all mappings
  const clearMappings = useCallback(() => {
    setMappings([]);
  }, [setMappings]);

  // Generate auto-mapping suggestions
  const generateAutoMappings = useCallback(async (
    sourceColumns: SourceColumn[], 
    targetFields: TargetField[]
  ): Promise<MappingSuggestion[]> => {
    setIsLoading(true);
    setError(null);

    try {
      const authToken = localStorage.getItem('authToken');
      if (!authToken) {
        throw new Error('Authentication token not found');
      }

      const response = await fetch(`${baseUrl}/mapping/suggest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          source_columns: sourceColumns.map(col => ({
            name: col.name,
            data_type: col.dataType,
            sample_values: col.sampleValues,
            null_count: col.nullCount,
            unique_count: col.uniqueCount,
            total_count: col.totalCount
          })),
          target_fields: targetFields.map(field => ({
            name: field.name,
            data_type: field.dataType,
            required: field.required,
            primary_key: field.primaryKey,
            description: field.description,
            aliases: field.aliases
          })),
          session_id: sessionId
        })
      });

      if (!response.ok) {
        throw new Error(`Auto-mapping failed: ${response.statusText}`);
      }

      const data = await response.json();
      const suggestions: MappingSuggestion[] = data.suggestions.map((s: any) => ({
        sourceColumn: s.source_column,
        targetField: s.target_field,
        confidence: s.confidence,
        score: s.score,
        dataType: s.data_type,
        reason: s.reason || 'Name similarity'
      }));

      message.success(`Generated ${suggestions.length} mapping suggestions`);
      return suggestions;

    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to generate auto-mappings';
      setError(errorMsg);
      message.error(errorMsg);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [baseUrl, sessionId]);

  // Apply auto-mapping suggestions
  const applyAutoMappings = useCallback((suggestions: MappingSuggestion[]) => {
    const newMappings: ColumnMapping[] = suggestions.map(suggestion => ({
      sourceColumn: suggestion.sourceColumn,
      targetField: suggestion.targetField,
      dataType: suggestion.dataType,
      confidence: suggestion.confidence,
      score: suggestion.score,
      isRequired: false, // Will be updated based on target field
      isPrimaryKey: false // Will be updated based on target field
    }));

    setMappings(newMappings);
    message.success(`Applied ${newMappings.length} auto-mappings`);
  }, [setMappings]);

  // Save mappings to backend
  const saveMappings = useCallback(async (): Promise<boolean> => {
    if (!sessionId) {
      message.error('Session ID is required to save mappings');
      return false;
    }

    setIsLoading(true);
    setError(null);

    try {
      const authToken = localStorage.getItem('authToken');
      if (!authToken) {
        throw new Error('Authentication token not found');
      }

      const response = await fetch(`${baseUrl}/mapping/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          session_id: sessionId,
          mappings: mappings.map(mapping => ({
            source_column: mapping.sourceColumn,
            target_field: mapping.targetField,
            data_type: mapping.dataType,
            confidence: mapping.confidence,
            score: mapping.score,
            transformation_rules: mapping.transformationRules,
            is_required: mapping.isRequired,
            is_primary_key: mapping.isPrimaryKey
          }))
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to save mappings: ${response.statusText}`);
      }

      message.success('Mappings saved successfully');
      return true;

    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to save mappings';
      setError(errorMsg);
      message.error(errorMsg);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [baseUrl, sessionId, mappings]);

  // Load mappings from backend
  const loadMappings = useCallback(async (): Promise<ColumnMapping[]> => {
    if (!sessionId) {
      return [];
    }

    setIsLoading(true);
    setError(null);

    try {
      const authToken = localStorage.getItem('authToken');
      if (!authToken) {
        throw new Error('Authentication token not found');
      }

      const response = await fetch(`${baseUrl}/mapping/load/${sessionId}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          // No mappings found, return empty array
          return [];
        }
        throw new Error(`Failed to load mappings: ${response.statusText}`);
      }

      const data = await response.json();
      const loadedMappings: ColumnMapping[] = data.mappings.map((m: any) => ({
        sourceColumn: m.source_column,
        targetField: m.target_field,
        dataType: m.data_type,
        confidence: m.confidence,
        score: m.score,
        transformationRules: m.transformation_rules,
        isRequired: m.is_required,
        isPrimaryKey: m.is_primary_key
      }));

      setMappings(loadedMappings);
      message.success(`Loaded ${loadedMappings.length} mappings`);
      return loadedMappings;

    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to load mappings';
      setError(errorMsg);
      message.error(errorMsg);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [baseUrl, sessionId, setMappings]);

  return {
    mappings,
    validationErrors,
    isValid,
    isLoading,
    error,
    
    // Actions
    setMappings,
    addMapping,
    removeMapping,
    updateMapping,
    clearMappings,
    
    // Auto-mapping
    generateAutoMappings,
    applyAutoMappings,
    
    // Validation
    validateMappings,
    
    // Persistence
    saveMappings,
    loadMappings
  };
};