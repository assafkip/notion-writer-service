import axios, { AxiosInstance } from 'axios';

export interface NotionClientConfig {
  token: string;
  version: string;
}

export class NotionClient {
  private client: AxiosInstance;
  private version: string;

  constructor(config: NotionClientConfig) {
    this.version = config.version;
    this.client = axios.create({
      baseURL: 'https://api.notion.com/v1',
      headers: {
        'Authorization': `Bearer ${config.token}`,
        'Notion-Version': config.version,
        'Content-Type': 'application/json',
      },
    });
  }

  private logCall(method: string, url: string) {
    console.log('CALL', method, url, { 
      hasToken: !!process.env.NOTION_TOKEN, 
      version: process.env.NOTION_VERSION 
    });
  }

  async getDatabaseInfo(database_id: string) {
    this.logCall('GET', `/databases/${database_id}`);
    
    const response = await this.client.get(`/databases/${database_id}`);
    return response.data;
  }

  async queryDatabase(data: {
    database_id: string;
    data_source_id?: string;
    filter?: any;
    sorts?: any[];
    page_size?: number;
  }) {
    // For 2025-09-03 API, use data sources endpoint if data_source_id provided
    if (this.version >= '2025-09-03' && data.data_source_id) {
      this.logCall('POST', `/data_sources/${data.data_source_id}/query`);
      
      const response = await this.client.post(`/data_sources/${data.data_source_id}/query`, {
        filter: data.filter,
        sorts: data.sorts,
        page_size: data.page_size,
      });
      
      return response.data;
    }
    
    // For older API versions or when no data_source_id, use legacy endpoint
    this.logCall('POST', `/databases/${data.database_id}/query`);
    
    const response = await this.client.post(`/databases/${data.database_id}/query`, {
      filter: data.filter,
      sorts: data.sorts,
      page_size: data.page_size,
    });
    
    return response.data;
  }

  async createPage(data: {
    database_id?: string;
    data_source_id?: string;
    parent_id?: string;
    properties: any;
    children?: any[];
  }) {
    // For 2025-09-03 API with data sources
    if (this.version >= '2025-09-03' && data.data_source_id) {
      this.logCall('POST', `/data_sources/${data.data_source_id}/pages`);
      
      const body: any = {
        properties: data.properties,
      };

      if (data.children) {
        body.children = data.children;
      }

      const response = await this.client.post(`/data_sources/${data.data_source_id}/pages`, body);
      return response.data;
    }
    
    // For older API versions or regular page creation
    this.logCall('POST', '/pages');
    
    const body: any = {
      properties: data.properties,
    };

    if (data.database_id) {
      body.parent = { database_id: data.database_id };
    } else if (data.parent_id) {
      body.parent = { page_id: data.parent_id };
    }

    if (data.children) {
      body.children = data.children;
    }

    const response = await this.client.post('/pages', body);
    return response.data;
  }

  async updatePage(data: {
    page_id: string;
    properties: any;
  }) {
    this.logCall('PATCH', `/pages/${data.page_id}`);
    
    const response = await this.client.patch(`/pages/${data.page_id}`, {
      properties: data.properties,
    });
    
    return response.data;
  }

  async appendBlocks(data: {
    block_id: string;
    children: any[];
  }) {
    this.logCall('PATCH', `/blocks/${data.block_id}/children`);
    
    const response = await this.client.patch(`/blocks/${data.block_id}/children`, {
      children: data.children,
    });
    
    return response.data;
  }

  async getDataSources(database_id: string) {
    if (this.version < '2025-09-03') {
      throw new Error('Data sources API requires Notion-Version 2025-09-03 or later');
    }
    
    this.logCall('GET', `/databases/${database_id}`);
    
    const response = await this.client.get(`/databases/${database_id}`);
    return response.data.data_sources || [];
  }
}