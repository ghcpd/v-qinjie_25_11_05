#!/bin/bash

#############################################################################
# SECURITY AUDIT AUTOMATION SCRIPT
# Automated security scanning, testing, and reporting for Node.js/Express apps
# 
# Usage: ./run_security_audit.sh [options]
# Options:
#   --full         Run comprehensive security audit
#   --quick        Run quick security checks only
#   --report       Generate HTML security report
#   --fix          Attempt to fix detected vulnerabilities
#   --help         Show this help message
#
#############################################################################

set -e

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
AUDIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPORT_DIR="${AUDIT_DIR}/security_reports"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
REPORT_FILE="${REPORT_DIR}/security_audit_${TIMESTAMP}.json"
HTML_REPORT="${REPORT_DIR}/security_audit_${TIMESTAMP}.html"

# Initialize report directory
mkdir -p "${REPORT_DIR}"

#############################################################################
# UTILITY FUNCTIONS
#############################################################################

print_header() {
  echo -e "\n${BLUE}========================================${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}========================================${NC}\n"
}

print_success() {
  echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
  echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
  echo -e "${RED}✗ $1${NC}"
}

#############################################################################
# SECURITY AUDIT FUNCTIONS
#############################################################################

# 1. Check for hardcoded secrets
audit_hardcoded_secrets() {
  print_header "AUDIT 1: Checking for Hardcoded Secrets"
  
  local findings=0
  
  # Patterns to detect
  local patterns=(
    "api[_-]?key\s*=\s*['\"]"
    "password\s*=\s*['\"]"
    "secret\s*=\s*['\"]"
    "sk_live_"
    "pk_live_"
    "BEGIN RSA PRIVATE KEY"
    "BEGIN PRIVATE KEY"
  )
  
  for pattern in "${patterns[@]}"; do
    if grep -r -i "$pattern" . --include="*.js" --include="*.json" --include="*.ts" 2>/dev/null | grep -v node_modules | grep -v ".git"; then
      ((findings++))
      print_error "Found potential hardcoded secret: $pattern"
    fi
  done
  
  if [ $findings -eq 0 ]; then
    print_success "No hardcoded secrets detected"
  else
    print_warning "Found $findings potential hardcoded secrets"
  fi
  
  echo "findings: $findings" >> "${REPORT_FILE}"
}

# 2. Check for XSS vulnerabilities
audit_xss_vulnerabilities() {
  print_header "AUDIT 2: Checking for XSS Vulnerabilities"
  
  local findings=0
  
  # Dangerous patterns
  local patterns=(
    "innerHTML\s*="
    "eval\("
    "Function("
  )
  
  for pattern in "${patterns[@]}"; do
    if grep -r "$pattern" . --include="*.js" --include="*.jsx" --include="*.ts" --include="*.tsx" 2>/dev/null | grep -v node_modules | grep -v ".git" | grep -v "secure"; then
      ((findings++))
      print_error "Found potential XSS vulnerability: $pattern"
    fi
  done
  
  if [ $findings -eq 0 ]; then
    print_success "No obvious XSS vulnerabilities detected"
  else
    print_warning "Found $findings potential XSS vulnerabilities"
  fi
}

# 3. Check for SQL injection vulnerabilities
audit_sql_injection() {
  print_header "AUDIT 3: Checking for SQL Injection Vulnerabilities"
  
  local findings=0
  
  # Patterns indicating potential SQL injection
  if grep -r "db\.query\|query(" . --include="*.js" --include="*.ts" 2>/dev/null | grep -v node_modules | grep "\`.*\${" | grep -v "?" | grep -v "execute"; then
    ((findings++))
    print_error "Found potential SQL injection (string interpolation in queries)"
  fi
  
  if [ $findings -eq 0 ]; then
    print_success "No obvious SQL injection patterns detected"
  else
    print_warning "Found $findings potential SQL injection vulnerabilities"
  fi
}

