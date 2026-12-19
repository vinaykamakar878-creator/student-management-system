import assert from "node:assert/strict";
import { once } from "node:events";
import { after, test } from "node:test";
import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import adminRoutes from "../routes/adminRoutes.js";

process.env.JWT_SECRET = "student-management-admin-test-secret-123";
const adminId = "507f1f77bcf86cd799439011";
const targetId = "507f1f77bcf86cd799439012";
const admin = {
  _id: { toString: () => adminId },
  email: "admin@example.test",
  role: "admin",
  authVersion: 0,
};
const target = {
  _id: { toString: () => targetId },
  email: "user@example.test",
  password: "old-hash",
  role: "user",
  authVersion: 0,
  save: async function save() {},
};
const originalFindById = User.findById;
const originalFind = User.find;
User.findById = (id) => ({
  select: async (fields) => {
    if (id === adminId && fields === "_id email role authVersion") {
      return admin;
    }
    if (id === targetId && fields === "_id email role authVersion") {
      return {
        _id: target._id,
        email: target.email,
        role: target.role,
        authVersion: target.authVersion,
      };
    }
    if (id === targetId && !fields) {
      return target;
    }
    return null;
  },
  then: (resolve, reject) =>
    Promise.resolve(id === targetId ? target : null).then(resolve, reject),
});
User.find = () => ({
  select: () => ({
    sort: () => ({
      lean: async () => [{
        _id: { toString: () => targetId },
        email: target.email,
        role: target.role,
        createdAt: new Date("2026-01-01T00:00:00Z"),
        lastLoginAt: new Date("2026-02-01T00:00:00Z"),
      }],
    }),
  }),
});

const app = express();
app.use(express.json());
app.use("/api/admin", adminRoutes);
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const baseUrl = `http://127.0.0.1:${server.address().port}/api/admin`;
const adminToken = jwt.sign({ ver: 0 }, process.env.JWT_SECRET, { subject: adminId });
const userToken = jwt.sign({ ver: 0 }, process.env.JWT_SECRET, { subject: targetId });

after(async () => {
  User.findById = originalFindById;
  User.find = originalFind;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("admin-only user list omits password data and password reset revokes sessions", async () => {
  let response = await fetch(`${baseUrl}/users`);
  assert.equal(response.status, 401);

  response = await fetch(`${baseUrl}/users`, {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  assert.equal(response.status, 403);

  response = await fetch(`${baseUrl}/users`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(response.status, 200);
  const listedUsers = await response.json();
  assert.equal(listedUsers[0].email, target.email);
  assert.equal(Object.hasOwn(listedUsers[0], "password"), false);

  response = await fetch(`${baseUrl}/users/${targetId}/password`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password: "new-password" }),
  });
  assert.equal(response.status, 200);
  assert.equal(target.authVersion, 1);
  assert.equal(await bcrypt.compare("new-password", target.password), true);

  response = await fetch(`${baseUrl}/users/${targetId}/password`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password: "tiny" }),
  });
  assert.equal(response.status, 400);
});
