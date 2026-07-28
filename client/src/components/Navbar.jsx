import { Link } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

function Navbar() {
  const { user, logout } = useContext(AuthContext);

  return (
    <nav className="navbar navbar-expand-lg navbar-dark navbar-temple shadow-sm">
      <div className="container">

        <Link className="navbar-brand fw-bold" to="/">
          🛕 DarshanEase
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav ms-auto align-items-center gap-2">

            <li className="nav-item">
              <Link className="nav-link text-white" to="/">
                Home
              </Link>
            </li>

            {user?.role === "USER" && (
              <li className="nav-item">
                <Link className="nav-link text-white" to="/my-bookings">
                  My Bookings
                </Link>
              </li>
            )}

            {user?.role === "ORGANIZER" && (
              <>
                <li className="nav-item">
                  <Link className="nav-link text-white" to="/organizer">
                    Dashboard
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link text-white" to="/organizer-slots">
                    Manage Slots
                  </Link>
                </li>
              </>
            )}

            {user?.role === "ADMIN" && (
              <li className="nav-item">
                <Link className="nav-link text-white" to="/admin">
                  Admin Dashboard
                </Link>
              </li>
            )}

            {user ? (
              <li className="nav-item">
                <button
                  className="btn btn-sm btn-light"
                  onClick={logout}
                >
                  Logout
                </button>
              </li>
            ) : (
              <li className="nav-item">
                <Link className="btn btn-sm btn-warning" to="/login">
                  Login
                </Link>
              </li>
            )}

          </ul>
        </div>

      </div>
    </nav>
  );
}

export default Navbar;