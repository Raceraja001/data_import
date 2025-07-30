# AI Context Documentation

This directory contains structured metadata and documentation designed for AI/LLM consumption to enable intelligent code generation and system understanding.

## Purpose

The AI context documentation serves to:
- Enable LLMs to understand system architecture and patterns
- Provide templates for generating new applications and features
- Document relationships between components and services
- Support dynamic CRUD generation and code scaffolding
- Maintain consistency across AI-generated code

## Structure

### System Architecture
- [System Overview](./system-overview.json) - High-level architecture metadata
- [Service Patterns](./service-patterns.json) - Common microservice patterns and templates
- [Database Schemas](./database-schemas.json) - Schema patterns and relationships
- [API Patterns](./api-patterns.json) - RESTful API design templates

### Code Generation Templates
- [Service Template](./templates/service-template.json) - Microservice generation template
- [CRUD Template](./templates/crud-template.json) - CRUD operation patterns
- [Component Template](./templates/component-template.json) - React component patterns
- [Database Template](./templates/database-template.json) - Database schema generation

### Pattern Library
- [Authentication Patterns](./patterns/authentication.json) - Auth implementation patterns
- [Error Handling Patterns](./patterns/error-handling.json) - Error management templates
- [Testing Patterns](./patterns/testing.json) - Test generation templates
- [Validation Patterns](./patterns/validation.json) - Data validation patterns

### Application Metadata
- [ETL Service](./applications/etl-service.json) - ETL service structure and patterns
- [Report Service](./applications/report-service.json) - Report builder patterns
- [User Service](./applications/user-service.json) - User management patterns
- [Project Service](./applications/project-service.json) - Project management patterns

## Usage Guidelines

### For AI Code Generation
1. Reference system-overview.json for architectural context
2. Use service-patterns.json for new service creation
3. Apply CRUD templates for database operations
4. Follow API patterns for consistent endpoint design

### For Dynamic Application Creation
1. Identify the application type (CRM, Inventory, etc.)
2. Use appropriate service template
3. Generate database schema from patterns
4. Create frontend components using templates
5. Apply consistent error handling and testing

### For Code Consistency
1. All generated code should follow established patterns
2. Use consistent naming conventions across services
3. Apply standard error handling and validation
4. Include comprehensive testing templates

## Metadata Format

All AI context files use structured JSON format with:
```json
{
  "metadata": {
    "version": "1.0",
    "type": "service|component|pattern|template",
    "description": "Human-readable description",
    "tags": ["relevant", "keywords"],
    "dependencies": ["list", "of", "dependencies"],
    "lastUpdated": "2024-01-01T00:00:00Z"
  },
  "structure": {
    // Detailed structure information
  },
  "patterns": {
    // Reusable patterns and templates
  },
  "examples": {
    // Code examples and usage patterns
  }
}
```

## Key Concepts for AI Understanding

### Service Architecture
- Each service is independently deployable
- Services communicate via events (Kafka)
- CQRS pattern separates read/write operations
- Shared database schemas for common entities

### Frontend Patterns
- React components with TypeScript
- Consistent prop interfaces and state management
- Reusable UI components from shared library
- Form validation and error handling patterns

### Backend Patterns
- FastAPI with dependency injection
- Repository pattern for data access
- Domain models with business logic
- Event sourcing for audit trails

### Database Patterns
- UUID primary keys for all entities
- Consistent timestamp fields (created_at, updated_at)
- JSONB for flexible metadata storage
- Proper indexing for performance

## Dynamic Generation Examples

### Creating a New Service (e.g., Inventory Service)
1. Use service-template.json as base structure
2. Apply inventory-specific domain models
3. Generate CRUD operations from templates
4. Create corresponding frontend components
5. Add event publishing/consuming patterns

### Adding New Entity (e.g., Product)
1. Use database-template.json for schema
2. Generate repository pattern from CRUD template
3. Create API endpoints using API patterns
4. Build frontend forms and lists
5. Add validation and error handling

## Maintenance

### Updating AI Context
1. When adding new patterns, update relevant JSON files
2. Include examples of successful implementations
3. Document any deviations from standard patterns
4. Update version numbers and timestamps

### Quality Assurance
1. Validate JSON structure and syntax
2. Ensure examples are current and working
3. Test AI-generated code against patterns
4. Review for consistency and completeness

## Integration with Development

### During Development
1. Update AI context when creating new patterns
2. Document successful implementations as examples
3. Refine templates based on real usage
4. Maintain consistency across all services

### For Future Development
1. Use AI context to generate new applications
2. Ensure consistency with established patterns
3. Leverage templates for rapid prototyping
4. Maintain architectural coherence

This AI context documentation enables intelligent code generation while maintaining the high-quality, consistent architecture of the Dynamic Reporting System.