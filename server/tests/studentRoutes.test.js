import assert from "node:assert/strict";
import { once } from "node:events";
import { after, test } from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import Student from "../models/studentModel.js";
import User from "../models/userModel.js";
import studentRoutes from "../routes/studentRoutes.js";

process.env.JWT_SECRET = "student-management-test-secret-123456";
const authUserId = "507f1f77bcf86cd799439099";
const token = jwt.sign({ ver: 0 }, process.env.JWT_SECRET, { subject: authUserId });
const students = [
  { _id: "507f1f77bcf86cd799439011", name: "Rahul", email: "r@example.test", course: "Math" },
  { _id: "507f1f77bcf86cd799439012", name: "A.* Student", email: "a@example.test", course: "Art" },
];
const originalFind = Student.find;
const originalFindById = Student.findById;
const originalFindByIdAndUpdate = Student.findByIdAndUpdate;
const originalFindByIdAndDelete = Student.findByIdAndDelete;
const originalUserFindById = User.findById;
let lastUpdate;

Student.find = async (filter) =>
  filter.name ? students.filter((student) => filter.name.test(student.name)) : students;
Student.findById = async (id) => students.find((student) => student._id === id) || null;
Student.findByIdAndUpdate = async (id, fields, options) => {
  lastUpdate = { id, fields, options };
  const student = students.find((current) => current._id === id);
  return student ? Object.assign(student, fields) : null;
};
User.findById = (id) => ({
  select: async () => (id === authUserId ? {
    _id: authUserId,
    email: "user@example.test",
    role: "user",
    authVersion: 0,
  } : null),
});
Student.findByIdAndDelete = async (id) => {
  const index = students.findIndex((student) => student._id === id);
  return index === -1 ? null : students.splice(index, 1)[0];
};

const app = express();
app.use(express.json());
app.use("/api/students", studentRoutes);
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const baseUrl = `http://127.0.0.1:${server.address().port}/api/students`;
const request = (url, options = {}) =>
  fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  });

after(async () => {
  Student.find = originalFind;
  Student.findById = originalFindById;
  Student.findByIdAndUpdate = originalFindByIdAndUpdate;
  Student.findByIdAndDelete = originalFindByIdAndDelete;
  User.findById = originalUserFindById;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("lists students and searches names case-insensitively and literally", async () => {
  let response = await request(baseUrl);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).length, 2);

  response = await request(`${baseUrl}?name=rah`);
  assert.deepEqual((await response.json()).map((student) => student.name), ["Rahul"]);

  response = await request(`${baseUrl}?name=${encodeURIComponent("A.*")}`);
  assert.deepEqual((await response.json()).map((student) => student.name), ["A.* Student"]);

  response = await request(`${baseUrl}?name=NoMatch`);
  assert.deepEqual(await response.json(), []);

  response = await request(`${baseUrl}?name=Rahul&name=Other`);
  assert.equal(response.status, 400);
});

test("retrieves a student by ID and handles invalid or missing IDs", async () => {
  let response = await request(`${baseUrl}/${students[0]._id}`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).name, "Rahul");

  response = await request(`${baseUrl}/invalid`);
  assert.equal(response.status, 400);

  response = await request(`${baseUrl}/507f1f77bcf86cd799439099`);
  assert.equal(response.status, 404);
});

test("keeps the existing create route available", async () => {
  const response = await request(baseUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(response.status, 400);
});

test("updates a student and returns the saved record", async () => {
  const id = students[0]._id;
  const response = await request(`${baseUrl}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Rahul Updated",
      email: "rahul@example.test",
      course: "Science",
      ignored: "not saved",
    }),
  });

  assert.equal(response.status, 200);
  assert.equal((await response.json()).name, "Rahul Updated");
  assert.deepEqual(lastUpdate, {
    id,
    fields: { name: "Rahul Updated", email: "rahul@example.test", course: "Science" },
    options: { new: true, runValidators: true },
  });

  const listing = await request(baseUrl);
  assert.equal((await listing.json())[0].course, "Science");
});

test("rejects invalid updates and reports missing students", async () => {
  const fields = { name: "Rahul", email: "rahul@example.test", course: "Math" };
  const update = (id, body) =>
    request(`${baseUrl}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

  assert.equal((await update("invalid", fields)).status, 400);
  assert.equal((await update(students[0]._id, { ...fields, name: "  " })).status, 400);
  assert.equal((await update(students[0]._id, { name: "Rahul" })).status, 400);
  assert.equal((await update(students[0]._id, { ...fields, course: 42 })).status, 400);
  assert.equal((await update("507f1f77bcf86cd799439099", fields)).status, 404);
});

test("deletes a student and removes it from subsequent listings", async () => {
  const id = students[0]._id;
  let response = await request(`${baseUrl}/${id}`, { method: "DELETE" });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { message: "Student deleted successfully." });

  response = await request(baseUrl);
  assert.equal((await response.json()).some((student) => student._id === id), false);

  response = await request(`${baseUrl}/${id}`, { method: "DELETE" });
  assert.equal(response.status, 404);
});

test("handles invalid IDs and database failures when deleting", async (t) => {
  let response = await request(`${baseUrl}/invalid`, { method: "DELETE" });
  assert.equal(response.status, 400);

  const deleteStub = Student.findByIdAndDelete;
  const loggedError = t.mock.method(console, "error", () => {});
  Student.findByIdAndDelete = async () => {
    throw new Error("Database unavailable");
  };

  try {
    response = await request(`${baseUrl}/${students[0]._id}`, { method: "DELETE" });
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { message: "Unable to delete student." });
    assert.equal(loggedError.mock.calls.length, 1);
  } finally {
    Student.findByIdAndDelete = deleteStub;
  }
});

test("requires a valid bearer token before accessing student records", async () => {
  let response = await fetch(baseUrl);
  assert.equal(response.status, 401);

  response = await fetch(baseUrl, {
    headers: { Authorization: "Bearer invalid-token" },
  });
  assert.equal(response.status, 401);
});