# 4. Check dependencies for vulnerabilities
audit_dependencies() {
  print_header "AUDIT 4: Checking Dependencies for Known Vulnerabilities"
  
  if ! command -v npm &> /dev/null; then
    print_warning "npm not found, skipping dependency audit"
    return
  fi
  
  if [ -f "package.json" ]; then
    print_success "Running npm audit..."
    
    # Run npm audit and capture results
    if npm audit --audit-level=moderate 2>/dev/null; then
      print_success "Dependency audit passed"
    else
      print_warning "Vulnerabilities found in dependencies"
      npm audit
    fi
  else
    print_warning "package.json not found, skipping dependency audit"
  fi
}

# 5. Check for insecure HTTP headers
audit_security_headers() {
  print_header "AUDIT 5: Checking Security Headers Configuration"
  
  if grep -r "helmet\|setHeader" . --include="*.js" --include="*.ts" 2>/dev/null | grep -v node_modules > /dev/null; then
    print_success "Security headers configuration found"
  else
    print_warning "Security headers (Helmet) not configured"
  fi
  
  # Check for specific headers
  local headers=(
    "Content-Security-Policy"
    "X-Content-Type-Options"
    "X-Frame-Options"
    "Strict-Transport-Security"
  )
  
  for header in "${headers[@]}"; do
    if grep -r "$header" . --include="*.js" --include="*.ts" 2>/dev/null | grep -v node_modules > /dev/null; then
      print_success "Found $header configuration"
    else
      print_warning "Missing $header configuration"
    fi
  done
}

# 6. Check for CORS misconfiguration
audit_cors() {
  print_header "AUDIT 6: Checking CORS Configuration"
  
  if grep -r "cors\|origin" . --include="*.js" --include="*.ts" 2>/dev/null | grep -v node_modules > /dev/null; then
    if grep -r "origin:\s*\*\|\"\\*\"" . --include="*.js" --include="*.ts" 2>/dev/null | grep -v node_modules > /dev/null; then
      print_error "CORS configured with wildcard (*) - potential security issue"
    else
      print_success "CORS configuration looks reasonable"
    fi
  else
    print_warning "No CORS configuration found"
  fi
}

# 7. Check for authentication/authorization
audit_authentication() {
  print_header "AUDIT 7: Checking Authentication Implementation"
  
  local auth_indicators=0
  
  if grep -r "jwt\|passport\|authenticate" . --include="*.js" --include="*.ts" 2>/dev/null | grep -v node_modules > /dev/null; then
    ((auth_indicators++))
    print_success "Authentication mechanism detected"
  else
    print_warning "No authentication mechanism detected"
  fi
  
  if grep -r "bcrypt\|hash\|crypto" . --include="*.js" --include="*.ts" 2>/dev/null | grep -v node_modules > /dev/null; then
    ((auth_indicators++))
    print_success "Password hashing mechanism detected"
  else
    print_warning "No password hashing detected"
  fi
}

# 8. Check for rate limiting
audit_rate_limiting() {
  print_header "AUDIT 8: Checking Rate Limiting"
  
  if grep -r "rate-limit\|rateLimit\|throttle" . --include="*.js" --include="*.ts" 2>/dev/null | grep -v node_modules > /dev/null; then
    print_success "Rate limiting configuration detected"
  else
    print_warning "No rate limiting detected"
  fi
}

# 9. Check for input validation
audit_input_validation() {
  print_header "AUDIT 9: Checking Input Validation"
  
  if grep -r "validator\|sanitize\|joi\|yup\|express-validator" . --include="*.js" --include="*.ts" 2>/dev/null | grep -v node_modules > /dev/null; then
    print_success "Input validation library detected"
  else
    print_warning "No input validation library detected"
  fi
}

# 10. Check for .env configuration
audit_env_configuration() {
  print_header "AUDIT 10: Checking Environment Configuration"
  
  if [ -f ".env.example" ]; then
    print_success ".env.example file found"
  else
    print_warning ".env.example not found"
  fi
  
  if [ -f ".gitignore" ]; then
    if grep -q "\.env" .gitignore; then
      print_success ".env is in .gitignore"
    else
      print_error ".env is NOT in .gitignore - potential secret exposure risk"
    fi
  else
    print_warning ".gitignore not found"
  fi
}

#############################################################################
# SECURITY TESTING
#############################################################################

