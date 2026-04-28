import * as http from "http";

export interface CookieServerInfo {
  port: number;
  url: string;
}

export class CookieReceiverServer {
  private server: http.Server | null = null;
  private port = 34567;
  private onCookie: ((cookie: string) => void) | null = null;

  start(onCookie: (cookie: string) => void): Promise<CookieServerInfo> {
    this.onCookie = onCookie;

    return new Promise((resolve, reject) => {
      this.server = http.createServer((req, res) => {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");

        if (req.method === "OPTIONS") {
          res.writeHead(204);
          res.end();
          return;
        }

        if (req.method === "POST" && req.url === "/cookie") {
          let body = "";
          req.on("data", (chunk) => {
            body += chunk.toString();
          });
          req.on("end", () => {
            res.writeHead(200, { "Content-Type": "text/plain" });
            res.end("ok");
            if (body && body.length > 10) {
              this.onCookie?.(body.trim());
            }
          });
        } else if (req.method === "GET" && req.url === "/health") {
          res.writeHead(200, { "Content-Type": "text/plain" });
          res.end("ok");
        } else {
          res.writeHead(404);
          res.end();
        }
      });

      const tryListen = (port: number) => {
        this.server?.listen(port, "0.0.0.0", () => {
          this.port = port;
          resolve({ port, url: `http://127.0.0.1:${port}/cookie` });
        });
        this.server?.on("error", (err: NodeJS.ErrnoException) => {
          if (err.code === "EADDRINUSE" && port < 34600) {
            tryListen(port + 1);
          } else {
            reject(err);
          }
        });
      };

      tryListen(this.port);
    });
  }

  stop(): void {
    if (this.server) {
      this.server.close();
      this.server = null;
    }
  }

  getUrl(): string | null {
    return this.port ? `http://127.0.0.1:${this.port}/cookie` : null;
  }
}
