#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio";
import { z } from "zod";
import axios from 'axios';

const API_BASE_URL = process.env.ASSISTANT_API_URL || 'http://127.0.0.1:8000';

// Create an MCP server
const server = new McpServer({
  name: "parth-orchestrator",
  version: "0.1.0"
});

// Add a tool for running the full pipeline
server.tool(
  "run_pipeline",
  {
    user_id: z.string().describe("User ID for the message"),
    platform: z.string().describe("Platform of the message (e.g., email, whatsapp, instagram)"),
    message_text: z.string().describe("The text content of the message"),
    timestamp: z.string().describe("ISO 8601 timestamp of the message"),
    conversation_id: z.string().optional().describe("Optional conversation ID"),
    message_id: z.string().optional().describe("Optional message ID")
  },
  async ({ user_id, platform, message_text, timestamp, conversation_id, message_id }) => {
    try {
      const payload: any = {
        user_id,
        platform,
        message_text,
        timestamp
      };
      if (conversation_id) payload.conversation_id = conversation_id;
      if (message_id) payload.message_id = message_id;

      const response = await axios.post(`${API_BASE_URL}/pipeline`, payload, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return {
          content: [
            {
              type: "text",
              text: `Pipeline API error: ${error.response?.data?.detail || error.message}`,
            },
          ],
          isError: true,
        };
      }
      throw error;
    }
  }
);

// Add a tool for summarizing only
server.tool(
  "summarize_message",
  {
    user_id: z.string().describe("User ID for the message"),
    platform: z.string().describe("Platform of the message"),
    message_text: z.string().describe("The text content of the message"),
    timestamp: z.string().describe("ISO 8601 timestamp of the message"),
    conversation_id: z.string().optional().describe("Optional conversation ID"),
    message_id: z.string().optional().describe("Optional message ID")
  },
  async ({ user_id, platform, message_text, timestamp, conversation_id, message_id }) => {
    try {
      const payload: any = {
        user_id,
        platform,
        message_text,
        timestamp
      };
      if (conversation_id) payload.conversation_id = conversation_id;
      if (message_id) payload.message_id = message_id;

      const response = await axios.post(`${API_BASE_URL}/summarize`, payload, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return {
          content: [
            {
              type: "text",
              text: `Summarize API error: ${error.response?.data?.detail || error.message}`,
            },
          ],
          isError: true,
        };
      }
      throw error;
    }
  }
);

// Add a tool for processing summary to task
server.tool(
  "process_summary",
  {
    summary_id: z.string().describe("Summary ID to process into a task")
  },
  async ({ summary_id }) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/process_summary`, {
        summary_id
      }, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return {
          content: [
            {
              type: "text",
              text: `Process summary API error: ${error.response?.data?.detail || error.message}`,
            },
          ],
          isError: true,
        };
      }
      throw error;
    }
  }
);

// Add a tool for submitting feedback
server.tool(
  "submit_feedback",
  {
    summary_id: z.string().describe("Summary ID to provide feedback on"),
    rating: z.enum(["up", "down"]).describe("Feedback rating"),
    comment: z.string().optional().describe("Optional comment")
  },
  async ({ summary_id, rating, comment }) => {
    try {
      const payload: any = {
        summary_id,
        rating,
        timestamp: new Date().toISOString()
      };
      if (comment) payload.comment = comment;

      const response = await axios.post(`${API_BASE_URL}/feedback`, payload, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return {
          content: [
            {
              type: "text",
              text: `Feedback API error: ${error.response?.data?.detail || error.message}`,
            },
          ],
          isError: true,
        };
      }
      throw error;
    }
  }
);

// Start receiving messages on stdin and sending messages on stdout
const transport = new StdioServerTransport();
await server.connect(transport);
console.error('Parth Orchestrator MCP server running on stdio');