import { describe, expect, it } from "vitest";
import { ProcessExecutionError } from "./errors.js";
import { runProcess } from "./safeSpawn.js";

describe("runProcess", () => {
  it("resolves with captured stdout on success", async () => {
    const result = await runProcess(process.execPath, [
      "-e",
      "process.stdout.write('hello-from-child')",
    ]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("hello-from-child");
  });

  it("rejects with ProcessExecutionError on non-zero exit code", async () => {
    await expect(
      runProcess(process.execPath, ["-e", "process.exit(2)"]),
    ).rejects.toBeInstanceOf(ProcessExecutionError);
  });

  it("rejects with timedOut=true when the process exceeds the timeout", async () => {
    const error = await runProcess(process.execPath, ["-e", "setTimeout(() => {}, 5000)"], {
      timeoutMs: 200,
    }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ProcessExecutionError);
    expect((error as ProcessExecutionError).timedOut).toBe(true);
  }, 10000);
});
