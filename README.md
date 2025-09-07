# Notion Writer Service

A minimal Notion Writer REST service for ChatGPT Actions built with TypeScript and Express. This service provides a secure API wrapper around the Notion API, making it easy to integrate Notion functionality into ChatGPT Actions.

## Features

- ✅ Create pages in Notion databases or as child pages
- ✅ Update existing Notion pages
- ✅ Query Notion databases with filtering and sorting
- ✅ Append blocks (content) to existing pages
- ✅ Input validation with Zod schemas
- ✅ API key authentication
- ✅ Comprehensive error handling
- ✅ OpenAPI specification
- ✅ Health check endpoint
- ✅ Ready for Vercel deployment

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/healthz` | Health check endpoint |
| `POST` | `/notion/query_database` | Query a Notion database |
| `POST` | `/notion/create_page` | Create a new page in Notion |
| `PATCH` | `/notion/update_page` | Update an existing page |
| `PATCH` | `/notion/append_blocks` | Append blocks to a page |

## Setup Instructions

### 1. Create Notion Integration

1. Go to [https://www.notion.so/my-integrations](https://www.notion.so/my-integrations)
2. Click **"New integration"**
3. Give it a name (e.g., "ChatGPT Actions Integration")
4. Select your workspace
5. Under **"Capabilities"**, enable:
   - ✅ **Read content**
   - ✅ **Insert content** 
   - ✅ **Update content**
6. Click **"Submit"**
7. Copy the **"Internal Integration Token"** (starts with `ntn_`)

### 2. Grant Access to Database/Page

1. Open your Notion database or page in a browser
2. Click the **"Share"** button (top right)
3. Click **"Add people, emails, groups, or integrations"**
4. Search for your integration name and select it
5. Click **"Invite"**

### 3. Find Database ID

1. Open your Notion database in a browser
2. Copy the database ID from the URL:
   ```
   https://notion.so/workspace/DATABASE_ID?v=...
   ```
   The database ID is the 32-character string between `/workspace/` and `?v=`

## Environment Variables

Set these exact environment variables:

```bash
export NOTION_VERSION='2022-06-28'
export NOTION_TOKEN='ntn_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'       # the Notion integration secret
export SERVER_API_KEY='xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'  # a long random string I choose
export NOTION_DATABASE_ID='xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'      # 32-char database id from Notion URL
export BASE_URL='http://localhost:3000'
```

## Quick Start

### Installation

```bash
# Install dependencies
npm install

# Build the project
npm run build
```

### Local Development

```bash
# Set environment variables (see above)
export NOTION_VERSION='2022-06-28'
export NOTION_TOKEN='ntn_your_token_here'
export SERVER_API_KEY='your_long_random_key_here'
export NOTION_DATABASE_ID='your_database_id_here'

# Start development server
npm run dev
```

The server will start on `http://localhost:3000`

## API Usage

### Authentication

All endpoints (except `/healthz`) require an `X-Api-Key` header:

```bash
curl -H "X-Api-Key: your-api-key" http://localhost:3000/notion/create_page
```

### Example API Calls

#### 1. Health Check
```bash
curl -s http://localhost:3000/healthz
```

#### 2. Create Page in Database
```bash
curl -X POST http://localhost:3000/notion/create_page \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: your-api-key" \
  -d '{
    "database_id": "your-database-id",
    "properties": {
      "Name": {
        "title": [{"text": {"content": "New Page Title"}}]
      },
      "Status": {
        "select": {"name": "In Progress"}
      }
    }
  }'
```

#### 3. Create Child Page
```bash
curl -X POST http://localhost:3000/notion/create_page \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: your-api-key" \
  -d '{
    "parent_id": "your-page-id",
    "properties": {
      "title": {
        "title": [{"text": {"content": "Child Page"}}]
      }
    },
    "children": [
      {
        "object": "block",
        "type": "paragraph",
        "paragraph": {
          "rich_text": [{"type": "text", "text": {"content": "Page content"}}]
        }
      }
    ]
  }'
```

#### 4. Update Page
```bash
curl -X PATCH http://localhost:3000/notion/update_page \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: your-api-key" \
  -d '{
    "page_id": "your-page-id",
    "properties": {
      "Status": {"select": {"name": "Completed"}}
    }
  }'
```

#### 5. Query Database
```bash
curl -X POST http://localhost:3000/notion/query_database \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: your-api-key" \
  -d '{
    "database_id": "your-database-id",
    "filter": {
      "property": "Status",
      "select": {"equals": "In Progress"}
    },
    "sorts": [{"property": "Created", "direction": "descending"}],
    "page_size": 10
  }'
```

