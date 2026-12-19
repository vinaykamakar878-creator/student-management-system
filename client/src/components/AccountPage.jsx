import React, { useState } from "react";

const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

function ratePassword(password) {
  const checks = [
    password.length >= 8,
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const label = score <= 1 ? "Weak" : score <= 3 ? "Fair" : score === 4 ? "Good" : "Strong";
  return { score, label };
}

function AccountPage({ token, onPasswordChanged }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const passwordRating = ratePassword(newPassword);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFeedback("");

    if (newPassword !== confirmPassword) {
      setError("The new password and confirmation do not match.");
      return;
    }
    if (!apiUrl) {
      setError("Set VITE_API_URL in the client environment to connect to the API.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${apiUrl}/auth/change-password`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || `Request failed with status ${response.status}.`);
      }

      onPasswordChanged(result);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setFeedback(result.message);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to change password.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="account-page" aria-labelledby="account-heading">
      <p className="eyebrow">Account settings</p>
      <h2 id="account-heading">Change your password</h2>
      <p className="description">
        Use the password provided by your administrator as your current password, then choose a
        private password. Changing it signs out your other active sessions.
      </p>
      {error && <p className="feedback feedback--error" role="alert">{error}</p>}
      {feedback && <p className="feedback feedback--success" role="status">{feedback}</p>}
      <form className="student-form" onSubmit={handleSubmit}>
        <label htmlFor="current-password">Current password</label>
        <input
          id="current-password"
          type="password"
          autoComplete="current-password"
          maxLength={72}
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
        />
        <label htmlFor="new-password">New password</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          aria-describedby="password-strength"
          required
        />
        <div
          id="password-strength"
          className={`password-strength password-strength--${passwordRating.label.toLowerCase()}`}
          role="status"
          aria-live="polite"
          aria-label={`Password strength: ${newPassword ? passwordRating.label : "not entered"}`}
        >
          <div className="password-strength-track" aria-hidden="true">
            <span style={{ width: `${(passwordRating.score / 5) * 100}%` }} />
          </div>
          <span>
            {newPassword
              ? `Strength: ${passwordRating.label}`
              : "Enter a password to see its strength"}
          </span>
        </div>
        <p className="password-guidance">
          Use at least 8 characters. A longer password with mixed case, numbers, and symbols rates
          stronger.
        </p>
        <label htmlFor="confirm-password">Confirm new password</label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Change password"}
        </button>
      </form>
    </section>
  );
}

export default AccountPage;
