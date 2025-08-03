/**
 * Column Mapper Component
 * 
 * Interactive column mapping interface with drag-and-drop functionality,
 * data type selection, validation preview, and auto-mapping suggestions.
 */

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  Table,
  Card,
  Select,
  Button,
  Space,
  Typography,
  Tag,
  Alert,
  Tooltip,
  Modal,
  List,
  Progress,
  Divider,
  Row,
  Col,
  Switch,
  Input,
  Badge,
  Popover
} from 'antd';
import {
  DragOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  MagicWandOutlined,
  EyeOutlined,
  SettingOutlined,
  ClearOutlined
} from '@ant-design/icons';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import type { ColumnsType } from 'antd/es/table';

const { Title, Text } = Typography;
const { Option } = Select;

// Data types available for mapping
const DATA_TYPES = [
  { value: 'string', label: 'Text', color: 'blue' },
  { value: 'integer', label: 'Integer', color: 'green' },
  { value: 'decimal', label: 'Decimal', color: 'orange' },
  { value: 'boolean', label: 'Boolean', color: 'purple' },
  { value: 'date', label: 'Date', color: 'cyan' },
  { value: 'datetime', label: 'DateTime', color: 'geekblue' },
  { value: 'email', label: 'Email', color: 'magenta' },
  { value: 'phone', label: 'Phone', color: 'volcano' },
  { value: 'url', label: 'URL', color: 'gold' }
];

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

interface ColumnMapperProps {
  sourceColumns: SourceColumn[];
  targetFields: TargetField[];
  initialMappings?: ColumnMapping[];
  onMappingsChange?: (mappings: ColumnMapping[]) => void;
  onValidationChange?: (isValid: boolean, errors: ValidationError[]) => void;
  showAutoMapping?: boolean;
  showPreview?: boolean;
}

