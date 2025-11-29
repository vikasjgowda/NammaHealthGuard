# NammaHealthGuard Testing Suite

## Overview
Comprehensive testing suite for the NammaHealthGuard AI-powered malaria surveillance system.

## Test Categories

### 1. API Testing
- **Endpoint Response Testing**: Verify all API endpoints return correct status codes
- **Data Validation**: Ensure API responses contain expected data structures
- **Error Handling**: Test error scenarios and appropriate error responses
- **Authentication**: Verify API security and CORS configuration

### 2. Frontend Testing
- **Component Rendering**: Test React components render correctly
- **User Interactions**: Verify click handlers, form submissions, and navigation
- **Responsive Design**: Test across different screen sizes
- **Data Visualization**: Verify charts and maps display correctly

### 3. ML Model Testing
- **Prediction Accuracy**: Validate model predictions against known test data
- **Feature Engineering**: Test feature preprocessing and transformation
- **Model Loading**: Ensure models load correctly and handle errors
- **Performance**: Test inference speed and memory usage

### 4. Integration Testing
- **End-to-End Flow**: Test complete user journeys from frontend to ML predictions
- **Data Pipeline**: Verify data flows correctly through all system components
- **Real-time Updates**: Test live data refresh and WebSocket connections

### 5. Performance Testing
- **Load Testing**: Test system performance under concurrent users
- **API Response Times**: Measure and optimize endpoint latency
- **Memory Usage**: Monitor resource consumption
- **Scalability**: Test with larger datasets and user loads

## Running Tests

### Prerequisites
```bash
# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install

# Install testing dependencies
cd ../tests && npm install
```

### Test Execution
```bash
# Run all tests
npm test

# Run specific test suites
npm run test:api
npm run test:frontend
npm run test:ml
npm run test:integration

# Run performance tests
npm run test:performance

# Generate coverage report
npm run test:coverage
```

## Test Structure

```
tests/
├── api/                 # API endpoint tests
│   ├── predictions.test.js
│   ├── weather.test.js
│   ├── wards.test.js
│   └── hospital-admissions.test.js
├── frontend/           # React component tests
│   ├── components/
│   ├── pages/
│   └── integration/
├── ml/                 # ML model tests
│   ├── prediction-accuracy.test.js
│   ├── feature-engineering.test.js
│   └── model-loading.test.js
├── integration/        # End-to-end tests
│   ├── user-journeys.test.js
│   └── data-flow.test.js
├── performance/        # Performance tests
│   ├── load-testing.js
│   └── latency-tests.js
└── utils/              # Test utilities
    ├── test-helpers.js
    └── mock-data.js
```

## Test Data

### Mock Data Sources
- **Weather Data**: Simulated weather API responses
- **Geospatial Data**: Bengaluru ward boundaries and metadata
- **Historical Cases**: Synthetic malaria case data
- **ML Features**: Preprocessed feature vectors for testing

### Test Environments
- **Development**: Local testing with mock data
- **Staging**: Cloud deployment with real data
- **Production**: Live system with monitoring

## Quality Assurance Checklist

### Functional Testing
- [ ] All API endpoints respond correctly
- [ ] Frontend renders without errors
- [ ] ML predictions are accurate
- [ ] Data visualizations display properly
- [ ] User interactions work as expected

### Performance Testing
- [ ] API response time < 500ms
- [ ] Frontend load time < 3 seconds
- [ ] ML inference time < 100ms
- [ ] Memory usage within limits

### Security Testing
- [ ] Input validation prevents injection attacks
- [ ] CORS configuration is secure
- [ ] Error messages don't leak sensitive data
- [ ] API rate limiting is enforced

### Usability Testing
- [ ] Interface is intuitive for public health workers
- [ ] Mobile responsiveness works correctly
- [ ] Accessibility standards are met
- [ ] Error states provide helpful guidance

### Compatibility Testing
- [ ] Works across modern browsers (Chrome, Firefox, Safari, Edge)
- [ ] Responsive design tested on various screen sizes
- [ ] API compatible with different client libraries

## Continuous Integration

### Automated Testing Pipeline
1. **Code Quality**: ESLint, Prettier, and TypeScript checking
2. **Unit Tests**: Component and API testing
3. **Integration Tests**: End-to-end user journey testing
4. **Performance Tests**: Load and latency testing
5. **Security Scans**: Automated vulnerability detection

### Deployment Gates
- All tests must pass before deployment
- Code coverage must be > 80%
- Performance benchmarks must be met
- Security scans must pass

## Monitoring & Alerting

### Test Metrics
- Test success rates and failure patterns
- Performance regression detection
- Memory leak monitoring
- API error rate tracking

### Alerting Rules
- Test failures trigger immediate alerts
- Performance degradation warnings
- Security vulnerability notifications
- System health monitoring

## Contributing

### Adding New Tests
1. Create test file in appropriate directory
2. Follow existing naming conventions
3. Include comprehensive test cases
4. Add performance benchmarks where applicable
5. Update documentation

### Test Best Practices
- Write descriptive test names
- Use appropriate assertion libraries
- Mock external dependencies
- Test both success and error scenarios
- Include performance assertions

## Troubleshooting

### Common Issues
- **API Connection Errors**: Check backend server status and CORS configuration
- **ML Model Failures**: Verify model files exist and are properly loaded
- **Frontend Rendering Issues**: Check React component dependencies and state management
- **Performance Problems**: Monitor resource usage and optimize queries

### Debug Tools
- Browser DevTools for frontend debugging
- Postman/Insomnia for API testing
- Jest debug mode for test troubleshooting
- Performance monitoring tools (Lighthouse, WebPageTest)

## Contact

For testing-related issues or questions:
- **Technical Lead**: keerthankacharya@gmail.com
- **QA Team**: qa@nammahealthguard.org
- **Documentation**: https://docs.nammahealthguard.org/testing
