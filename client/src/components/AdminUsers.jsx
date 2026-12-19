import React, { useEffect, useState } from "react";

const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

function AdminUsers({ token }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [activeUserId, setActiveUserId] = useState("");
  const [password, setPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`${apiUrl}/admin/users`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || `Request failed with status ${response.status}.`);
        }
        setUsers(result);
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load users.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (apiUrl) {
      loadUsers();
    } else {
      setLoading(false);
      setError("Set VITE_API_URL in the client environment to connect to the API.");
    }
    return () => controller.abort();
  }, [token, reloadCount]);

  async function handleResetPassword(event, user) {
    event.preventDefault();
    setError("");
    setFeedback("");
    setIsSaving(true);
    try {
      const response = await fetch(`${apiUrl}/admin/users/${user.id}/password`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || `Request failed with status ${response.status}.`);
      }
      setFeedback(`Password reset for ${user.email}. Their existing sessions have been signed out.`);
      setPassword("");
      setActiveUserId("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to reset password.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="admin-panel" aria-labelledby="admin-users-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Administration</p>
          <h2 id="admin-users-heading">User accounts</h2>
        </div>
        <button type="button" onClick={() => setReloadCount((count) => count + 1)}>
          Refresh
        </button>
      </div>
      <p className="description">
        Review account roles and sign-in activity. Passwords are never displayed; set a new
        password to help a user regain access.
      </p>
      {error && <p className="feedback feedback--error" role="alert">{error}</p>}
      {feedback && <p className="feedback feedback--success" role="status">{feedback}</p>}
      {loading && <p role="status">Loading users...</p>}
      {!loading && !error && users.length === 0 && <p>No registered users yet.</p>}
      {!loading && users.length > 0 && (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Joined</th>
                <th scope="col">Last login</th>
                <th scope="col">Password</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}</td>
                  <td>
                    {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "Never"}
                  </td>
                  <td>
                    {activeUserId === user.id ? (
                      <form
                        className="reset-password-form"
                        onSubmit={(event) => handleResetPassword(event, user)}
                      >
                        <label className="visually-hidden" htmlFor={`reset-${user.id}`}>
                          New password for {user.email}
                        </label>
                        <input
                          id={`reset-${user.id}`}
                          type="password"
                          minLength={8}
                          maxLength={72}
                          autoComplete="new-password"
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          required
                        />
                        <button type="submit" disabled={isSaving}>
                          {isSaving ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveUserId("");
                            setPassword("");
                          }}
                          disabled={isSaving}
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveUserId(user.id);
                          setFeedback("");
                        }}
                      >
                        Reset password
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default AdminUsers;
