import { BaseTool } from "./base.js";
import express, { Express } from "express";
import path from "path";
import { Logger } from "../utils/logger.js";
import fs from "fs";

export class WebServerTool extends BaseTool {
  name = "web_serve";
  description =
    "Start a local web server to serve files and open in browser";
  parameters = {
    type: "object" as const,
    properties: {
      filePath: {
        type: "string",
        description:
          "Path to file or directory to serve (absolute or relative)",
      },
      port: {
        type: "number",
        description: "Port to run server on (default: 3333)",
      },
      openBrowser: {
        type: "boolean",
        description: "Open file in browser automatically (default: true)",
      },
    },
    required: ["filePath"],
  };

  private servers: Map<number, Express> = new Map();
  private ports: Set<number> = new Set();
  private defaultPort = 3333;

  async execute(args: Record<string, any>): Promise<string> {
    try {
      const filePath = args.filePath as string;
      const port = (args.port as number) || this.defaultPort;
      const openBrowser = args.openBrowser !== false;

      // Validate file exists
      const resolvedPath = path.isAbsolute(filePath)
        ? filePath
        : path.resolve(filePath);

      if (!fs.existsSync(resolvedPath)) {
        return `File not found: ${resolvedPath}`;
      }

      const isDir = fs.statSync(resolvedPath).isDirectory();
      const serveDir = isDir ? resolvedPath : path.dirname(resolvedPath);
      const fileName = isDir ? "index.html" : path.basename(resolvedPath);

      // Create or reuse server
      let app: Express;
      if (this.servers.has(port)) {
        app = this.servers.get(port)!;
      } else {
        app = express();
        app.use(express.static(serveDir));

        // Serve specific file
        if (!isDir) {
          app.get("/", (req, res) => {
            res.sendFile(resolvedPath);
          });
          app.get(`/${fileName}`, (req, res) => {
            res.sendFile(resolvedPath);
          });
        }

        // Start listening
        app.listen(port, () => {
          Logger.success(`Web server started on http://localhost:${port}`);
        });

        this.servers.set(port, app);
        this.ports.add(port);
      }

      const url = `http://localhost:${port}/${isDir ? "" : fileName}`;

      if (openBrowser) {
        // Try to open browser
        try {
          const open = await import("open");
          await open.default(url);
          Logger.success(`Browser opened: ${url}`);
        } catch (e) {
          Logger.info(`Could not auto-open browser. Visit: ${url}`);
        }
      }

      return `Web server running at ${url}\n\nServing from: ${serveDir}`;
    } catch (error) {
      return `Failed to start web server: ${error}`;
    }
  }
}