run_security_tests() {
  print_header "Running Security Test Suite"
  
  if [ -f "test_security.js" ]; then
    if command -v npm &> /dev/null; then
      print_success "Running security tests with Jest..."
      npm test -- test_security.js --passWithNoTests 2>/dev/null || print_warning "Test execution had issues"
    else
      print_warning "npm not available, skipping tests"
    fi
  else
    print_warning "test_security.js not found"
  fi
}

#############################################################################
# STATIC CODE ANALYSIS
#############################################################################

run_static_analysis() {
  print_header "Running Static Code Analysis"
  
  # Check for ESLint
  if command -v eslint &> /dev/null; then
    print_success "Running ESLint security checks..."
    eslint . --ext .js,.ts 2>/dev/null || print_warning "ESLint found issues (review above)"
  else
    print_warning "ESLint not installed"
  fi
  
  # Check for SonarQube (if available)
  if command -v sonar-scanner &> /dev/null; then
    print_success "Running SonarQube analysis..."
    sonar-scanner 2>/dev/null || print_warning "SonarQube analysis skipped"
  fi
}

#############################################################################
# DEPENDENCY ANALYSIS
#############################################################################

run_dependency_analysis() {
  print_header "Analyzing Dependencies"
  
  if command -v npm &> /dev/null; then
    if [ -f "package.json" ]; then
      # Check for outdated packages
      print_success "Checking for outdated packages..."
      npm outdated --long 2>/dev/null || print_warning "No outdated packages found"
      
      # Run npm audit
      print_success "Running comprehensive npm audit..."
      npm audit 2>/dev/null || print_warning "Npm audit completed with warnings"
    fi
  fi
}

#############################################################################
# GENERATE REPORT
#############################################################################

generate_json_report() {
  print_header "Generating JSON Report"
  
  cat > "${REPORT_FILE}" << EOF
{
  "audit_metadata": {
    "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
    "hostname": "$(hostname)",
    "audit_directory": "${AUDIT_DIR}",
    "node_version": "$(node --version 2>/dev/null || echo 'N/A')",
    "npm_version": "$(npm --version 2>/dev/null || echo 'N/A'")"
  },
  "audits_performed": [
    "Hardcoded Secrets Scan",
    "XSS Vulnerability Detection",
    "SQL Injection Vulnerability Detection",
    "Dependency Vulnerability Check",
    "Security Headers Configuration",
    "CORS Configuration",
    "Authentication Implementation",
    "Rate Limiting Implementation",
    "Input Validation Implementation",
    "Environment Configuration"
  ],
  "recommendations": [
    "Implement all mitigations identified in the audit",
    "Run security tests before deployment",
    "Use npm audit to monitor dependencies",
    "Configure security headers with Helmet",
    "Implement rate limiting for API endpoints",
    "Use parameterized queries for database operations",
    "Sanitize user inputs to prevent XSS",
    "Store secrets in environment variables",
    "Enable HTTPS in production",
    "Perform regular security audits"
  ],
  "next_steps": [
    "Review vulnerability_report.json for detailed findings",
    "Implement fixes from secure_code_examples.js",
    "Run test_security.js to verify fixes",
    "Configure security_config.js in your application",
    "Update .env file with production values",
    "Deploy and monitor for security issues"
  ]
}
EOF
  
  print_success "Report saved to: ${REPORT_FILE}"
}

