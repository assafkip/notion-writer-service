#!/usr/bin/env node

/**
 * Setup Validation Script for Notion Writer Service
 * This script checks if everything is configured correctly before deployment
 */

const fs = require('fs');
const path = require('path');

console.log('🔧 Notion Writer Service - Setup Validation');
console.log('============================================');
console.log('');

let errors = [];
let warnings = [];
let success = [];

// Check package.json and dependencies
console.log('1. Checking package.json and dependencies...');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const requiredDeps = ['express', 'axios', 'zod', 'cors', 'helmet'];
  const requiredDevDeps = ['typescript', 'ts-node', '@types/express', '@types/cors', '@types/node'];
  
  for (const dep of requiredDeps) {
    if (!packageJson.dependencies || !packageJson.dependencies[dep]) {
      errors.push(`Missing required dependency: ${dep}`);
    } else {
      success.push(`✓ Dependency ${dep} found`);
    }
  }
  
  for (const dep of requiredDevDeps) {
    if (!packageJson.devDependencies || !packageJson.devDependencies[dep]) {
      warnings.push(`Missing dev dependency: ${dep}`);
    } else {
      success.push(`✓ Dev dependency ${dep} found`);
    }
  }
} catch (error) {
  errors.push('Cannot read package.json: ' + error.message);
}

// Check source files
console.log('2. Checking source files...');
const requiredFiles = [
  'src/server.ts',
  'src/notion.ts',
  'tsconfig.json',
  'openapi.yaml'
];

for (const file of requiredFiles) {
  if (fs.existsSync(file)) {
    success.push(`✓ Found ${file}`);
  } else {
    errors.push(`Missing required file: ${file}`);
  }
}

// Check TypeScript compilation
console.log('3. Checking TypeScript configuration...');
try {
  const tsconfig = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'));
  
  if (tsconfig.compilerOptions) {
    if (tsconfig.compilerOptions.target && tsconfig.compilerOptions.module) {
      success.push('✓ TypeScript configuration looks valid');
    } else {
      warnings.push('TypeScript configuration might be incomplete');
    }
  } else {
    errors.push('Invalid TypeScript configuration');
  }
} catch (error) {
  errors.push('Cannot read tsconfig.json: ' + error.message);
}

// Check build output
console.log('4. Checking build output...');
const distFiles = ['dist/server.js', 'dist/notion.js'];
let buildExists = true;

for (const file of distFiles) {
  if (fs.existsSync(file)) {
    success.push(`✓ Built file ${file} exists`);
  } else {
    buildExists = false;
  }
}

if (!buildExists) {
  warnings.push('Build files not found - run "npm run build" first');
}

// Check OpenAPI spec
console.log('5. Validating OpenAPI specification...');
try {
  const openapi = fs.readFileSync('openapi.yaml', 'utf8');
  
  if (openapi.includes('openapi: 3.0.3') || openapi.includes('openapi: 3.1.0')) {
    success.push('✓ OpenAPI specification version is valid');
  } else {
    warnings.push('OpenAPI specification version might be outdated');
  }
  
  const requiredEndpoints = ['/healthz', '/notion/query_database', '/notion/create_page', '/notion/update_page', '/notion/append_blocks'];
  
  for (const endpoint of requiredEndpoints) {
    if (openapi.includes(endpoint)) {
      success.push(`✓ Endpoint ${endpoint} documented`);
    } else {
      errors.push(`Missing endpoint documentation: ${endpoint}`);
    }
  }
} catch (error) {
  errors.push('Cannot read openapi.yaml: ' + error.message);
}

// Check environment variables template
console.log('6. Checking environment setup...');
const requiredEnvVars = [
  'NOTION_TOKEN',
  'SERVER_API_KEY',
  'NOTION_VERSION'
];

console.log('   Required environment variables:');
for (const envVar of requiredEnvVars) {
  console.log(`   - ${envVar}: ${process.env[envVar] ? '✓ SET' : '⚠ NOT SET'}`);
  
  if (!process.env[envVar]) {
    warnings.push(`Environment variable ${envVar} not set`);
  } else {
    success.push(`✓ Environment variable ${envVar} is configured`);
  }
}

// Check test files
console.log('7. Checking test setup...');
const testFiles = ['test/self-test.js', 'test/curl-tests.sh'];

for (const file of testFiles) {
  if (fs.existsSync(file)) {
    success.push(`✓ Test file ${file} exists`);
  } else {
    warnings.push(`Test file ${file} not found`);
  }
}

// Check deployment files
console.log('8. Checking deployment configuration...');
const deployFiles = ['vercel.json'];

for (const file of deployFiles) {
  if (fs.existsSync(file)) {
    success.push(`✓ Deployment file ${file} exists`);
  } else {
    warnings.push(`Deployment file ${file} not found`);
  }
}

// Summary
console.log('');
console.log('📊 Validation Summary');
console.log('====================');

if (success.length > 0) {
  console.log(`✅ ${success.length} checks passed:`);
  success.slice(0, 5).forEach(item => console.log(`   ${item}`));
  if (success.length > 5) {
    console.log(`   ... and ${success.length - 5} more`);
  }
  console.log('');
}

if (warnings.length > 0) {
  console.log(`⚠️  ${warnings.length} warnings:`);
  warnings.forEach(item => console.log(`   ${item}`));
  console.log('');
}

if (errors.length > 0) {
  console.log(`❌ ${errors.length} errors:`);
  errors.forEach(item => console.log(`   ${item}`));
  console.log('');
}

// Next steps
console.log('🚀 Next Steps');
console.log('==============');

if (errors.length > 0) {
  console.log('❌ Fix the errors above before proceeding.');
  process.exit(1);
} else if (warnings.length > 0) {
  console.log('⚠️  Address warnings for optimal setup:');
  
  if (warnings.some(w => w.includes('NOTION_TOKEN'))) {
    console.log('   1. Get Notion integration token from https://www.notion.so/my-integrations');
  }
  
  if (warnings.some(w => w.includes('SERVER_API_KEY'))) {
    console.log('   2. Generate a secure API key (e.g., using openssl rand -hex 32)');
  }
  
  if (warnings.some(w => w.includes('build'))) {
    console.log('   3. Run: npm run build');
  }
  
  console.log('');
  console.log('   Then run: npm run self-test');
} else {
  console.log('🎉 Everything looks good!');
  console.log('   Ready to run: npm run dev');
  console.log('   Then test with: npm run self-test');
}

console.log('');
console.log('📚 For full setup instructions, see README.md');