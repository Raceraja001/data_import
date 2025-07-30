# Contributing to Dynamic Reporting System

Thank you for your interest in contributing to the Dynamic Reporting System! This document provides guidelines and information for contributors.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Testing Requirements](#testing-requirements)
- [Documentation Standards](#documentation-standards)
- [Pull Request Process](#pull-request-process)
- [Issue Reporting](#issue-reporting)

## Code of Conduct

This project adheres to a code of conduct that promotes a welcoming and inclusive environment. By participating, you agree to uphold these standards:

- Be respectful and inclusive
- Focus on constructive feedback
- Help others learn and grow
- Maintain professionalism in all interactions

## Getting Started

### Prerequisites

- Node.js 18+ and npm 9+
- Python 3.11+
- Docker and Docker Compose
- Git with conventional commit setup

### Development Setup

1. Fork and clone the repository
```bash
git clone https://github.com/your-username/dynamic-reporting-system.git
cd dynamic-reporting-system
```

2. Install dependencies
```bash
npm install
npm run install:all
```

3. Start development environment
```bash
docker-compose up -d
npm run dev
```

4. Verify setup
```bash
npm run test
npm run lint
```

## Development Workflow

### Branch Strategy

- `main` - Production-ready code
- `develop` - Integration branch for features
- `feature/*` - New features and enhancements
- `bugfix/*` - Bug fixes
- `hotfix/*` - Critical production fixes

### Commit Convention

We use [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

Types:
- `feat` - New features
- `fix` - Bug fixes
- `docs` - Documentation changes
- `style` - Code style changes (formatting, etc.)
- `refactor` - Code refactoring
- `test` - Adding or updating tests
- `chore` - Maintenance tasks

Examples:
```
feat(etl): add Excel file validation
fix(api): resolve authentication timeout issue
docs(readme): update installation instructions
```

### Feature Development Process

1. Create feature branch from `develop`
```bash
git checkout develop
git pull origin develop
git checkout -b feature/your-feature-name
```

2. Implement your changes following coding standards
3. Write comprehensive tests
4. Update documentation
5. Commit changes using conventional commits
6. Push branch and create pull request

## Coding Standards

### TypeScript/JavaScript

- Use TypeScript for all new code
- Follow ESLint and Prettier configurations
- Use meaningful variable and function names
- Add JSDoc comments for public APIs
- Prefer functional programming patterns
- Use async/await over Promises

Example:
```typescript
/**
 * Validates Excel file format and size
 * @param file - The uploaded file to validate
 * @returns Promise resolving to validation result
 */
export async function validateExcelFile(
  file: File
): Promise<ValidationResult> {
  // Implementation
}
```

### Python

- Follow PEP 8 style guidelines
- Use type hints for all functions
- Add docstrings for classes and functions
- Use meaningful variable names
- Prefer composition over inheritance
- Handle errors explicitly

Example:
```python
from typing import Optional, List
from pydantic import BaseModel

class ImportSession(BaseModel):
    """Represents an Excel import session."""
    
    id: str
    user_id: str
    file_name: str
    status: ImportStatus
    
    def can_start_import(self) -> bool:
        """Check if the session is ready for import."""
        return self.status == ImportStatus.MAPPED
```

### Database

- Use descriptive table and column names
- Include proper constraints and indexes
- Add comments for complex logic
- Use UUID for primary keys
- Include audit fields (created_at, updated_at)

### API Design

- Follow RESTful conventions
- Use consistent naming patterns
- Include proper HTTP status codes
- Provide comprehensive error messages
- Version APIs appropriately

## Testing Requirements

### Test Coverage

- Minimum 80% code coverage for all services
- 100% coverage for critical business logic
- Test both happy path and error scenarios

### Test Types

#### Unit Tests
- Test individual functions and classes
- Mock external dependencies
- Fast execution (< 1 second per test)

```typescript
describe('FileValidator', () => {
  it('should reject files larger than max size', async () => {
    const largeFile = createMockFile({ size: 100 * 1024 * 1024 });
    const result = await validateFile(largeFile);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('File too large');
  });
});
```

#### Integration Tests
- Test service interactions
- Use test databases and containers
- Verify API contracts

```python
def test_import_session_creation(test_client, test_db):
    """Test creating a new import session."""
    response = test_client.post(
        "/api/v1/etl/sessions",
        files={"file": ("test.xlsx", excel_content, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
    )
    assert response.status_code == 201
    assert "sessionId" in response.json()
```

#### End-to-End Tests
- Test complete user workflows
- Use Cypress for frontend testing
- Verify cross-service functionality

### Test Organization

```
tests/
├── unit/           # Unit tests
├── integration/    # Integration tests
├── e2e/           # End-to-end tests
├── fixtures/      # Test data and mocks
└── utils/         # Test utilities
```

## Documentation Standards

### Code Documentation

- Add JSDoc/docstring comments for all public APIs
- Include parameter types and return values
- Provide usage examples for complex functions
- Document error conditions and exceptions

### Learning Documentation

When adding new features:

1. Create corresponding learning documentation in `docs/learning/`
2. Explain the problem being solved
3. Describe the implementation approach
4. Include code examples and diagrams
5. Document common pitfalls and solutions

### AI Context Documentation

Update AI context files when:

1. Adding new architectural patterns
2. Creating reusable components
3. Implementing new service types
4. Establishing new conventions

## Pull Request Process

### Before Submitting

1. Ensure all tests pass
```bash
npm run test
npm run test:integration
npm run test:e2e
```

2. Verify code quality
```bash
npm run lint
npm run format
```

3. Update documentation
4. Add changelog entry if applicable

### PR Requirements

- Clear, descriptive title
- Detailed description of changes
- Link to related issues
- Screenshots for UI changes
- Test coverage report
- Documentation updates

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] E2E tests added/updated
- [ ] Manual testing completed

## Documentation
- [ ] Code comments updated
- [ ] Learning documentation updated
- [ ] AI context updated
- [ ] API documentation updated

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Tests pass locally
- [ ] Documentation updated
```

### Review Process

1. Automated checks must pass
2. At least one code review required
3. Documentation review for significant changes
4. Architecture review for major features

## Issue Reporting

### Bug Reports

Include:
- Clear description of the issue
- Steps to reproduce
- Expected vs actual behavior
- Environment details
- Screenshots/logs if applicable

### Feature Requests

Include:
- Problem statement
- Proposed solution
- Use cases and benefits
- Implementation considerations

### Issue Labels

- `bug` - Something isn't working
- `enhancement` - New feature or improvement
- `documentation` - Documentation improvements
- `good first issue` - Good for newcomers
- `help wanted` - Extra attention needed
- `priority:high` - High priority items

## Development Environment

### IDE Configuration

Recommended VS Code extensions:
- TypeScript and JavaScript Language Features
- Python
- ESLint
- Prettier
- Docker
- GitLens

### Environment Variables

Create `.env.local` file:
```
DATABASE_URL=postgresql://drs_user:drs_password@localhost:5432/dynamic_reporting_system
REDIS_URL=redis://localhost:6379
KAFKA_BROKERS=localhost:9092
JWT_SECRET=your-jwt-secret
```

### Debugging

- Use VS Code debugger for TypeScript/JavaScript
- Use Python debugger for backend services
- Enable detailed logging in development
- Use browser dev tools for frontend debugging

## Release Process

### Version Numbering

We follow [Semantic Versioning](https://semver.org/):
- MAJOR.MINOR.PATCH
- Breaking changes increment MAJOR
- New features increment MINOR
- Bug fixes increment PATCH

### Release Checklist

1. Update version numbers
2. Update CHANGELOG.md
3. Create release branch
4. Run full test suite
5. Deploy to staging
6. Perform manual testing
7. Create release tag
8. Deploy to production
9. Monitor for issues

## Getting Help

- Check existing documentation first
- Search existing issues and discussions
- Ask questions in team chat
- Create detailed issue for complex problems
- Participate in code reviews and discussions

## Recognition

Contributors are recognized through:
- Git commit history
- CONTRIBUTORS.md file
- Release notes mentions
- Team acknowledgments

Thank you for contributing to the Dynamic Reporting System!