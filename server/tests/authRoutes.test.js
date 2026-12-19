import assert from "node:assert/strict";
import { once } from "node:events";
import { after, test } from "node:test";
import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import authRoutes from "../routes/authRoutes.js";

process.env.JWT_SECRET = "student-management-auth-test-secret-123";
const originalCreate = User.create;
const originalFindOne = User.findOne;
const originalFindById = User.findById;
const users = new Map();
let currentId = "507f1f77bcf86cd799439011";

User.create = async (fields) => {
  if (users.has(fields.email)) {
    const error = new Error("Duplicate email");
    error.code = 11000;
    throw error;
  }
  const user = {
    _id: { toString: () => currentId },
    ...fields,
    role: fields.role || "user",
    authVersion: 0,
    lastLoginAt: null,
    save: async function save() {},
  };
  users.set(fields.email, user);
  return user;
};
User.findOne = (filter) => ({
  select: async () => users.get(filter.email) || null,
});
User.findById = (id) => ({
  select: async (fields) => {
    const user = [...users.values()].find((current) => current._id.toString() === id);
    if (!user) {
      return null;
    }
    if (fields === "+password") {
      return user;
    }
    return {
          _id: user._id,
          email: user.email,
          role: user.role,
          authVersion: user.authVersion,
        };
  },
});

const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const baseUrl = `http://127.0.0.1:${server.address().port}/api/auth`;

after(async () => {
  User.create = originalCreate;
  User.findOne = originalFindOne;
  User.findById = originalFindById;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("registers standard users, rejects invalid and duplicate accounts, and supports login", async () => {
  let response = await fetch(`${baseUrl}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "  PERSON@example.test ",
      password: "correct-horse",
      role: "admin",
    }),
  });
  assert.equal(response.status, 201);
  const registration = await response.json();
  assert.equal(registration.user.email, "person@example.test");
  assert.equal(registration.user.role, "user");
  assert.equal(registration.user.lastLoginAt, null);
  assert.notEqual(users.get("person@example.test").password, "correct-horse");
  assert.equal(await bcrypt.compare("correct-horse", users.get("person@example.test").password), true);

  response = await fetch(`${baseUrl}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "bad-email", password: "short" }),
  });
  assert.equal(response.status, 400);

  response = await fetch(`${baseUrl}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "person@example.test", password: "correct-horse" }),
  });
  assert.equal(response.status, 409);

  response = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "PERSON@example.test", password: "wrong-password" }),
  });
  assert.equal(response.status, 401);

  response = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "PERSON@example.test", password: "x".repeat(73) }),
  });
  assert.equal(response.status, 400);

  response = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "PERSON@example.test", password: "correct-horse" }),
  });
  assert.equal(response.status, 200);
  const login = await response.json();
  assert.equal(login.user.role, "user");
  assert.ok(login.user.lastLoginAt);
  assert.equal(jwt.verify(login.token, process.env.JWT_SECRET).sub, currentId);

  response = await fetch(`${baseUrl}/change-password`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${login.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      currentPassword: "wrong-current",
      newPassword: "new-Password9!",
    }),
  });
  assert.equal(response.status, 401);

  response = await fetch(`${baseUrl}/change-password`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${login.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      currentPassword: "correct-horse",
      newPassword: "new-Password9!",
    }),
  });
  assert.equal(response.status, 200);
  const changedPassword = await response.json();
  assert.equal(changedPassword.user.email, "person@example.test");
  assert.equal(jwt.verify(changedPassword.token, process.env.JWT_SECRET).ver, 1);
  assert.equal(await bcrypt.compare("new-Password9!", users.get("person@example.test").password), true);

  response = await fetch(`${baseUrl}/me`, {
    headers: { Authorization: `Bearer ${login.token}` },
  });
  assert.equal(response.status, 401);

  response = await fetch(`${baseUrl}/me`, {
    headers: { Authorization: `Bearer ${changedPassword.token}` },
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).user.email, "person@example.test");

  response = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "PERSON@example.test", password: "new-Password9!" }),
  });
  assert.equal(response.status, 200);

  response = await fetch(`${baseUrl}/me`);
  assert.equal(response.status, 401);
});
