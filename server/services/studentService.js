import Student from "../models/studentModel.js";

export async function createStudentRecord(studentData) {
  return Student.create(studentData);
}

export async function getStudentRecords(name) {
  const searchName = name.trim();
  const escapedName = searchName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const filter = searchName ? { name: new RegExp(escapedName, "i") } : {};

  return Student.find(filter);
}

export async function getStudentRecordById(id) {
  return Student.findById(id);
}

export async function updateStudentRecord(id, studentData) {
  const { name, email, course } = studentData;
  return Student.findByIdAndUpdate(
    id,
    { name, email, course },
    { new: true, runValidators: true },
  );
}

export async function deleteStudentRecord(id) {
  return Student.findByIdAndDelete(id);
}
