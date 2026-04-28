function timestamp(): string {
  return new Date().toISOString().slice(11, 23);
}

export type LogLevel = "debug" | "info" | "warn" | "error";

export function createLogger(prefix: string, level: LogLevel = "debug") {
  const levels: LogLevel[] = ["debug", "info", "warn", "error"];
  const currentLevel = levels.indexOf(level);

  const shouldLog = (msgLevel: LogLevel): boolean =>
    levels.indexOf(msgLevel) >= currentLevel;

  const noop = (..._args: unknown[]) => {};

  if (typeof process !== "undefined" && process.env?.NODE_ENV === "test") {
    return { debug: noop, info: noop, warn: noop, error: noop };
  }

  const format = (msgLevel: string, ...args: unknown[]): string[] => {
    const label = msgLevel.toUpperCase().padEnd(5);
    return [`${timestamp()} [${label}] [${prefix}]`, ...args.map((a) => (typeof a === "object" ? String(a) : String(a)))];
  };

  return {
    debug: (...args: unknown[]) =>
      shouldLog("debug") && console.debug(...format("debug", ...args)),
    info: (...args: unknown[]) =>
      shouldLog("info") && console.info(...format("info", ...args)),
    warn: (...args: unknown[]) =>
      shouldLog("warn") && console.warn(...format("warn", ...args)),
    error: (...args: unknown[]) =>
      shouldLog("error") && console.error(...format("error", ...args)),
  };
}

export type Logger = ReturnType<typeof createLogger>;
