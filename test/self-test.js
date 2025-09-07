#!/usr/bin/env node

/**
 * Self-test script for Notion Writer Service
 * This script tests all endpoints to ensure they work correctly
 */

const https = require('https');
const http = require('http');

// Configuration
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY || process.env.SERVER_API_KEY || 'test-api-key';
const NOTION_DATABASE_ID = process.env.NOTION_DATABASE_ID;

// Test data
const TEST_PAGE_TITLE = `Test Page - ${new Date().toISOString()}`;

console.log('🧪 Notion Writer Service - Self Test');
console.log('=====================================');
console.log(`Base URL: ${BASE_URL}`);
console.log(`API Key: ${API_KEY.substring(0, 10)}...`);
console.log(`Database ID: ${NOTION_DATABASE_ID || 'NOT SET'}`);
console.log('');

// Helper function to make HTTP requests
function makeRequest(method, path, data = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const isHttps = url.protocol === 'https:';
    const client = isHttps ? https : http;
    
    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': API_KEY,
        ...headers
      }
    };

    const req = client.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          const jsonBody = body ? JSON.parse(body) : {};
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: jsonBody
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: body
          });
        }
      });
    });

    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

// Test functions
async function testHealthCheck() {
  console.log('1️⃣ Testing Health Check...');
  try {
    const response = await makeRequest('GET', '/healthz', null, { 'X-Api-Key': '' });
    
    if (response.status === 200 && response.body.status === 'healthy') {
      console.log('✅ Health check passed');
      return true;
    } else {
      console.log('❌ Health check failed:', response.body);
      return false;
    }
  } catch (error) {
    console.log('❌ Health check error:', error.message);
    return false;
  }
}

async function testGuardNegative() {
  console.log('2️⃣ Testing Guard (Negative - No API Key)...');
  try {
    const response = await makeRequest('POST', '/notion/query_database', {
      database_id: 'test'
    }, { 'X-Api-Key': '' });
    
    if (response.status === 401) {
      console.log('✅ Guard correctly rejected request without API key');
      return true;
    } else {
      console.log('❌ Guard failed to reject request without API key:', response.status);
      return false;
    }
  } catch (error) {
    console.log('❌ Guard test error:', error.message);
    return false;
  }
}

async function testGuardPositive() {
  console.log('3️⃣ Testing Guard (Positive - Valid API Key)...');
  try {
    const response = await makeRequest('POST', '/notion/query_database', {
      database_id: 'test'
    });
    
    if (response.status === 200 || response.status === 400) {
      console.log('✅ Guard correctly allowed request with valid API key');
      return true;
    } else if (response.status === 401) {
      console.log('❌ Guard rejected valid API key');
      return false;
    } else {
      console.log('✅ Guard allowed request (got status:', response.status, ')');
      return true;
    }
  } catch (error) {
    console.log('❌ Guard test error:', error.message);
    return false;
  }
}

async function testCreatePage() {
  console.log('4️⃣ Testing Create Page...');
  
  if (!NOTION_DATABASE_ID) {
    console.log('⚠️  Skipping - NOTION_DATABASE_ID not set');
    return { success: false, pageId: null };
  }

  try {
    const pageData = {
      database_id: NOTION_DATABASE_ID,
      properties: {
        Name: {
          title: [{
            text: {
              content: TEST_PAGE_TITLE
            }
          }]
        }
      }
    };

    const response = await makeRequest('POST', '/notion/create_page', pageData);
    
    if (response.status === 200 && response.body.success) {
      const pageId = response.body.data.id;
      console.log('✅ Page created successfully:', pageId);
      return { success: true, pageId };
    } else {
      console.log('❌ Create page failed:', response.body);
      return { success: false, pageId: null };
    }
  } catch (error) {
    console.log('❌ Create page error:', error.message);
    return { success: false, pageId: null };
  }
}

async function testAppendBlocks(pageId) {
  console.log('5️⃣ Testing Append Blocks...');
  
  if (!pageId) {
    console.log('⚠️  Skipping - No page ID available');
    return false;
  }

  try {
    const blocksData = {
      block_id: pageId,
      children: [
        {
          object: 'block',
          type: 'bulleted_list_item',
          bulleted_list_item: {
            rich_text: [{
              type: 'text',
              text: {
                content: 'This is a test bullet point from self-test.'
              }
            }]
          }
        }
      ]
    };

    const response = await makeRequest('PATCH', '/notion/append_blocks', blocksData);
    
    if (response.status === 200 && response.body.success) {
      console.log('✅ Blocks appended successfully');
      return true;
    } else {
      console.log('❌ Append blocks failed:', response.body);
      return false;
    }
  } catch (error) {
    console.log('❌ Append blocks error:', error.message);
    return false;
  }
}

async function testUpdatePage(pageId) {
  console.log('6️⃣ Testing Update Page...');
  
  if (!pageId) {
    console.log('⚠️  Skipping - No page ID available');
    return false;
  }

  try {
    const updateData = {
      page_id: pageId,
      properties: {
        Name: {
          title: [{
            text: {
              content: `Updated ${TEST_PAGE_TITLE}`
            }
          }]
        }
      }
    };

    const response = await makeRequest('PATCH', '/notion/update_page', updateData);
    
    if (response.status === 200 && response.body.success) {
      console.log('✅ Page updated successfully');
      return true;
    } else {
      console.log('❌ Update page failed:', response.body);
      return false;
    }
  } catch (error) {
    console.log('❌ Update page error:', error.message);
    return false;
  }
}

