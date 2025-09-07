import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { z } from 'zod';
import { NotionClient } from './notion';

const app = express();
const port = process.env.PORT || 3000;

// Environment variables
const NOTION_TOKEN = process.env.NOTION_TOKEN;
const NOTION_VERSION = process.env.NOTION_VERSION || '2022-06-28';
const SERVER_API_KEY = process.env.SERVER_API_KEY;

if (!NOTION_TOKEN) {
  console.error('NOTION_TOKEN environment variable is required');
  process.exit(1);
}

if (!SERVER_API_KEY) {
  console.error('SERVER_API_KEY environment variable is required');
  process.exit(1);
}

// Initialize Notion client
const notion = new NotionClient({
  token: NOTION_TOKEN,
  version: NOTION_VERSION,
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Validation schemas
const QueryDatabaseSchema = z.object({
  database_id: z.string(),
  data_source_id: z.string().optional(),
  filter: z.any().optional(),
  sorts: z.array(z.any()).optional(),
  page_size: z.number().min(1).max(100).optional(),
});

const CreatePageSchema = z.object({
  database_id: z.string().optional(),
  data_source_id: z.string().optional(),
  parent_id: z.string().optional(),
  properties: z.record(z.any()),
  children: z.array(z.any()).optional(),
}).refine(
  (data) => data.database_id || data.parent_id || data.data_source_id,
  { message: "Either database_id, data_source_id, or parent_id must be provided" }
);

const UpdatePageSchema = z.object({
  page_id: z.string(),
  properties: z.record(z.any()),
});

const AppendBlocksSchema = z.object({
  block_id: z.string(),
  children: z.array(z.any()),
});

// API Key guard middleware
const apiKeyGuard = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const provided =
    req.header('x-api-key') ||
    (req.headers['X-Api-Key'] as string | undefined);
  const expected = process.env.SERVER_API_KEY;
  
  if (!expected) {
    return res.status(500).json({ error: 'Server misconfigured' });
  }
  
  if (!provided || provided !== expected) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Valid X-Api-Key header is required'
    });
  }
  
  next();
};

// Health check endpoint (no auth required)
app.get('/healthz', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Apply API key guard to all /notion/* routes
app.use('/notion', apiKeyGuard);

// Get database info and data sources endpoint
app.get('/notion/database/:database_id', async (req, res) => {
  try {
    const { database_id } = req.params;
    
    console.log(`GET /notion/database/${database_id}`);
    
    const result = await notion.getDatabaseInfo(database_id);
    
    console.log(`Database info retrieved successfully`);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error getting database info:', error);
    
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
});

// Get data sources for a database
app.get('/notion/database/:database_id/data_sources', async (req, res) => {
  try {
    const { database_id } = req.params;
    
    console.log(`GET /notion/database/${database_id}/data_sources`);
    
    const dataSources = await notion.getDataSources(database_id);
    
    console.log(`Found ${dataSources.length} data sources`);
    
    res.json({
      success: true,
      data: dataSources
    });
  } catch (error) {
    console.error('Error getting data sources:', error);
    
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
});

// Query database endpoint
app.post('/notion/query_database', async (req, res) => {
  try {
    const validatedData = QueryDatabaseSchema.parse(req.body);
    
    console.log(`POST /notion/query_database - database_id: ${validatedData.database_id}`);
    
    const result = await notion.queryDatabase(validatedData);
    
    console.log(`Query successful - found ${result.results?.length || 0} results`);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error querying database:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(422).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }
    
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
});

// Create page endpoint
app.post('/notion/create_page', async (req, res) => {
  try {
    const validatedData = CreatePageSchema.parse(req.body);
    
    const targetId = validatedData.database_id || validatedData.data_source_id || validatedData.parent_id;
    const targetType = validatedData.data_source_id ? 'data_source' : (validatedData.database_id ? 'database' : 'page');
    console.log(`POST /notion/create_page - target: ${targetId} (${targetType})`);
    
    const result = await notion.createPage(validatedData);
    
    console.log(`Page created successfully - id: ${result.id}`);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error creating page:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(422).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }
    
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
});

// Update page endpoint
app.patch('/notion/update_page', async (req, res) => {
  try {
    const validatedData = UpdatePageSchema.parse(req.body);
    
    console.log(`PATCH /notion/update_page - page_id: ${validatedData.page_id}`);
    
    const result = await notion.updatePage(validatedData);
    
    console.log(`Page updated successfully - id: ${validatedData.page_id}`);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error updating page:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(422).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }
    
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
});

// Append blocks endpoint
app.patch('/notion/append_blocks', async (req, res) => {
  try {
    const validatedData = AppendBlocksSchema.parse(req.body);
    
    console.log(`PATCH /notion/append_blocks - block_id: ${validatedData.block_id}`);
    
    const result = await notion.appendBlocks(validatedData);
    
    console.log(`Blocks appended successfully - block_id: ${validatedData.block_id}`);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error appending blocks:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(422).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }
    
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Error handler
app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Start server
app.listen(port, () => {
  console.log(`Notion Writer Service running on port ${port}`);
  console.log(`Health check available at http://localhost:${port}/healthz`);
});

export default app;