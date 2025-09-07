#!/bin/bash

# Notion Writer Service - cURL Test Scripts
# Make sure to set your environment variables before running these tests

# Configuration
BASE_URL="${BASE_URL:-http://localhost:3000}"
API_KEY="${API_KEY:-your-api-key-here}"
NOTION_DATABASE_ID="${NOTION_DATABASE_ID:-your-database-id-here}"
NOTION_PAGE_ID="${NOTION_PAGE_ID:-your-page-id-here}"

echo "🧪 Testing Notion Writer Service"
echo "Base URL: $BASE_URL"
echo "API Key: ${API_KEY:0:10}..."
echo ""

# Test 1: Health Check
echo "1️⃣ Testing Health Check..."
curl -s -X GET "$BASE_URL/healthz" | jq '.'
echo ""

# Test 2: Guard Test (No API Key)
echo "2️⃣ Testing Guard (No API Key)..."
curl -s -X POST "$BASE_URL/notion/query_database" \
  -H "Content-Type: application/json" \
  -d '{"database_id": "test"}' | jq '.'
echo ""

# Test 3: Guard Test (Wrong API Key)
echo "3️⃣ Testing Guard (Wrong API Key)..."
curl -s -X POST "$BASE_URL/notion/query_database" \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: wrong-key" \
  -d '{"database_id": "test"}' | jq '.'
echo ""

# Test 4: Create Page in Database
echo "4️⃣ Testing Create Page in Database..."
CREATE_RESPONSE=$(curl -s -X POST "$BASE_URL/notion/create_page" \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: $API_KEY" \
  -d '{
    "database_id": "'$NOTION_DATABASE_ID'",
    "properties": {
      "Name": {
        "title": [
          {
            "text": {
              "content": "Test Page from cURL"
            }
          }
        ]
      }
    }
  }')

echo "$CREATE_RESPONSE" | jq '.'
PAGE_ID=$(echo "$CREATE_RESPONSE" | jq -r '.data.id // empty')
echo "Created page ID: $PAGE_ID"
echo ""

# Test 5: Update Page (if page was created)
if [ ! -z "$PAGE_ID" ] && [ "$PAGE_ID" != "null" ]; then
  echo "5️⃣ Testing Update Page..."
  curl -s -X PATCH "$BASE_URL/notion/update_page" \
    -H "Content-Type: application/json" \
    -H "X-Api-Key: $API_KEY" \
    -d '{
      "page_id": "'$PAGE_ID'",
      "properties": {
        "Name": {
          "title": [
            {
              "text": {
                "content": "Updated Test Page from cURL"
              }
            }
          ]
        }
      }
    }' | jq '.'
  echo ""
fi

# Test 6: Query Database
echo "6️⃣ Testing Query Database..."
curl -s -X POST "$BASE_URL/notion/query_database" \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: $API_KEY" \
  -d '{
    "database_id": "'$NOTION_DATABASE_ID'",
    "page_size": 5
  }' | jq '.'
echo ""

# Test 7: Append Blocks (if page was created)
if [ ! -z "$PAGE_ID" ] && [ "$PAGE_ID" != "null" ]; then
  echo "7️⃣ Testing Append Blocks..."
  curl -s -X PATCH "$BASE_URL/notion/append_blocks" \
    -H "Content-Type: application/json" \
    -H "X-Api-Key: $API_KEY" \
    -d '{
      "block_id": "'$PAGE_ID'",
      "children": [
        {
          "object": "block",
          "type": "paragraph",
          "paragraph": {
            "rich_text": [
              {
                "type": "text",
                "text": {
                  "content": "This is a test paragraph added via cURL."
                }
              }
            ]
          }
        },
        {
          "object": "block",
          "type": "bulleted_list_item",
          "bulleted_list_item": {
            "rich_text": [
              {
                "type": "text",
                "text": {
                  "content": "This is a test bullet point."
                }
              }
            ]
          }
        }
      ]
    }' | jq '.'
  echo ""
fi

# Test 8: Error Handling - Missing Required Fields
echo "8️⃣ Testing Error Handling (Missing Required Fields)..."
curl -s -X POST "$BASE_URL/notion/create_page" \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: $API_KEY" \
  -d '{
    "properties": {}
  }' | jq '.'
echo ""

echo "✅ All tests completed!"
echo ""
echo "📝 Notes:"
echo "- Make sure your NOTION_TOKEN and SERVER_API_KEY environment variables are set"
echo "- Update NOTION_DATABASE_ID with your actual Notion database ID"
echo "- Some tests may fail if the Notion integration is not properly configured"
