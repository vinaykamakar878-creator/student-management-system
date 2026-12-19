import React, { useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import StudentForm from "./StudentForm.jsx";

function StudentModal({
  isOpen,
  initialStudent,
  formKey,
  isDisabled,
  isSubmitting,
  feedback,
  onClose,
  onSubmit,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [isOpen]);

  function handleCancel(event) {
    event.preventDefault();
    if (isSubmitting || isDisabled) {
      return;
    }
    onClose();
  }

  function handleBackdropClick(event) {
    if (!isSubmitting && !isDisabled && event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="student-dialog"
      aria-labelledby="student-dialog-heading"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <div className="student-dialog-content">
        <div className="student-dialog-header">
          <div>
            <p className="eyebrow">Student record</p>
            <h2 id="student-dialog-heading">
              {initialStudent ? "Edit student" : "Add a student"}
            </h2>
          </div>
          <button
            type="button"
            className="dialog-close-button"
            onClick={onClose}
            disabled={isSubmitting || isDisabled}
            aria-label="Close student form"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>
        {feedback && (
          <p
            className={`feedback feedback--${feedback.type}`}
            role={feedback.type === "error" ? "alert" : "status"}
          >
            {feedback.message}
          </p>
        )}
        <StudentForm
          key={formKey}
          initialStudent={initialStudent}
          isDisabled={isDisabled}
          isSubmitting={isSubmitting}
          onCancel={onClose}
          onSubmit={onSubmit}
        />
      </div>
    </dialog>
  );
}

export default StudentModal;
