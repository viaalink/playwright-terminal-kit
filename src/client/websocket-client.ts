/**
 * WebSocket client for direct terminal communication with ttyd.
 * Built on `@viaalink/ttyd-client` using the real ttyd binary protocol and
 * `/token` + `AuthToken` handshake.
 *
 * @module client/websocket-client
 */

import { TtydSession } from "@viaalink/ttyd-client";
import { stripAnsi } from "../util/ansi.js";
import { keyToBytes } from "../util/key-codes.js";
import type { WebSocketClientConfig } from "../config/schema.js";

/** Default client configuration */
const DEFAULTS: Omit<WebSocketClientConfig, "server"> = {
  path: "/ws",
  idleTimeoutMs: 30000,
  connectTimeoutMs: 10000,
};

/** Simple sleep helper */
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/**
 * Command execution result.
 */
export interface ExecuteResult {
  /** Command output */
  output: string;
  /** Raw output with ANSI codes */
  raw: string;
  /** Whether execution timed out */
  timedOut: boolean;
}

/**
 * WebSocket client for ttyd terminal interaction.
 *
 * Delegates all ttyd protocol framing, `/token` fetching, and `AuthToken`
 * handshake to `@viaalink/ttyd-client`.
 */
export class WebSocketClient {
  private config: WebSocketClientConfig;
  private session: TtydSession | null = null;
  private outputBuffer = "";
  private messageHandler: ((data: string) => void) | null = null;

  constructor(
    config:
      | WebSocketClientConfig
      | ({ server: string } & Partial<Omit<WebSocketClientConfig, "server">>)
  ) {
    this.config = { ...DEFAULTS, ...config } as WebSocketClientConfig;
  }

  /**
   * Connect to the ttyd WebSocket server using the full ttyd handshake.
   */
  async connect(): Promise<void> {
    if (this.isConnected()) return;

    const basePath = this.normalizeBasePath(this.config.path);
    const session = new TtydSession({
      url: this.config.server,
      basePath,
      auth:
        this.config.username !== undefined && this.config.password !== undefined
          ? { username: this.config.username, password: this.config.password }
          : undefined,
      connectTimeoutMs: this.config.connectTimeoutMs,
    });

    session.on("output", (text: string) => {
      this.outputBuffer += text;
      this.messageHandler?.(text);
    });

    this.session = session;
    await session.connect();
  }

  /**
   * Disconnect from the server.
   */
  async disconnect(): Promise<void> {
    if (!this.session) return;
    await this.session.close();
    this.session = null;
  }

  /**
   * Check if connected.
   */
  isConnected(): boolean {
    return this.session?.isConnected ?? false;
  }

  /**
   * Execute a command and wait for output.
   */
  async execute(
    command: string,
    options?: { idleTimeoutMs?: number; waitForPrompt?: string | RegExp }
  ): Promise<ExecuteResult> {
    const { idleTimeoutMs = this.config.idleTimeoutMs, waitForPrompt } = options || {};

    if (!this.isConnected()) {
      throw new Error("Not connected. Call connect() first.");
    }

    this.outputBuffer = "";
    this.sendInput(command + "\r");

    let lastOutput = "";
    let lastChangeTime = Date.now();
    const startTime = Date.now();
    let matchedPrompt = false;

    while (Date.now() - startTime < idleTimeoutMs * 2) {
      await sleep(50);

      if (this.outputBuffer !== lastOutput) {
        lastOutput = this.outputBuffer;
        lastChangeTime = Date.now();

        if (waitForPrompt) {
          const content = stripAnsi(this.outputBuffer);
          if (typeof waitForPrompt === "string") {
            if (content.includes(waitForPrompt)) {
              matchedPrompt = true;
              break;
            }
          } else if (waitForPrompt.test(content)) {
            matchedPrompt = true;
            break;
          }
        }
      } else if (Date.now() - lastChangeTime >= idleTimeoutMs) {
        break;
      }
    }

    const timedOut = waitForPrompt ? !matchedPrompt : Date.now() - lastChangeTime < idleTimeoutMs;

    return {
      output: stripAnsi(this.outputBuffer),
      raw: this.outputBuffer,
      timedOut,
    };
  }

  /**
   * Send raw input to the terminal.
   */
  sendInput(data: string): void {
    if (!this.session || !this.isConnected()) {
      throw new Error("Not connected");
    }
    this.session.write(data);
  }

  /**
   * Send a key by name (e.g., "Tab", "Ctrl+C", "Enter").
   */
  sendKey(key: string): void {
    const bytes = keyToBytes(key);
    if (!this.session || !this.isConnected()) {
      throw new Error("Not connected");
    }
    this.session.write(new Uint8Array(bytes));
  }

  /**
   * Send multiple keys with optional delay between them.
   */
  async sendKeys(keys: string[], delayMs = 50): Promise<void> {
    for (const key of keys) {
      this.sendKey(key);
      await sleep(delayMs);
    }
  }

  /**
   * Set terminal window size using ttyd's RESIZE_TERMINAL ('1') command.
   */
  setWindowSize(cols: number, rows: number): void {
    if (!this.session || !this.isConnected()) {
      throw new Error("Not connected");
    }
    this.session.resize(cols, rows);
  }

  /**
   * Pause PTY output flow control.
   */
  pause(): void {
    if (!this.session || !this.isConnected()) {
      throw new Error("Not connected");
    }
    this.session.pause();
  }

  /**
   * Resume PTY output flow control.
   */
  resume(): void {
    if (!this.session || !this.isConnected()) {
      throw new Error("Not connected");
    }
    this.session.resume();
  }

  /**
   * Wait until the terminal buffer contains the given text or regex.
   */
  async waitForText(pattern: string | RegExp, timeoutMs = 10000): Promise<string> {
    if (!this.session) {
      throw new Error("Not connected");
    }
    return this.session.waitForText(pattern, timeoutMs);
  }

  /**
   * Get the accumulated output buffer.
   */
  getOutput(): string {
    return this.outputBuffer;
  }

  /**
   * Get output with ANSI stripped.
   */
  getOutputText(): string {
    return stripAnsi(this.outputBuffer);
  }

  /**
   * Clear the output buffer.
   */
  clearOutput(): void {
    this.outputBuffer = "";
    this.session?.clearBuffer();
  }

  /**
   * Set a custom message handler.
   */
  onMessage(handler: (data: string) => void): void {
    this.messageHandler = handler;
  }

  private normalizeBasePath(path?: string): string {
    if (!path || path === "/" || path === "/ws") return "";
    return path.replace(/\/ws\/?$/, "").replace(/\/+$/, "");
  }
}

/**
 * Create a connected WebSocket client.
 */
export async function createWebSocketClient(
  config:
    | WebSocketClientConfig
    | ({ server: string } & Partial<Omit<WebSocketClientConfig, "server">>)
): Promise<WebSocketClient> {
  const client = new WebSocketClient(config);
  await client.connect();
  return client;
}
