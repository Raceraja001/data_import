# Learning Documentation

This directory contains comprehensive educational materials to help developers understand every aspect of the Dynamic Reporting System codebase.

## Structure

### Getting Started
- [Project Overview](./01-project-overview.md) - High-level system architecture and design principles
- [Development Setup](./02-development-setup.md) - Step-by-step guide to set up the development environment
- [Architecture Patterns](./03-architecture-patterns.md) - Understanding microservices, CQRS, and event-driven design

### Phase 1: ETL Data Import Tool
- [ETL Service Architecture](./phase1/01-etl-service-architecture.md) - Detailed breakdown of the ETL service design
- [File Processing Engine](./phase1/02-file-processing-engine.md) - How Excel files are parsed and processed
- [Column Mapping System](./phase1/03-column-mapping-system.md) - Interactive column mapping implementation
- [Data Import Pipeline](./phase1/04-data-import-pipeline.md) - Batch processing and progress tracking
- [Error Handling Strategy](./phase1/05-error-handling-strategy.md) - Comprehensive error management
- [Testing Approach](./phase1/06-testing-approach.md) - Unit, integration, and E2E testing

### Frontend Development
- [React Architecture](./frontend/01-react-architecture.md) - Component structure and state management
- [UI Component Library](./frontend/02-ui-component-library.md) - Reusable components and design system
- [Real-time Communication](./frontend/03-real-time-communication.md) - WebSocket integration and live updates
- [Form Management](./frontend/04-form-management.md) - Dynamic forms and validation

### Backend Development
- [FastAPI Service Structure](./backend/01-fastapi-service-structure.md) - Service organization and patterns
- [Database Design](./backend/02-database-design.md) - Schema design and relationships
- [API Design Principles](./backend/03-api-design-principles.md) - RESTful API best practices
- [Event-Driven Communication](./backend/04-event-driven-communication.md) - Kafka integration and event patterns

### Infrastructure
- [Docker Configuration](./infrastructure/01-docker-configuration.md) - Container setup and orchestration
- [Database Setup](./infrastructure/02-database-setup.md) - PostgreSQL, Redis, and MongoDB configuration
- [Monitoring Stack](./infrastructure/03-monitoring-stack.md) - Prometheus, Grafana, and logging
- [Deployment Strategies](./infrastructure/04-deployment-strategies.md) - CI/CD and production deployment

### Advanced Topics
- [Security Implementation](./advanced/01-security-implementation.md) - Authentication, authorization, and data protection
- [Performance Optimization](./advanced/02-performance-optimization.md) - Caching, indexing, and scaling strategies
- [Error Recovery Patterns](./advanced/03-error-recovery-patterns.md) - Circuit breakers, retries, and resilience
- [Code Quality Standards](./advanced/04-code-quality-standards.md) - Linting, formatting, and best practices

## Learning Path

### For New Developers
1. Start with [Project Overview](./01-project-overview.md)
2. Follow [Development Setup](./02-development-setup.md)
3. Understand [Architecture Patterns](./03-architecture-patterns.md)
4. Dive into Phase 1 ETL implementation
5. Explore frontend and backend specifics

### For Experienced Developers
1. Review [Architecture Patterns](./03-architecture-patterns.md)
2. Focus on specific service implementations
3. Study advanced topics and patterns
4. Contribute to documentation improvements

## Documentation Standards

Each learning document should include:
- **Purpose**: What this document teaches
- **Prerequisites**: What you should know first
- **Key Concepts**: Main ideas covered
- **Code Examples**: Practical implementations
- **Common Pitfalls**: What to avoid
- **Further Reading**: Related topics and resources

## Contributing

When adding new features or services:
1. Create corresponding learning documentation
2. Include code examples and explanations
3. Update this README with new sections
4. Link related documents together

## Questions and Feedback

If you have questions about any topic or suggestions for improvement:
1. Create an issue with the `documentation` label
2. Propose changes via pull request
3. Discuss in team meetings or code reviews

Remember: The goal is to make the codebase understandable to any developer, regardless of their experience level with our specific technologies and patterns.