// Stands in for Supabase Auth, so the app runs without a Supabase project.
// "Continue with Google" signs in the owner. "Continue with GitHub" signs in a
// stranger, who isn't in AUTH_ALLOWED_EMAILS and has to be turned away.
import { createServer } from "node:http";

const person = (id, email) => ({
  id, email, aud: "authenticated", role: "authenticated",
  app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z",
});
// The access token, the refresh token and the OAuth code are all just the name.
const people = {
  owner: person("00000000-0000-4000-8000-000000000001", "e2e@jobcopilot.test"),
  stranger: person("00000000-0000-4000-8000-000000000002", "stranger@example.com"),
};
const session = (name) => ({
  access_token: name, refresh_token: name, token_type: "bearer", expires_in: 86400, user: people[name],
});

createServer(async (req, res) => {
  const reply = (status, body, headers = {}) => {
    res.writeHead(status, {
      // The browser calls this itself when you sign out, from another port.
      "access-control-allow-origin": "*",
      "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
      "content-type": "application/json", ...headers,
    });
    res.end(JSON.stringify(body));
  };
  const url = new URL(req.url, "http://127.0.0.1:54321");
  let text = "";
  for await (const chunk of req) text += chunk;
  const body = text ? JSON.parse(text) : {};

  switch (`${req.method} ${url.pathname.replace(/^\/auth\/v1/, "").replace(/(users)\/.*/, "$1")}`) {
    case "GET /authorize": {
      const back = new URL(url.searchParams.get("redirect_to"));
      back.searchParams.set("code", url.searchParams.get("provider") === "google" ? "owner" : "stranger");
      return reply(302, {}, { location: back.href });
    }
    case "POST /token": {
      const signedIn = body.email === people.owner.email && body.password === process.env.E2E_PASSWORD;
      const name = body.auth_code ?? body.refresh_token ?? (signedIn && "owner");
      return people[name] ? reply(200, session(name)) : reply(400, { error_code: "invalid_credentials", msg: "Invalid login credentials" });
    }
    case "GET /user": {
      const user = people[req.headers.authorization?.replace("Bearer ", "")];
      return user ? reply(200, user) : reply(401, { error_code: "bad_jwt", msg: "invalid JWT" });
    }
    // The Playwright setup looks its account up and resets the password.
    case "GET /admin/users": return reply(200, { users: [people.owner] });
    case "PUT /admin/users": return reply(200, people.owner);
    case "POST /logout":
    case "OPTIONS /logout": return reply(200, {});
    default: return reply(404, { msg: `the stand-in has no ${req.method} ${url.pathname}` });
  }
}).listen(54321, "127.0.0.1");
