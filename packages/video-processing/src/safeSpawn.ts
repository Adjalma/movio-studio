import { spawn } from "node:child_process";
import { ProcessExecutionError } from "./errors.js";
import { maskSensitiveText, truncateLog } from "./logMask.js";

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000;
const MAX_CAPTURED_LOG_CHARS = 8000;

export interface RunProcessOptions {
  /** Working directory for the child process. */
  cwd?: string;
  /** Kills the process and rejects if it runs longer than this. Defaults to 5 minutes. */
  timeoutMs?: number;
  /** Called with each masked stdout/stderr chunk as it arrives, for live progress parsing. */
  onOutput?: (chunk: string, stream: "stdout" | "stderr") => void;
}

export interface RunProcessResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

/**
 * Runs an external binary safely: argument array only (never a shell
 * string), no shell interpolation, bounded output capture, and a hard
 * timeout. This is the only sanctioned way to invoke ffmpeg/ffprobe in this
 * codebase — never child_process.exec() and never `shell: true`.
 */
export function runProcess(
  command: string,
  args: string[],
  options: RunProcessOptions = {},
): Promise<RunProcessResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    child.stdout.on("data", (data: Buffer) => {
      const text = maskSensitiveText(data.toString("utf8"));
      stdout = truncateLog(stdout + text, MAX_CAPTURED_LOG_CHARS);
      options.onOutput?.(text, "stdout");
    });

    child.stderr.on("data", (data: Buffer) => {
      const text = maskSensitiveText(data.toString("utf8"));
      stderr = truncateLog(stderr + text, MAX_CAPTURED_LOG_CHARS);
      options.onOutput?.(text, "stderr");
    });

    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });

    child.on("close", (exitCode, signal) => {
      clearTimeout(timer);

      if (timedOut || exitCode !== 0) {
        reject(
          new ProcessExecutionError({
            command: `${command} ${args.join(" ")}`,
            exitCode,
            signal,
            stderrTail: stderr.slice(-2000),
            timedOut,
          }),
        );
        return;
      }

      resolve({ stdout, stderr, exitCode });
    });
  });
}
