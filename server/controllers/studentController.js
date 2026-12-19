import mongoose from "mongoose";
import {
  createStudentRecord,
  deleteStudentRecord,
  getStudentRecordById,
  getStudentRecords,
  updateStudentRecord,
} from "../services/studentService.js";

export async function createStudent(request, response) {
  const studentData = request.body;

  if (!studentData || typeof studentData !== "object" || Array.isArray(studentData)) {
    return response.status(400).json({
      message: "Request body must be a student object.",
    });
  }

  try {
    const student = await createStudentRecord(studentData);
    return response.status(201).json(student);
  } catch (error) {
    if (error instanceof Error && error.name === "ValidationError") {
      return response.status(400).json({ message: error.message });
    }

    console.error("Student creation failed:", error);
    return response.status(500).json({
      message: "Unable to create student.",
    });
  }
}

export async function getStudents(request, response) {
  const { name = "" } = request.query;

  if (typeof name !== "string") {
    return response.status(400).json({ message: "Name must be a string." });
  }

  try {
    const students = await getStudentRecords(name);
    return response.json(students);
  } catch (error) {
    console.error("Student listing failed:", error);
    return response.status(500).json({ message: "Unable to retrieve students." });
  }
}

export async function getStudentById(request, response) {
  const { id } = request.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return response.status(400).json({ message: "Invalid student ID." });
  }

  try {
    const student = await getStudentRecordById(id);

    if (!student) {
      return response.status(404).json({ message: "Student not found." });
    }

    return response.json(student);
  } catch (error) {
    console.error("Student retrieval failed:", error);
    return response.status(500).json({ message: "Unable to retrieve student." });
  }
}

export async function updateStudent(request, response) {
  const { id } = request.params;
  const studentData = request.body;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return response.status(400).json({ message: "Invalid student ID." });
  }

  if (
    !studentData ||
    typeof studentData !== "object" ||
    Array.isArray(studentData) ||
    !["name", "email", "course"].every(
      (field) => typeof studentData[field] === "string" && studentData[field].trim(),
    )
  ) {
    return response.status(400).json({
      message: "Name, email, and course are required.",
    });
  }

  try {
    const student = await updateStudentRecord(id, studentData);

    if (!student) {
      return response.status(404).json({ message: "Student not found." });
    }

    return response.json(student);
  } catch (error) {
    if (error instanceof Error && error.name === "ValidationError") {
      return response.status(400).json({ message: error.message });
    }

    console.error("Student update failed:", error);
    return response.status(500).json({ message: "Unable to update student." });
  }
}

export async function deleteStudent(request, response) {
  const { id } = request.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return response.status(400).json({ message: "Invalid student ID." });
  }

  try {
    const student = await deleteStudentRecord(id);

    if (!student) {
      return response.status(404).json({ message: "Student not found." });
    }

    return response.json({ message: "Student deleted successfully." });
  } catch (error) {
    console.error("Student deletion failed:", error);
    return response.status(500).json({ message: "Unable to delete student." });
  }
}
