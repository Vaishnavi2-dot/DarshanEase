import { useEffect, useState } from "react";
import API from "../api/axios";
import { Link } from "react-router-dom";

function Temples() {
  const [temples, setTemples] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const fetchTemples = async () => {
      try {
        const { data } = await API.get("/temples");
        setTemples(data);
      } catch (err) {
        console.error(err);
        setError("Failed to load temples. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchTemples();
  }, []);

  const filteredTemples = temples.filter((temple) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      temple.templeName?.toLowerCase().includes(q) ||
      temple.location?.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="container mt-5 text-center">
        <div className="spinner-border" style={{ color: "var(--maroon)" }}></div>
        <p className="mt-2">Loading temples...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mt-5 text-center">
        <div className="alert alert-danger">{error}</div>
      </div>
    );
  }

  return (
    <div>
      {/* Hero Section */}
      <div className="hero-temple text-center">
        <div className="container position-relative">
          <h1 className="font-display">DarshanEase</h1>
          <p className="lead mb-0">
            Book your temple darshan slots easily and securely
          </p>

          <div className="hero-search">
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                placeholder="Search by temple name or city..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button className="btn" type="button">
                <i className="bi bi-search"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Temples Section */}
      <div className="container">
        <h2 className="text-center font-display mt-5" style={{ color: "var(--maroon)" }}>
          Available Temples
        </h2>
        <div className="gold-divider"><span></span></div>

        {temples.length === 0 && (
          <div className="alert alert-info text-center">
            No temples available at the moment.
          </div>
        )}

        {temples.length > 0 && filteredTemples.length === 0 && (
          <div className="alert alert-info text-center">
            No temples match "{query}". Try a different name or city.
          </div>
        )}

        <div className="row g-4 pb-5">
          {filteredTemples.map((temple) => (
            <div className="col-md-4 mb-3" key={temple._id}>
              <div className="card temple-card shadow border-0 h-100">
                <div className="temple-card-img-wrap">
                  <img
                    src={temple.imageUrl || "https://images.unsplash.com/photo-1595844730298-b960ff86cf50?auto=format&fit=crop&q=80&w=800"}
                    alt={temple.templeName}
                  />
                </div>
                <div className="card-body d-flex flex-column">
                  <h5 className="card-title fw-bold">
                    {temple.templeName}
                  </h5>

                  <p className="text-muted mb-1">
                    <i className="bi bi-geo-alt-fill me-1" style={{ color: "var(--saffron)" }}></i>
                    {temple.location}
                  </p>

                  <p className="text-muted">
                    <i className="bi bi-clock-fill me-1" style={{ color: "var(--saffron)" }}></i>
                    {temple.darshanStartTime} - {temple.darshanEndTime}
                  </p>

                  <Link
                    to={`/temple/${temple._id}`}
                    className="btn btn-outline-brand mt-auto"
                  >
                    View Available Slots
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export default Temples;
