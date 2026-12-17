import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { app } from "./server.js";

// Exercise the actual JWT middleware and mounted routes; rejected requests never reach the database.
const endpoints = [
  ["POST", "/api/anime"], ["PUT", "/api/anime/1"], ["DELETE", "/api/anime/1"],
  ["POST", "/api/genres"], ["POST", "/api/seasons"],
  ["GET", "/api/admin/me"],
  ["GET", "/api/admin/capabilities"],
  ["GET", "/api/admin/anime-import?query=Frieren"],
];

test("management endpoints reject visitors, regular users, wrong identities, and expired sessions", async t => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const secret = process.env.JWT_SECRET || "jacob_super_secret_anime_jwt_key_2026_99a8b7c6d5e4f3";
  const username = process.env.ADMIN_USERNAME || "jacob";
  const cases = [
    { name: "visitor", status: 401 },
    { name: "regular user", token: jwt.sign({ username, role: "user" }, secret), status: 403 },
    { name: "wrong admin identity", token: jwt.sign({ username: `${username}-other`, role: "admin" }, secret), status: 403 },
    { name: "expired session", token: jwt.sign({ username, role: "admin" }, secret, { expiresIn: -1 }), status: 401 },
    { name: "invalid signature", token: jwt.sign({ username, role: "admin" }, "invalid-test-signature"), status: 401 },
  ];
  for (const identity of cases) {
    for (const [method, path] of endpoints) {
      for (const source of identity.token ? ["bearer", "cookie"] : ["anonymous"]) {
        const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
          method,
          headers: {
            ...(source === "bearer" ? { Authorization: `Bearer ${identity.token}` } : {}),
            ...(source === "cookie" ? { Cookie: `jacob_token=${identity.token}` } : {}),
          },
        });
        assert.equal(response.status, identity.status, `${identity.name} via ${source}: ${method} ${path}`);
      }
    }
  }
});