generate_html_report() {
  print_header "Generating HTML Report"
  
  cat > "${HTML_REPORT}" << 'EOF'
<!DOCTYPE html>
<html>
<head>
  <title>Security Audit Report</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; background-color: #f5f5f5; }
    .header { background-color: #333; color: white; padding: 20px; border-radius: 5px; }
    .section { background-color: white; padding: 20px; margin: 10px 0; border-radius: 5px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .success { color: green; }
    .warning { color: orange; }
    .error { color: red; }
    .critical { background-color: #ffe0e0; padding: 10px; border-left: 4px solid red; }
    .high { background-color: #fff4e0; padding: 10px; border-left: 4px solid orange; }
    .medium { background-color: #fffce0; padding: 10px; border-left: 4px solid yellow; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background-color: #f2f2f2; }
    code { background-color: #f4f4f4; padding: 2px 6px; border-radius: 3px; font-family: monospace; }
  </style>
</head>
<body>
  <div class="header">
    <h1>Security Audit Report</h1>
    <p>Generated: <span id="timestamp"></span></p>
  </div>

  <div class="section">
    <h2>Executive Summary</h2>
    <p>This report contains a comprehensive security audit of the application including vulnerability scanning, dependency analysis, and security configuration review.</p>
  </div>

  <div class="section">
    <h2>Critical Findings</h2>
    <p>Review the <code>vulnerability_report.json</code> file for detailed vulnerability information.</p>
  </div>

  <div class="section">
    <h2>Recommendations</h2>
    <ul>
      <li>Implement all security fixes from <code>secure_code_examples.js</code></li>
      <li>Apply <code>security_config.js</code> configuration to your Express application</li>
      <li>Run <code>test_security.js</code> to verify fixes</li>
      <li>Set up environment variables using <code>.env.example</code></li>
      <li>Enable security headers in production</li>
      <li>Implement rate limiting for API endpoints</li>
      <li>Configure CORS properly for your domain</li>
      <li>Use HTTPS in production</li>
    </ul>
  </div>

  <script>
    document.getElementById('timestamp').textContent = new Date().toLocaleString();
  </script>
</body>
</html>
EOF
  
  print_success "HTML report saved to: ${HTML_REPORT}"
}

#############################################################################
# MAIN EXECUTION
#############################################################################

main() {
  local audit_mode="full"
  
  # Parse arguments
  while [[ $# -gt 0 ]]; do
    case $1 in
      --quick) audit_mode="quick"; shift ;;
      --full) audit_mode="full"; shift ;;
      --report) audit_mode="report"; shift ;;
      --help) show_help; exit 0 ;;
      *) echo "Unknown option: $1"; show_help; exit 1 ;;
    esac
  done
  
  echo ""
  echo "╔════════════════════════════════════════╗"
  echo "║  SECURITY AUDIT AUTOMATION TOOL        ║"
  echo "║  Mode: $audit_mode"
  echo "╚════════════════════════════════════════╝"
  echo ""
  
  # Initialize report
  echo "{" > "${REPORT_FILE}"
  
  case $audit_mode in
    quick)
      audit_hardcoded_secrets
      audit_xss_vulnerabilities
      audit_sql_injection
      ;;
    full)
      audit_hardcoded_secrets
      audit_xss_vulnerabilities
      audit_sql_injection
      audit_dependencies
      audit_security_headers
      audit_cors
      audit_authentication
      audit_rate_limiting
      audit_input_validation
      audit_env_configuration
      run_security_tests
      run_static_analysis
      run_dependency_analysis
      ;;
    report)
      generate_json_report
      generate_html_report
      ;;
  esac
  
  # Finalize JSON report
  echo "}" >> "${REPORT_FILE}"
  
  # Generate final reports
  if [ "$audit_mode" != "report" ]; then
    generate_json_report
    generate_html_report
  fi
  
  print_header "AUDIT COMPLETE"
  echo -e "${GREEN}Reports generated:${NC}"
  echo "  - JSON: ${REPORT_FILE}"
  echo "  - HTML: ${HTML_REPORT}"
  echo ""
  echo -e "${YELLOW}Next Steps:${NC}"
  echo "  1. Review vulnerability_report.json"
  echo "  2. Implement fixes from secure_code_examples.js"
  echo "  3. Run: npm test -- test_security.js"
  echo "  4. Deploy with security_config.js enabled"
  echo ""
}

show_help() {
  cat << EOF
Usage: ./run_security_audit.sh [OPTIONS]

OPTIONS:
  --quick         Run quick security checks (hardcoded secrets, XSS, SQL injection)
  --full          Run comprehensive security audit (default)
  --report        Generate reports only
  --help          Show this help message

EXAMPLES:
  ./run_security_audit.sh
  ./run_security_audit.sh --quick
  ./run_security_audit.sh --full
  ./run_security_audit.sh --report

GENERATED ARTIFACTS:
  - vulnerability_report.json      Detailed vulnerability findings
  - secure_code_examples.js        Secure code implementations
  - test_security.js               Security test suite
  - security_config.js             Express security configuration
  - .env.example                   Environment variables template
  - security_reports/              Audit reports directory

EOF
}

# Execute main function
main "$@"
