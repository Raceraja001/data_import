/**
 * Column Mapping Page
 * 
 * Main page for column mapping functionality with integrated
 * mapping interface, validation, and auto-mapping capabilities.
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  Layout,
  Card,
  Steps,
  Button,
  Space,
  Typography,
  Alert,
  Divider,
  Row,
  Col,
  Statistic,
  Tag,
  List,
  Modal,
  message,
  Spin,
  Progress,
  Tooltip
} from 'antd';
import {
  TableOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  MagicWandOutlined,
  SaveOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';

import ColumnMapper from '../components/ColumnMapper';
import { useColumnMapping } from '../hooks/useColumnMapping';

const { Content } = Layout;
const { Title, Text, Paragraph } = Typography;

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

interface ColumnMappingPageProps {
  sessionId: string;
  sourceColumns: SourceColumn[];
  targetFields: TargetField[];
  onNext?: () => void;
  onBack?: () => void;
}

// Mock target fields for demonstration
const MOCK_TARGET_FIELDS: TargetField[] = [
  {
    name: 'id',
    dataType: 'integer',
    required: true,
    primaryKey: true,
    description: 'Unique identifier',
    aliases: ['ID', 'identifier', 'key']
  },
  {
    name: 'first_name',
    dataType: 'string',
    required: true,
    primaryKey: false,
    description: 'First name of the person',
    aliases: ['fname', 'given_name', 'forename']
  },
  {
    name: 'last_name',
    dataType: 'string',
    required: true,
    primaryKey: false,
    description: 'Last name of the person',
    aliases: ['lname', 'surname', 'family_name']
  },
  {
    name: 'email',
    dataType: 'email',
    required: true,
    primaryKey: false,
    description: 'Email address',
    aliases: ['email_address', 'e_mail', 'mail']
  },
  {
    name: 'phone',
    dataType: 'phone',
    required: false,
    primaryKey: false,
    description: 'Phone number',
    aliases: ['phone_number', 'telephone', 'mobile']
  },
  {
    name: 'birth_date',
    dataType: 'date',
    required: false,
    primaryKey: false,
    description: 'Date of birth',
    aliases: ['dob', 'birthday', 'date_of_birth']
  },
  {
    name: 'salary',
    dataType: 'decimal',
    required: false,
    primaryKey: false,
    description: 'Annual salary',
    aliases: ['annual_salary', 'income', 'wage']
  },
  {
    name: 'is_active',
    dataType: 'boolean',
    required: false,
    primaryKey: false,
    description: 'Whether the record is active',
    aliases: ['active', 'enabled', 'status']
  },
  {
    name: 'created_at',
    dataType: 'datetime',
    required: false,
    primaryKey: false,
    description: 'Record creation timestamp',
    aliases: ['created_date', 'date_created', 'timestamp']
  },
  {
    name: 'department',
    dataType: 'string',
    required: false,
    primaryKey: false,
    description: 'Department name',
    aliases: ['dept', 'division', 'team']
  }
];

const ColumnMappingPage: React.FC<ColumnMappingPageProps> = ({
  sessionId,
  sourceColumns: propSourceColumns,
  targetFields: propTargetFields,
  onNext,
  onBack
}) => {
  const [sourceColumns] = useState<SourceColumn[]>(propSourceColumns || []);
  const [targetFields] = useState<TargetField[]>(propTargetFields || MOCK_TARGET_FIELDS);
  const [helpModalVisible, setHelpModalVisible] = useState(false);
  const [autoMappingModalVisible, setAutoMappingModalVisible] = useState(false);
  const [autoMappingSuggestions, setAutoMappingSuggestions] = useState<any[]>([]);

  const {
    mappings,
    validationErrors,
    isValid,
    isLoading,
    error,
    setMappings,
    generateAutoMappings,
    applyAutoMappings,
    validateMappings,
    saveMappings,
    loadMappings
  } = useColumnMapping({
    sessionId,
    onMappingsChange: (newMappings) => {
      // Validate mappings whenever they change
      validateMappings(sourceColumns, targetFields);
    }
  });

  // Load existing mappings on mount
  useEffect(() => {
    if (sessionId) {
      loadMappings();
    }
  }, [sessionId, loadMappings]);

  // Handle auto-mapping
  const handleAutoMapping = useCallback(async () => {
    try {
      const suggestions = await generateAutoMappings(sourceColumns, targetFields);
      setAutoMappingSuggestions(suggestions);
      setAutoMappingModalVisible(true);
    } catch (error) {
      message.error('Failed to generate auto-mapping suggestions');
    }
  }, [generateAutoMappings, sourceColumns, targetFields]);

  // Apply auto-mapping suggestions
  const handleApplyAutoMappings = useCallback((selectedSuggestions: any[]) => {
    applyAutoMappings(selectedSuggestions);
    setAutoMappingModalVisible(false);
  }, [applyAutoMappings]);

  // Save and proceed
  const handleSaveAndNext = useCallback(async () => {
    if (!isValid) {
      message.error('Please fix validation errors before proceeding');
      return;
    }

    const saved = await saveMappings();
    if (saved && onNext) {
      onNext();
    }
  }, [isValid, saveMappings, onNext]);

  // Calculate mapping statistics
  const mappingStats = React.useMemo(() => {
    const totalFields = targetFields.length;
    const requiredFields = targetFields.filter(f => f.required).length;
    const mappedFields = mappings.length;
    const mappedRequiredFields = mappings.filter(m => m.isRequired).length;
    
    const highConfidenceMappings = mappings.filter(m => m.confidence === 'high').length;
    const mediumConfidenceMappings = mappings.filter(m => m.confidence === 'medium').length;
    const lowConfidenceMappings = mappings.filter(m => m.confidence === 'low').length;

    return {
      totalFields,
      requiredFields,
      mappedFields,
      mappedRequiredFields,
      completionPercentage: totalFields > 0 ? (mappedFields / totalFields) * 100 : 0,
      requiredCompletionPercentage: requiredFields > 0 ? (mappedRequiredFields / requiredFields) * 100 : 100,
      highConfidenceMappings,
      mediumConfidenceMappings,
      lowConfidenceMappings
    };
  }, [mappings, targetFields]);

  return (
    <Layout style={{ minHeight: '100vh', backgroundColor: '#f0f2f5' }}>
      <Content style={{ padding: '24px' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto' }}>
          {/* Header */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <Title level={2}>
                  <TableOutlined style={{ marginRight: '12px', color: '#1890ff' }} />
                  Column Mapping
                </Title>
                <Paragraph type="secondary">
                  Map your Excel columns to database fields and configure data transformations.
                </Paragraph>
              </div>
              
              <Space>
                <Button 
                  icon={<InfoCircleOutlined />} 
                  onClick={() => setHelpModalVisible(true)}
                >
                  Help
                </Button>
                <Button
                  type="primary"
                  icon={<MagicWandOutlined />}
                  onClick={handleAutoMapping}
                  loading={isLoading}
                >
                  Auto Map
                </Button>
              </Space>
            </div>
          </div>

          {/* Statistics Cards */}
          <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="Total Fields"
                  value={mappingStats.mappedFields}
                  suffix={`/ ${mappingStats.totalFields}`}
                  valueStyle={{ color: mappingStats.mappedFields === mappingStats.totalFields ? '#3f8600' : '#1890ff' }}
                />
                <Progress 
                  percent={Math.round(mappingStats.completionPercentage)} 
                  size="small" 
                  showInfo={false}
                  strokeColor={mappingStats.completionPercentage === 100 ? '#52c41a' : '#1890ff'}
                />
              </Card>
            </Col>
            
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="Required Fields"
                  value={mappingStats.mappedRequiredFields}
                  suffix={`/ ${mappingStats.requiredFields}`}
                  valueStyle={{ color: mappingStats.mappedRequiredFields === mappingStats.requiredFields ? '#3f8600' : '#cf1322' }}
                />
                <Progress 
                  percent={Math.round(mappingStats.requiredCompletionPercentage)} 
                  size="small" 
                  showInfo={false}
                  strokeColor={mappingStats.requiredCompletionPercentage === 100 ? '#52c41a' : '#ff4d4f'}
                />
              </Card>
            </Col>
            
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="High Confidence"
                  value={mappingStats.highConfidenceMappings}
                  valueStyle={{ color: '#3f8600' }}
                />
                <div style={{ fontSize: '12px', color: '#999' }}>
                  {mappingStats.mediumConfidenceMappings} medium, {mappingStats.lowConfidenceMappings} low
                </div>
              </Card>
            </Col>
            
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="Validation Errors"
                  value={validationErrors.length}
                  valueStyle={{ color: validationErrors.length === 0 ? '#3f8600' : '#cf1322' }}
                />
                <div style={{ fontSize: '12px', color: validationErrors.length === 0 ? '#52c41a' : '#ff4d4f' }}>
                  {validationErrors.length === 0 ? 'All valid' : 'Needs attention'}
                </div>
              </Card>
            </Col>
          </Row>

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
                      {error.column && <Tag style={{ marginLeft: '8px' }}>{error.column}</Tag>}
                      {error.field && <Tag style={{ marginLeft: '4px' }}>{error.field}</Tag>}
                    </List.Item>
                  )}
                />
              }
              style={{ marginBottom: '24px' }}
              showIcon
            />
          )}

          {/* Loading State */}
          {isLoading && (
            <Card style={{ marginBottom: '24px', textAlign: 'center' }}>
              <Spin size="large" />
              <div style={{ marginTop: '16px' }}>
                <Text>Processing mappings...</Text>
              </div>
            </Card>
          )}

          {/* Error State */}
          {error && (
            <Alert
              type="error"
              message="Error"
              description={error}
              style={{ marginBottom: '24px' }}
              showIcon
              closable
            />
          )}

          {/* Column Mapper */}
          <ColumnMapper
            sourceColumns={sourceColumns}
            targetFields={targetFields}
            initialMappings={mappings}
            onMappingsChange={setMappings}
            showAutoMapping={false} // We handle this at the page level
            showPreview={true}
          />

          {/* Navigation */}
          <Card style={{ marginTop: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={onBack}
                disabled={isLoading}
              >
                Back to Upload
              </Button>
              
              <Space>
                <Button
                  icon={<SaveOutlined />}
                  onClick={saveMappings}
                  loading={isLoading}
                  disabled={mappings.length === 0}
                >
                  Save Mappings
                </Button>
                
                <Button
                  type="primary"
                  icon={<ArrowRightOutlined />}
                  onClick={handleSaveAndNext}
                  loading={isLoading}
                  disabled={!isValid || mappings.length === 0}
                >
                  Save & Continue
                </Button>
              </Space>
            </div>
            
            {!isValid && (
              <div style={{ marginTop: '12px' }}>
                <Text type="secondary">
                  Please fix validation errors before proceeding to the next step.
                </Text>
              </div>
            )}
          </Card>

          {/* Auto-Mapping Modal */}
          <Modal
            title="Auto-Mapping Suggestions"
            open={autoMappingModalVisible}
            onCancel={() => setAutoMappingModalVisible(false)}
            onOk={() => handleApplyAutoMappings(autoMappingSuggestions)}
            okText={`Apply ${autoMappingSuggestions.length} Suggestions`}
            width={900}
            okButtonProps={{ disabled: autoMappingSuggestions.length === 0 }}
          >
            <div>
              {autoMappingSuggestions.length > 0 ? (
                <>
                  <Alert
                    type="info"
                    message={`Found ${autoMappingSuggestions.length} mapping suggestions`}
                    description="Review the suggestions below and click 'Apply' to use them."
                    style={{ marginBottom: '16px' }}
                    showIcon
                  />
                  
                  <List
                    dataSource={autoMappingSuggestions}
                    renderItem={(suggestion) => (
                      <List.Item>
                        <List.Item.Meta
                          title={
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <Text strong>{suggestion.sourceColumn}</Text>
                              <ArrowRightOutlined style={{ margin: '0 8px', color: '#999' }} />
                              <Text strong>{suggestion.targetField}</Text>
                              <Tag 
                                color={
                                  suggestion.confidence === 'high' ? 'green' :
                                  suggestion.confidence === 'medium' ? 'orange' : 'red'
                                }
                                style={{ marginLeft: '8px' }}
                              >
                                {suggestion.confidence} ({Math.round(suggestion.score)}%)
                              </Tag>
                            </div>
                          }
                          description={
                            <div>
                              <Tag color="blue">{suggestion.dataType}</Tag>
                              <Text type="secondary">{suggestion.reason}</Text>
                            </div>
                          }
                        />
                      </List.Item>
                    )}
                  />
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <ExclamationCircleOutlined style={{ fontSize: '48px', color: '#faad14', marginBottom: '16px' }} />
                  <Title level={4}>No Suggestions Found</Title>
                  <Paragraph type="secondary">
                    Unable to generate automatic mapping suggestions. 
                    Please map columns manually using drag and drop.
                  </Paragraph>
                </div>
              )}
            </div>
          </Modal>

          {/* Help Modal */}
          <Modal
            title="Column Mapping Help"
            open={helpModalVisible}
            onCancel={() => setHelpModalVisible(false)}
            footer={[
              <Button key="close" onClick={() => setHelpModalVisible(false)}>
                Close
              </Button>
            ]}
            width={700}
          >
            <div>
              <Title level={4}>How to Map Columns</Title>
              <List
                dataSource={[
                  'Drag source columns from the left panel to target fields on the right',
                  'Use the Auto Map button to generate intelligent mapping suggestions',
                  'Required fields must be mapped before you can proceed',
                  'Review data types and adjust if necessary',
                  'Preview source column data by clicking the eye icon'
                ]}
                renderItem={(item) => <List.Item>• {item}</List.Item>}
              />

              <Title level={4}>Data Type Compatibility</Title>
              <List
                dataSource={[
                  'String fields can accept any data type',
                  'Numeric types (integer/decimal) are compatible with each other',
                  'Date and datetime types are interchangeable',
                  'Email, phone, and URL types require string input with validation',
                  'Boolean fields accept true/false, yes/no, 1/0 values'
                ]}
                renderItem={(item) => <List.Item>• {item}</List.Item>}
              />

              <Title level={4}>Validation Rules</Title>
              <List
                dataSource={[
                  'All required fields must be mapped',
                  'Each target field can only be mapped once',
                  'Data types must be compatible',
                  'Primary key fields should be mapped to unique identifiers'
                ]}
                renderItem={(item) => <List.Item>• {item}</List.Item>}
              />
            </div>
          </Modal>
        </div>
      </Content>
    </Layout>
  );
};

export default ColumnMappingPage;