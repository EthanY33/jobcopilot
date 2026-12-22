// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { POST as signIn } from "@/app/api/test-mock/sign-in/route";
import { POST as claude } from "@/app/api/test-mock/anthropic-mock/v1/messages/route";

afterEach(() => vi.unstubAllEnvs());

it.each([
  ["password sign-in", signIn],
  ["fake Claude API", claude],
])("the %s for tests is a 404 in production", async (_name, post) => {
  vi.stubEnv("NODE_ENV", "production");
  const res = await post(new Request("http://localhost/x", { method: "POST", body: "{}" }));
  expect(res.status).toBe(404);
});