// Draggable source column component
const DraggableSourceColumn: React.FC<{
  column: SourceColumn;
  onPreview: (column: SourceColumn) => void;
}> = ({ column, onPreview }) => {
  const [{ isDragging }, drag] = useDrag({
    type: 'source-column',
    item: { column },
    collect: (monitor) => ({
      isDragging: monitor.isDragging()
    })
  });

  const getDataTypeColor = (dataType: string) => {
    const type = DATA_TYPES.find(t => t.value === dataType);
    return type?.color || 'default';
  };

  return (
    <div
      ref={drag}
      style={{
        opacity: isDragging ? 0.5 : 1,
        cursor: 'move',
        padding: '8px',
        border: '1px solid #d9d9d9',
        borderRadius: '4px',
        marginBottom: '8px',
        backgroundColor: '#fafafa'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <DragOutlined style={{ marginRight: '8px', color: '#999' }} />
          <div>
            <Text strong>{column.name}</Text>
            <div>
              <Tag color={getDataTypeColor(column.dataType)} size="small">
                {column.dataType}
              </Tag>
              <Text type="secondary" style={{ fontSize: '12px' }}>
                {column.uniqueCount} unique, {column.nullCount} null
              </Text>
            </div>
          </div>
        </div>
        <Button
          type="text"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => onPreview(column)}
        />
      </div>
    </div>
  );
};

// Droppable target field component
const DroppableTargetField: React.FC<{
  field: TargetField;
  mapping?: ColumnMapping;
  onDrop: (sourceColumn: SourceColumn, targetField: TargetField) => void;
  onRemoveMapping: (targetField: string) => void;
  onUpdateMapping: (mapping: ColumnMapping) => void;
}> = ({ field, mapping, onDrop, onRemoveMapping, onUpdateMapping }) => {
  const [{ isOver, canDrop }, drop] = useDrop({
    accept: 'source-column',
    drop: (item: { column: SourceColumn }) => {
      onDrop(item.column, field);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop()
    })
  });

  const getConfidenceColor = (confidence: string) => {
    switch (confidence) {
      case 'high': return 'success';
      case 'medium': return 'warning';
      case 'low': return 'error';
      default: return 'default';
    }
  };

  const getDataTypeColor = (dataType: string) => {
    const type = DATA_TYPES.find(t => t.value === dataType);
    return type?.color || 'default';
  };

  return (
    <div
      ref={drop}
      style={{
        minHeight: '80px',
        padding: '12px',
        border: `2px dashed ${
          isOver && canDrop ? '#1890ff' : 
          mapping ? '#52c41a' : '#d9d9d9'
        }`,
        borderRadius: '4px',
        backgroundColor: isOver && canDrop ? '#f0f8ff' : 
                        mapping ? '#f6ffed' : '#fafafa',
        marginBottom: '8px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Text strong>{field.name}</Text>
            {field.required && <Tag color="red" size="small" style={{ marginLeft: '4px' }}>Required</Tag>}
            {field.primaryKey && <Tag color="gold" size="small" style={{ marginLeft: '4px' }}>PK</Tag>}
          </div>
          <div>
            <Tag color={getDataTypeColor(field.dataType)} size="small">
              {field.dataType}
            </Tag>
            {field.description && (
              <Text type="secondary" style={{ fontSize: '12px' }}>
                {field.description}
              </Text>
            )}
          </div>
        </div>
        
        {mapping && (
          <div style={{ textAlign: 'right' }}>
            <Badge 
              status={getConfidenceColor(mapping.confidence)} 
              text={`${mapping.confidence} (${Math.round(mapping.score)}%)`}
            />
            <div style={{ marginTop: '4px' }}>
              <Button
                type="text"
                size="small"
                danger
                onClick={() => onRemoveMapping(field.name)}
              >
                Remove
              </Button>
            </div>
          </div>
        )}
      </div>

      {mapping && (
        <div style={{ marginTop: '8px', padding: '8px', backgroundColor: '#fff', borderRadius: '4px' }}>
          <Text strong style={{ fontSize: '12px' }}>Mapped to: {mapping.sourceColumn}</Text>
          <div style={{ marginTop: '4px' }}>
            <Select
              size="small"
              value={mapping.dataType}
              onChange={(value) => onUpdateMapping({ ...mapping, dataType: value })}
              style={{ width: '120px', marginRight: '8px' }}
            >
              {DATA_TYPES.map(type => (
                <Option key={type.value} value={type.value}>
                  <Tag color={type.color} size="small">{type.label}</Tag>
                </Option>
              ))}
            </Select>
            <Tooltip title="Configure transformation rules">
              <Button type="text" size="small" icon={<SettingOutlined />} />
            </Tooltip>
          </div>
        </div>
      )}

      {!mapping && (
        <div style={{ textAlign: 'center', color: '#999', fontSize: '12px' }}>
          Drop a source column here
        </div>
      )}
    </div>
  );
};

const ColumnMapper: React.FC<ColumnMapperProps> = ({
  sourceColumns,
  targetFields,
  initialMappings = [],
  onMappingsChange,
  onValidationChange,
  showAutoMapping = true,
  showPreview = true
}) => {
  const [mappings, setMappings] = useState<ColumnMapping[]>(initialMappings);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [previewColumn, setPreviewColumn] = useState<SourceColumn | null>(null);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [autoMappingModalVisible, setAutoMappingModalVisible] = useState(false);
  const [suggestedMappings, setSuggestedMappings] = useState<ColumnMapping[]>([]);
  const [isAutoMapping, setIsAutoMapping] = useState(false);

  // Validate mappings
  const validateMappings = useCallback((currentMappings: ColumnMapping[]) => {
    const errors: ValidationError[] = [];

    // Check for required fields
    const requiredFields = targetFields.filter(f => f.required);
    const mappedFields = new Set(currentMappings.map(m => m.targetField));
    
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
    currentMappings.forEach(mapping => {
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

    // Check for data type mismatches
    currentMappings.forEach(mapping => {
      const sourceColumn = sourceColumns.find(c => c.name === mapping.sourceColumn);
      const targetField = targetFields.find(f => f.name === mapping.targetField);
      
      if (sourceColumn && targetField) {
        // Simple type compatibility check
        const isCompatible = 
          mapping.dataType === sourceColumn.dataType ||
          (mapping.dataType === 'string') || // String can accept anything
          (sourceColumn.dataType === 'string' && mapping.dataType !== 'string'); // String can be converted
        
        if (!isCompatible) {
          errors.push({
            type: 'type_mismatch',
            message: `Data type mismatch: ${sourceColumn.dataType} → ${mapping.dataType}`,
            column: mapping.sourceColumn,
            field: mapping.targetField
          });
        }
      }
    });

    setValidationErrors(errors);
    
    if (onValidationChange) {
      onValidationChange(errors.length === 0, errors);
    }

    return errors.length === 0;
  }, [sourceColumns, targetFields, onValidationChange]);

  // Update mappings and validate
  const updateMappings = useCallback((newMappings: ColumnMapping[]) => {
    setMappings(newMappings);
    validateMappings(newMappings);
    
    if (onMappingsChange) {
      onMappingsChange(newMappings);
    }
  }, [validateMappings, onMappingsChange]);

  // Handle drop event
  const handleDrop = useCallback((sourceColumn: SourceColumn, targetField: TargetField) => {
    const existingMappingIndex = mappings.findIndex(m => m.targetField === targetField.name);
    
    const newMapping: ColumnMapping = {
      sourceColumn: sourceColumn.name,
      targetField: targetField.name,
      dataType: targetField.dataType,
      confidence: 'medium',
      score: 75,
      isRequired: targetField.required,
      isPrimaryKey: targetField.primaryKey
    };

    let newMappings: ColumnMapping[];
    if (existingMappingIndex >= 0) {
      // Replace existing mapping
      newMappings = [...mappings];
      newMappings[existingMappingIndex] = newMapping;
    } else {
      // Add new mapping
      newMappings = [...mappings, newMapping];
    }

    updateMappings(newMappings);
  }, [mappings, updateMappings]);

  // Remove mapping
  const handleRemoveMapping = useCallback((targetField: string) => {
    const newMappings = mappings.filter(m => m.targetField !== targetField);
    updateMappings(newMappings);
  }, [mappings, updateMappings]);

  // Update mapping
  const handleUpdateMapping = useCallback((updatedMapping: ColumnMapping) => {
    const newMappings = mappings.map(m => 
      m.targetField === updatedMapping.targetField ? updatedMapping : m
    );
    updateMappings(newMappings);
  }, [mappings, updateMappings]);

  // Generate auto-mapping suggestions
  const generateAutoMappings = useCallback(async () => {
    setIsAutoMapping(true);
    
    // Simulate API call for auto-mapping
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const suggestions: ColumnMapping[] = [];
    
    // Simple name-based matching algorithm
    targetFields.forEach(targetField => {
      const bestMatch = sourceColumns.find(sourceColumn => {
        const sourceName = sourceColumn.name.toLowerCase();
        const targetName = targetField.name.toLowerCase();
        
        // Exact match
        if (sourceName === targetName) return true;
        
        // Contains match
        if (sourceName.includes(targetName) || targetName.includes(sourceName)) return true;
        
        // Check aliases
        if (targetField.aliases) {
          return targetField.aliases.some(alias => 
            sourceName.includes(alias.toLowerCase()) || alias.toLowerCase().includes(sourceName)
          );
        }
        
        return false;
      });
      
      if (bestMatch) {
        const confidence = bestMatch.name.toLowerCase() === targetField.name.toLowerCase() ? 'high' : 'medium';
        const score = confidence === 'high' ? 95 : 75;
        
        suggestions.push({
          sourceColumn: bestMatch.name,
          targetField: targetField.name,
          dataType: targetField.dataType,
          confidence,
          score,
          isRequired: targetField.required,
          isPrimaryKey: targetField.primaryKey
        });
      }
    });
    
    setSuggestedMappings(suggestions);
    setAutoMappingModalVisible(true);
    setIsAutoMapping(false);
  }, [sourceColumns, targetFields]);

  // Apply suggested mappings
  const applySuggestedMappings = useCallback((selectedMappings: ColumnMapping[]) => {
    updateMappings(selectedMappings);
    setAutoMappingModalVisible(false);
  }, [updateMappings]);

  // Clear all mappings
  const clearAllMappings = useCallback(() => {
    updateMappings([]);
  }, [updateMappings]);

  // Preview column data
  const handlePreviewColumn = useCallback((column: SourceColumn) => {
    setPreviewColumn(column);
    setPreviewModalVisible(true);
  }, []);

  // Calculate mapping progress
  const mappingProgress = useMemo(() => {
    const requiredFields = targetFields.filter(f => f.required).length;
    const mappedRequiredFields = mappings.filter(m => m.isRequired).length;
    const totalFields = targetFields.length;
    const totalMappedFields = mappings.length;
    
    return {
      required: requiredFields > 0 ? (mappedRequiredFields / requiredFields) * 100 : 100,
      total: totalFields > 0 ? (totalMappedFields / totalFields) * 100 : 0,
      requiredCount: mappedRequiredFields,
      requiredTotal: requiredFields,
      totalCount: totalMappedFields,
      totalTotal: totalFields
    };
  }, [mappings, targetFields]);

  // Initialize validation on mount
  useEffect(() => {
    validateMappings(mappings);
  }, [validateMappings, mappings]);

  return (
    <DndProvider backend={HTML5Backend}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Title level={3}>Column Mapping</Title>
            <Space>
              {showAutoMapping && (
                <Button
                  type="primary"
                  icon={<MagicWandOutlined />}
                  onClick={generateAutoMappings}
                  loading={isAutoMapping}
                >
                  Auto Map
                </Button>
              )}
              <Button
                icon={<ClearOutlined />}
                onClick={clearAllMappings}
                disabled={mappings.length === 0}
              >
                Clear All
              </Button>
            </Space>
          </div>
          
          {/* Progress */}
          <div style={{ marginTop: '16px' }}>
            <Row gutter={16}>
              <Col span={12}>
                <div>
                  <Text type="secondary">Required Fields</Text>
                  <Progress
                    percent={Math.round(mappingProgress.required)}
                    status={mappingProgress.required === 100 ? 'success' : 'active'}
                    format={() => `${mappingProgress.requiredCount}/${mappingProgress.requiredTotal}`}
                  />
                </div>
              </Col>
              <Col span={12}>
                <div>
                  <Text type="secondary">Total Fields</Text>
                  <Progress
                    percent={Math.round(mappingProgress.total)}
                    format={() => `${mappingProgress.totalCount}/${mappingProgress.totalTotal}`}
                  />
                </div>
              </Col>
            </Row>
          </div>
        </div>

        {/* Validation Errors */}
        {validationErrors.length > 0 && (
          <Alert
            type="error"
            message="Mapping Validation Errors"
            description={
              <List
                size="small"
                dataSource={validationErrors}
                renderItem={(error) => (
                  <List.Item>
                    <ExclamationCircleOutlined style={{ color: '#ff4d4f', marginRight: '8px' }} />
                    {error.message}
                  </List.Item>
                )}
              />
            }
            style={{ marginBottom: '24px' }}
          />
        )}

        {/* Mapping Interface */}
        <Row gutter={24}>
          {/* Source Columns */}
          <Col span={8}>
            <Card title="Source Columns" size="small">
              <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                {sourceColumns.map((column) => (
                  <DraggableSourceColumn
                    key={column.name}
                    column={column}
                    onPreview={handlePreviewColumn}
                  />
                ))}
              </div>
            </Card>
          </Col>

          {/* Target Fields */}
          <Col span={16}>
            <Card title="Target Fields" size="small">
              <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                {targetFields.map((field) => {
                  const mapping = mappings.find(m => m.targetField === field.name);
                  return (
                    <DroppableTargetField
                      key={field.name}
                      field={field}
                      mapping={mapping}
                      onDrop={handleDrop}
                      onRemoveMapping={handleRemoveMapping}
                      onUpdateMapping={handleUpdateMapping}
                    />
                  );
                })}
              </div>
            </Card>
          </Col>
        </Row>

        {/* Column Preview Modal */}
        <Modal
          title={`Column Preview: ${previewColumn?.name}`}
          open={previewModalVisible}
          onCancel={() => setPreviewModalVisible(false)}
          footer={null}
          width={600}
        >
          {previewColumn && (
            <div>
              <Row gutter={16} style={{ marginBottom: '16px' }}>
                <Col span={8}>
                  <Tooltip title="Detected data type">
                    <Tag color={DATA_TYPES.find(t => t.value === previewColumn.dataType)?.color}>
                      {previewColumn.dataType}
                    </Tag>
                  </Tooltip>
                </Col>
                <Col span={8}>
                  <Text type="secondary">
                    {previewColumn.uniqueCount} unique values
                  </Text>
                </Col>
                <Col span={8}>
                  <Text type="secondary">
                    {previewColumn.nullCount} null values
                  </Text>
                </Col>
              </Row>
              
              <Title level={5}>Sample Values</Title>
              <List
                size="small"
                dataSource={previewColumn.sampleValues.slice(0, 10)}
                renderItem={(value, index) => (
                  <List.Item>
                    <Text code>{value !== null && value !== undefined ? String(value) : '<null>'}</Text>
                  </List.Item>
                )}
              />
            </div>
          )}
        </Modal>

        {/* Auto Mapping Modal */}
        <Modal
          title="Auto-Mapping Suggestions"
          open={autoMappingModalVisible}
          onCancel={() => setAutoMappingModalVisible(false)}
          onOk={() => applySuggestedMappings(suggestedMappings)}
          okText="Apply All Suggestions"
          width={800}
        >
          <div>
            <Alert
              type="info"
              message={`Found ${suggestedMappings.length} mapping suggestions`}
              style={{ marginBottom: '16px' }}
            />
            
            <List
              dataSource={suggestedMappings}
              renderItem={(suggestion) => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <div>
                        <Text strong>{suggestion.sourceColumn}</Text>
                        <Text type="secondary"> → </Text>
                        <Text strong>{suggestion.targetField}</Text>
                        <Badge 
                          status={suggestion.confidence === 'high' ? 'success' : 'warning'}
                          text={`${suggestion.confidence} confidence (${Math.round(suggestion.score)}%)`}
                          style={{ marginLeft: '8px' }}
                        />
                      </div>
                    }
                    description={
                      <div>
                        <Tag color={DATA_TYPES.find(t => t.value === suggestion.dataType)?.color}>
                          {suggestion.dataType}
                        </Tag>
                        {suggestion.isRequired && <Tag color="red">Required</Tag>}
                        {suggestion.isPrimaryKey && <Tag color="gold">Primary Key</Tag>}
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </div>
        </Modal>
      </div>
    </DndProvider>
  );
};

export default ColumnMapper;