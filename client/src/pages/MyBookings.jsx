import { useEffect, useState } from "react";
import API from "../api/axios";

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Itinerary state, keyed by booking ID so each card's panel is independent
  const [itineraries, setItineraries] = useState({});
  const [itineraryLoading, setItineraryLoading] = useState({});
  const [expandedBooking, setExpandedBooking] = useState(null);

  const fetchBookings = async () => {
    try {
      const { data } = await API.get("/bookings/my");
      setBookings(data);
    } catch (error) {
      console.error(error);
      alert("Failed to load bookings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const cancelBooking = async (bookingId) => {
    try {
      await API.delete(`/bookings/${bookingId}`);
      alert("Booking cancelled");
      fetchBookings();
    } catch (error) {
      console.error(error);
      alert("Cancellation failed");
    }
  };

  const downloadReceipt = async (bookingId) => {
    try {
      const response = await API.get(`/bookings/${bookingId}/receipt`, {
        responseType: "blob"
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `darshan_receipt_${bookingId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Receipt download failed:", error);
      alert("Failed to download receipt.");
    }
  };

  const togglePlanVisit = async (booking) => {
    const bookingId = booking._id;

    if (expandedBooking === bookingId) {
      setExpandedBooking(null);
      return;
    }

    setExpandedBooking(bookingId);

    // Already fetched — no need to call the API again
    if (itineraries[bookingId]) return;

    const templeId = booking.slotId?.templeId?._id;
    if (!templeId) return;

    setItineraryLoading((prev) => ({ ...prev, [bookingId]: true }));

    try {
      const { data } = await API.get(`/temples/${templeId}/itinerary`, {
        params: { time: booking.slotId?.startTime }
      });
      setItineraries((prev) => ({ ...prev, [bookingId]: data }));
    } catch (error) {
      console.error("Itinerary fetch failed:", error);
      setItineraries((prev) => ({
        ...prev,
        [bookingId]: { available: false, message: "Couldn't load suggestions right now." }
      }));
    } finally {
      setItineraryLoading((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

  if (loading) return <p className="text-center mt-5">Loading bookings...</p>;

  return (
    <div className="container py-5">
      <h2 className="mb-4 fw-bold text-primary border-bottom pb-3">My Scheduled Darshans</h2>

      {bookings.length === 0 && (
        <div className="alert alert-info shadow-sm">
          <i className="bi bi-info-circle me-2"></i> You have no active bookings right now.
        </div>
      )}

      <div className="row g-4">
        {bookings.map((booking) => {
          const isExpanded = expandedBooking === booking._id;
          const itinerary = itineraries[booking._id];
          const isItineraryLoading = itineraryLoading[booking._id];

          return (
            <div className="col-md-6" key={booking._id}>
              <div className="card shadow-sm border-0 h-100 rounded-4 overflow-hidden">
                <div className="card-header bg-primary text-white py-3 border-0">
                  <h5 className="fw-bold mb-0">
                    {booking.slotId?.templeId?.templeName || "Unknown Temple"}
                  </h5>
                </div>
                <div className="card-body p-4 bg-light">
                  <div className="d-flex justify-content-between align-items-center mb-3 border-bottom pb-2">
                    <span className="text-secondary fw-semibold">
                      📅 {new Date(booking.slotId?.date).toDateString()}
                    </span>
                    <span className="badge bg-success rounded-pill px-3 py-2">Confirmed</span>
                  </div>

                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="text-dark fs-5">
                      ⌚ {booking.slotId?.startTime} - {booking.slotId?.endTime}
                    </span>
                    <span className="fw-bold fs-4 text-primary">
                      ₹{booking.totalAmount}
                    </span>
                  </div>

                  <p className="text-muted small mb-3">
                    Seats Reserved: <span className="fw-bold text-dark">{booking.numberOfSeats}</span>
                  </p>

                  <div className="d-flex gap-2 mb-2">
                    <button
                      className="btn btn-outline-primary rounded-pill fw-bold flex-fill"
                      onClick={() => downloadReceipt(booking._id)}
                    >
                      <i className="bi bi-download me-1"></i> Receipt
                    </button>
                    <button
                      className="btn btn-outline-success rounded-pill fw-bold flex-fill"
                      onClick={() => togglePlanVisit(booking)}
                    >
                      <i className="bi bi-map me-1"></i> {isExpanded ? "Hide Plan" : "Plan Visit"}
                    </button>
                  </div>

                  <button
                    className="btn btn-outline-danger w-100 rounded-pill fw-bold mb-3"
                    onClick={() => cancelBooking(booking._id)}
                  >
                    Cancel Booking
                  </button>

                  {isExpanded && (
                    <div className="border-top pt-3 mt-2">
                      {isItineraryLoading && (
                        <p className="text-muted small mb-0">Finding nearby suggestions...</p>
                      )}

                      {!isItineraryLoading && itinerary && !itinerary.available && (
                        <p className="text-muted small mb-0">
                          <i className="bi bi-info-circle me-1"></i>{itinerary.message}
                        </p>
                      )}

                      {!isItineraryLoading && itinerary?.available && (
                        <div>
                          <p className="small fw-semibold text-secondary mb-2">
                            {itinerary.intro}
                          </p>

                          {itinerary.attractions?.length > 0 && (
                            <div className="mb-3">
                              <h6 className="small fw-bold text-uppercase text-muted mb-2">
                                <i className="bi bi-camera me-1"></i>Nearby Attractions
                              </h6>
                              {itinerary.attractions.map((place, i) => (
                                <div key={i} className="small mb-1 d-flex justify-content-between">
                                  <span>{place.name}</span>
                                  <span className="text-muted">{(place.distanceMeters / 1000).toFixed(1)} km</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {itinerary.food?.length > 0 && (
                            <div className="mb-3">
                              <h6 className="small fw-bold text-uppercase text-muted mb-2">
                                <i className="bi bi-cup-hot me-1"></i>Food &amp; Refreshments
                              </h6>
                              {itinerary.food.map((place, i) => (
                                <div key={i} className="small mb-1 d-flex justify-content-between">
                                  <span>{place.name}</span>
                                  <span className="text-muted">{(place.distanceMeters / 1000).toFixed(1)} km</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {itinerary.worship?.length > 0 && (
                            <div>
                              <h6 className="small fw-bold text-uppercase text-muted mb-2">
                                <i className="bi bi-building me-1"></i>Other Places of Worship
                              </h6>
                              {itinerary.worship.map((place, i) => (
                                <div key={i} className="small mb-1 d-flex justify-content-between">
                                  <span>{place.name}</span>
                                  <span className="text-muted">{(place.distanceMeters / 1000).toFixed(1)} km</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {!itinerary.attractions?.length && !itinerary.food?.length && !itinerary.worship?.length && (
                            <p className="text-muted small mb-0">No nearby suggestions found for this location.</p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MyBookings;
