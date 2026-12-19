import React, { useEffect, useRef, useState } from "react";
import kleLogo from "../assets/kle-student-management-logo.svg";

export const appName = "Student Management System";

function Header({ title, user, onLogout, currentPath }) {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const emailName = user?.email.split("@")[0].replace(/[._-]+/g, " ") || "";
  const displayName = emailName.replace(/\b\w/g, (letter) => letter.toUpperCase());
  const nameParts = displayName.split(/\s+/).filter(Boolean);
  const initials = (nameParts.length > 1
    ? `${nameParts[0][0]}${nameParts[1][0]}`
    : displayName.slice(0, 2)
  ).toUpperCase() || "U";

  useEffect(() => {
    if (!isProfileMenuOpen) {
      return undefined;
    }

    function handlePointerDown(event) {
      if (!profileMenuRef.current?.contains(event.target)) {
        setIsProfileMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsProfileMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProfileMenuOpen]);

  return (
    <header className="site-header">
      <div className="header-shell">
        <div className="header-top">
          <div className="header-brand">
            <img className="brand-logo" src={kleLogo} alt="" aria-hidden="true" />
            <h1>{title}</h1>
          </div>
          {user && (
            <div className="profile-menu" ref={profileMenuRef}>
              <button
                type="button"
                className="profile-trigger"
                aria-label={`Open profile menu for ${displayName}`}
                aria-expanded={isProfileMenuOpen}
                aria-controls="profile-dropdown"
                onClick={() => setIsProfileMenuOpen((isOpen) => !isOpen)}
              >
                <span className="profile-avatar" aria-hidden="true">{initials}</span>
                <span className="profile-trigger-name">{displayName}</span>
                <span className="profile-chevron" aria-hidden="true" />
              </button>
              {isProfileMenuOpen && (
                <div className="profile-dropdown" id="profile-dropdown">
                  <div className="profile-summary">
                    <span className="profile-avatar profile-avatar--large" aria-hidden="true">
                      {initials}
                    </span>
                    <div className="profile-details">
                      <strong>{displayName}</strong>
                      <span>{user.email}</span>
                      <span className="profile-role">
                        {user.role === "admin" ? "Administrator" : "User"}
                      </span>
                    </div>
                  </div>
                  <div className="profile-dropdown-links">
                    <a
                      href="/account"
                      aria-current={currentPath === "/account" ? "page" : undefined}
                      onClick={() => setIsProfileMenuOpen(false)}
                    >
                      Profile and password
                    </a>
                  </div>
                  <button
                    type="button"
                    className="profile-sign-out"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onLogout();
                    }}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        <nav className="site-nav" aria-label="Main navigation">
          {user && (
            <a href="/" aria-current={currentPath === "/" ? "page" : undefined}>
              Dashboard
            </a>
          )}
          <a href="/learn" aria-current={currentPath === "/learn" ? "page" : undefined}>
            Learn from this project
          </a>
          {user && (
            <a href="/account" aria-current={currentPath === "/account" ? "page" : undefined}>
              Account
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Header;