#### 6. Append Blocks
```bash
curl -X PATCH http://localhost:3000/notion/append_blocks \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: your-api-key" \
  -d '{
    "block_id": "your-page-id",
    "children": [
      {
        "object": "block",
        "type": "paragraph",
        "paragraph": {
          "rich_text": [{"type": "text", "text": {"content": "New paragraph"}}]
        }
      },
      {
        "object": "block",
        "type": "bulleted_list_item",
        "bulleted_list_item": {
          "rich_text": [{"type": "text", "text": {"content": "Bullet point"}}]
        }
      }
    ]
  }'
```

## Testing

### Automated Tests

```bash
# Run the comprehensive self-test
npm run self-test

# Or run individual curl tests
chmod +x test/curl-tests.sh
./test/curl-tests.sh
```

### Manual Testing

Test the health endpoint:

```bash
curl http://localhost:3000/healthz
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2023-12-01T10:00:00.000Z"
}
```

## Deployment

### Vercel Deployment

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Deploy:**
   ```bash
   vercel --prod
   ```

3. **Set environment variables in Vercel dashboard:**
   - `NOTION_TOKEN`
   - `NOTION_VERSION`
   - `SERVER_API_KEY`

### Other Platforms

The service can be deployed to any Node.js hosting platform:

- **Railway**: Connect your GitHub repo
- **Heroku**: Use the included `package.json` scripts
- **AWS Lambda**: Use serverless framework
- **Docker**: Create a Dockerfile (not included)

## ChatGPT Actions Integration

### 1. Deploy Your Service

Deploy to Vercel or your preferred platform and note the URL.

### 2. Configure ChatGPT Actions

1. Go to [ChatGPT Actions](https://chat.openai.com/gpts)
2. Create a new GPT or edit an existing one
3. Go to **"Actions"** section
4. Click **"Create new action"**
5. Upload the `openapi.yaml` file from this repository
6. Set the **Server URL** to your deployed service URL
7. Configure **Authentication**:
   - Type: API Key
   - Header name: `X-Api-Key`
   - API Key: Your `SERVER_API_KEY` value

### 3. Test Integration

Try prompts like:
- "Create a new page in my Notion database with the title 'Meeting Notes'"
- "Update the status of page X to 'Completed'"
- "Add a bullet point to page Y with the text 'Action item'"
- "Query my database for all pages with status 'In Progress'"

## API Documentation

The complete API specification is available in `openapi.yaml`. You can:

- View it in Swagger UI: https://editor.swagger.io/
- Generate client SDKs using OpenAPI Generator
- Import into API testing tools

## Error Handling

The service returns consistent error responses:

```json
{
  "success": false,
  "error": "Error message description"
}
```

Common error scenarios:
- **401 Unauthorized**: Invalid or missing API key
- **422 Validation Error**: Invalid request data
- **400 Bad Request**: Notion API errors
- **500 Internal Server Error**: Server issues

## Security

- API key authentication required for all endpoints except health check
- Input validation with Zod schemas
- No sensitive data logged (only operation types and IDs)
- CORS enabled for cross-origin requests
- Helmet.js for security headers

## Development

### Project Structure

```
├── src/
│   ├── server.ts          # Express server setup
│   └── notion.ts          # Notion API client
├── test/
│   ├── curl-tests.sh      # Automated test script
│   └── self-test.js       # Comprehensive test suite
├── openapi.yaml           # API specification
├── vercel.json           # Vercel deployment config
├── package.json          # Dependencies and scripts
└── README.md             # This file
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Compile TypeScript
- `npm start` - Start production server
- `npm run self-test` - Run comprehensive test suite

### Adding New Endpoints

1. Add Zod schema in `src/server.ts`
2. Add method to `NotionClient` class in `src/notion.ts`
3. Add route handler in `src/server.ts`
4. Update `openapi.yaml`
5. Add tests to `test/curl-tests.sh`

## Troubleshooting

### Common Issues

**"NOTION_TOKEN environment variable is required"**
- Make sure you've set the `NOTION_TOKEN` in your environment
- Verify the token starts with `ntn_`

**"Valid X-Api-Key header is required"**
- Include the `X-Api-Key` header in your requests
- Make sure the API key matches your `SERVER_API_KEY` environment variable

**"Notion API error: 401"**
- Check that your Notion integration has the correct permissions
- Verify your Notion token is valid and not expired
- Ensure your database/page is shared with the integration

**"Notion API error: 400"**
- Check that your database/page IDs are correct
- Verify your request body matches the expected schema

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## Support

For issues and questions:
- Check the troubleshooting section above
- Review the Notion API documentation
- Open an issue in the repository
