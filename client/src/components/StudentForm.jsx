import React, { useState } from "react";

const emptyStudent = {
  name: "",
  email: "",
  course: "",
};

function StudentForm({ initialStudent, isDisabled, isSubmitting, onCancel, onSubmit }) {
  const [student, setStudent] = useState(() =>
    initialStudent
      ? {
          name: initialStudent.name,
          email: initialStudent.email,
          course: initialStudent.course,
        }
      : emptyStudent,
  );

  const handleChange = (event) => {
    const { name, value } = event.target;
    setStudent((currentStudent) => ({
      ...currentStudent,
      [name]: value,
    }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const wasSaved = await onSubmit(student);
    if (wasSaved) {
      setStudent(emptyStudent);
    }
  }

  return (
    <form className="student-form" onSubmit={handleSubmit}>
      <label htmlFor="name">Name</label>
      <input
        id="name"
        name="name"
        type="text"
        value={student.name}
        onChange={handleChange}
        autoComplete="name"
        disabled={isSubmitting || isDisabled}
        required
      />

      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        value={student.email}
        onChange={handleChange}
        autoComplete="email"
        disabled={isSubmitting || isDisabled}
        required
      />

      <label htmlFor="course">Course</label>
      <input
        id="course"
        name="course"
        type="text"
        value={student.course}
        onChange={handleChange}
        disabled={isSubmitting || isDisabled}
        required
      />

      <button
        className={`student-form-action ${
          initialStudent ? "student-form-action--edit" : "student-form-action--add"
        }`}
        type="submit"
        disabled={isSubmitting || isDisabled}
      >
        {isSubmitting ? "Saving..." : initialStudent ? "Save changes" : "Add student"}
      </button>
      {initialStudent && (
        <button
          className="cancel-button"
          type="button"
          onClick={onCancel}
          disabled={isSubmitting || isDisabled}
        >
          Cancel edit
        </button>
      )}
    </form>
  );
}

export default StudentForm;
