import { useEffect, useState } from "react";
import API from "../api/axios";

function OrganizerDashboard() {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const { data } = await API.get("/organizer/stats");
      setStats(data);
    };

    const fetchBookings = async () => {
      try {
        const { data } = await API.get("/organizer/bookings");
        setBookings(data);
      } catch (error) {
        console.error("Failed to load bookings:", error);
      } finally {
        setBookingsLoading(false);
      }
    };

    fetchStats();
    fetchBookings();
  }, []);

  if (!stats) return <p>Loading...</p>;

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-5 border-bottom pb-3">
        <h2 className="fw-bold text-primary mb-0">Organizer Dashboard</h2>
        <span className="badge bg-primary fs-6 px-3 py-2 rounded-pill shadow-sm">Welcome Back</span>
      </div>

      <div className="row g-4">
        {[
          { title: "My Temples", value: stats.totalTemples, icon: "bi-building", color: "text-primary", bg: "bg-primary" },
          { title: "Total Slots", value: stats.totalSlots, icon: "bi-calendar-event", color: "text-info", bg: "bg-info" },
          { title: "Total Bookings", value: stats.totalBookings, icon: "bi-people", color: "text-warning", bg: "bg-warning" },
          { title: "Revenue Generated", value: `₹${stats.totalRevenue}`, icon: "bi-cash-stack", color: "text-success", bg: "bg-success" }
        ].map((item, index) => (
          <div className="col-md-6 col-lg-3" key={index}>
            <div className="card shadow-sm border-0 h-100 rounded-4 overflow-hidden position-relative">
              <div className={`position-absolute top-0 start-0 w-100 p-1 ${item.bg}`} style={{ opacity: 0.1, height: "100%" }}></div>
              <div className="card-body p-4 d-flex flex-column align-items-center justify-content-center z-1 text-center">
                <div className={`rounded-circle p-3 mb-3 bg-light shadow-sm d-flex align-items-center justify-content-center`} style={{ width: "60px", height: "60px" }}>
                  <i className={`bi ${item.icon} fs-3 ${item.color}`}></i>
                </div>
                <h6 className="text-secondary fw-bold text-uppercase tracking-wide mb-2" style={{ letterSpacing: "1px", fontSize: "0.8rem" }}>{item.title}</h6>
                <h2 className={`fw-bolder mb-0 ${item.color}`}>
                  {item.value}
                </h2>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Booking Details */}
      <div className="card shadow-sm border-0 mt-5 rounded-4">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-3">
            <i className="bi bi-journal-text text-primary me-2"></i>
            Booking Details
          </h5>

          {bookingsLoading && <p className="text-muted">Loading bookings...</p>}

          {!bookingsLoading && bookings.length === 0 && (
            <div className="alert alert-info mb-0">
              <i className="bi bi-info-circle me-2"></i>
              No bookings yet for your temple(s).
            </div>
          )}

          {!bookingsLoading && bookings.length > 0 && (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Devotee</th>
                    <th>Temple</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Seats</th>
                    <th>Amount</th>
                    <th>Booked On</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td>
                        <div className="fw-semibold">{b.userName}</div>
                        <div className="text-muted small">{b.userEmail}</div>
                      </td>
                      <td>{b.templeName}</td>
                      <td>{b.date ? new Date(b.date).toLocaleDateString() : "N/A"}</td>
                      <td>{b.startTime} - {b.endTime}</td>
                      <td className="text-center">{b.numberOfSeats}</td>
                      <td className="fw-semibold text-success">₹{b.totalAmount}</td>
                      <td className="text-muted small">
                        {b.bookedAt ? new Date(b.bookedAt).toLocaleString() : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default OrganizerDashboard;
