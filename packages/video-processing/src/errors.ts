export class ProcessExecutionError extends Error {
  readonly command: string;
  readonly exitCode: number | null;
  readonly signal: NodeJS.Signals | null;
  readonly stderrTail: string;
  readonly timedOut: boolean;

  constructor(params: {
    command: string;
    exitCode: number | null;
    signal: NodeJS.Signals | null;
    stderrTail: string;
    timedOut: boolean;
  }) {
    const reason = params.timedOut
      ? "timed out"
      : `exited with code ${params.exitCode ?? "null"}${params.signal ? ` (signal ${params.signal})` : ""}`;
    super(`Command "${params.command}" ${reason}`);
    this.name = "ProcessExecutionError";
    this.command = params.command;
    this.exitCode = params.exitCode;
    this.signal = params.signal;
    this.stderrTail = params.stderrTail;
    this.timedOut = params.timedOut;
  }
}

export class InvalidMediaPathError extends Error {
  constructor(path: string, reason: string) {
    super(`Invalid media path "${path}": ${reason}`);
    this.name = "InvalidMediaPathError";
  }
}