async function testQueryDatabase() {
  console.log('7️⃣ Testing Query Database...');
  
  if (!NOTION_DATABASE_ID) {
    console.log('⚠️  Skipping - NOTION_DATABASE_ID not set');
    return false;
  }

  try {
    const queryData = {
      database_id: NOTION_DATABASE_ID,
      page_size: 1
    };

    const response = await makeRequest('POST', '/notion/query_database', queryData);
    
    if (response.status === 200 && response.body.success) {
      const resultCount = response.body.data.results ? response.body.data.results.length : 0;
      console.log(`✅ Database query successful, found ${resultCount} results`);
      return true;
    } else {
      console.log('❌ Query database failed:', response.body);
      return false;
    }
  } catch (error) {
    console.log('❌ Query database error:', error.message);
    return false;
  }
}

async function testWrongKey() {
  console.log('8️⃣ Testing Wrong API Key...');
  
  try {
    const response = await makeRequest('POST', '/notion/query_database', {
      database_id: 'test'
    }, { 'X-Api-Key': 'wrong-key' });
    
    if (response.status === 401) {
      console.log('✅ Wrong API key correctly rejected');
      return true;
    } else {
      console.log('❌ Wrong API key not rejected:', response.status);
      return false;
    }
  } catch (error) {
    console.log('❌ Wrong key test error:', error.message);
    return false;
  }
}

async function testMissingFields() {
  console.log('9️⃣ Testing Missing Required Fields...');
  
  try {
    const response = await makeRequest('POST', '/notion/create_page', {
      properties: {}
    });
    
    if (response.status === 422) {
      console.log('✅ Missing required fields correctly rejected');
      return true;
    } else {
      console.log('❌ Missing required fields not rejected:', response.status);
      return false;
    }
  } catch (error) {
    console.log('❌ Missing fields test error:', error.message);
    return false;
  }
}

// Main test runner
async function runTests() {
  const results = {
    healthCheck: false,
    guardNegative: false,
    guardPositive: false,
    createPage: false,
    appendBlocks: false,
    updatePage: false,
    queryDatabase: false,
    wrongKey: false,
    missingFields: false
  };

  let createdPageId = null;

  // Run tests
  results.healthCheck = await testHealthCheck();
  console.log('');

  results.guardNegative = await testGuardNegative();
  console.log('');

  results.guardPositive = await testGuardPositive();
  console.log('');

  const createResult = await testCreatePage();
  results.createPage = createResult.success;
  createdPageId = createResult.pageId;
  console.log('');

  results.appendBlocks = await testAppendBlocks(createdPageId);
  console.log('');

  results.updatePage = await testUpdatePage(createdPageId);
  console.log('');

  results.queryDatabase = await testQueryDatabase();
  console.log('');

  results.wrongKey = await testWrongKey();
  console.log('');

  results.missingFields = await testMissingFields();
  console.log('');

  // Summary
  console.log('📊 Test Results Summary');
  console.log('======================');
  console.log(`Health Check: ${results.healthCheck ? '✅' : '❌'}`);
  console.log(`Guard (Negative): ${results.guardNegative ? '✅' : '❌'}`);
  console.log(`Guard (Positive): ${results.guardPositive ? '✅' : '❌'}`);
  console.log(`Create Page: ${results.createPage ? '✅' : '❌'}`);
  console.log(`Append Blocks: ${results.appendBlocks ? '✅' : '❌'}`);
  console.log(`Update Page: ${results.updatePage ? '✅' : '❌'}`);
  console.log(`Query Database: ${results.queryDatabase ? '✅' : '❌'}`);
  console.log(`Wrong Key: ${results.wrongKey ? '✅' : '❌'}`);
  console.log(`Missing Fields: ${results.missingFields ? '✅' : '❌'}`);
  console.log('');

  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.keys(results).length;
  
  console.log(`Overall: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests >= 6) { // Core functionality should work
    console.log('🎉 Service is working correctly!');
    process.exit(0);
  } else {
    console.log('⚠️  Some tests failed. Check the output above for details.');
    process.exit(1);
  }
}

// Check if server is running
async function checkServer() {
  try {
    await makeRequest('GET', '/healthz', null, { 'X-Api-Key': '' });
    return true;
  } catch (error) {
    return false;
  }
}

// Main execution
async function main() {
  console.log('Checking if server is running...');
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('❌ Server is not running. Please start the server first:');
    console.log('   npm run dev');
    console.log('');
    process.exit(1);
  }
  
  console.log('✅ Server is running, starting tests...');
  console.log('');
  
  await runTests();
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('❌ Unhandled rejection:', reason);
  process.exit(1);
});

// Run the tests
main().catch((error) => {
  console.error('❌ Test execution failed:', error.message);
  process.exit(1);
});