import fetch from "node-fetch";
import { BaseTool } from "./base.js";

export class WebSearchTool extends BaseTool {
  name = "web_search";
  description = "Search the web for information";
  parameters = {
    type: "object" as const,
    properties: {
      query: {
        type: "string",
        description: "Search query",
      },
      limit: {
        type: "number",
        description: "Number of results to return (1-10)",
        default: 5,
      },
    },
    required: ["query"],
  };

  async execute(args: Record<string, any>): Promise<string> {
    const { query, limit = 5 } = args;

    if (!query) {
      throw new Error("Query is required");
    }

    try {
      // Using DuckDuckGo API (no key required)
      const response = await fetch(
        `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1`
      );
      const data: any = await response.json();

      const results = [];

      // Get results from RelatedTopics
      if (data.RelatedTopics && Array.isArray(data.RelatedTopics)) {
        for (const topic of data.RelatedTopics.slice(0, limit)) {
          if (topic.Text && topic.FirstURL) {
            results.push({
              title: topic.Text.slice(0, 100),
              url: topic.FirstURL,
            });
          }
        }
      }

      if (results.length === 0) {
        return `No results found for: ${query}`;
      }

      return (
        `Found ${results.length} results for "${query}":\n` +
        results
          .map((r, i) => `${i + 1}. ${r.title}\n   ${r.url}`)
          .join("\n")
      );
    } catch (error) {
      throw new Error(`Web search failed: ${error}`);
    }
  }
}

export class WebReadTool extends BaseTool {
  name = "web_read";
  description = "Read content from a URL";
  parameters = {
    type: "object" as const,
    properties: {
      url: {
        type: "string",
        description: "URL to read",
      },
    },
    required: ["url"],
  };

  async execute(args: Record<string, any>): Promise<string> {
    const { url } = args;

    if (!url) {
      throw new Error("URL is required");
    }

    try {
      // Validate URL
      new URL(url);

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const text = await response.text();

      // Extract text content (simplified - removes HTML tags)
      const cleanText = text
        .replace(/<script[^>]*>.*?<\/script>/gs, "")
        .replace(/<style[^>]*>.*?<\/style>/gs, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      // Limit to first 5000 characters
      return cleanText.slice(0, 5000);
    } catch (error) {
      throw new Error(`Failed to read URL: ${error}`);
    }
  }
}
