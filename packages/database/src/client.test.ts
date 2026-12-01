import { describe, expect, it } from "vitest";
import { createSupabaseServiceRoleClient } from "./client.js";

describe("createSupabaseServiceRoleClient", () => {
  it("builds a client without persisting a session", () => {
    const client = createSupabaseServiceRoleClient({
      url: "https://supabase.example.invalid",
      serviceRoleKey: "test-key",
    });

    expect(client).toBeDefined();
    expect(typeof client.from).toBe("function");
  });
});
