import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Temples from "./pages/Temples";
import TempleDetails from "./pages/TempleDetails";
import MyBookings from "./pages/MyBookings";
import AdminDashboard from "./pages/AdminDashboard";
import OrganizerDashboard from "./pages/OrganizerDashboard";
import OrganizerSlots from "./pages/OrganizerSlots";
function App() {
  const { user } = useContext(AuthContext);

  return (
    <BrowserRouter>
      <Navbar />
      <Routes>

        <Route path="/" element={<Temples />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/temple/:id" element={<TempleDetails />} />

        <Route
          path="/my-bookings"
          element={user ? <MyBookings /> : <Navigate to="/login" />}
        />
        <Route
  path="/organizer"
  element={
    user?.role === "ORGANIZER"
      ? <OrganizerDashboard />
      : <Navigate to="/" />
  }
/>
        <Route
          path="/admin"
          element={
            user?.role === "ADMIN"
              ? <AdminDashboard />
              : <Navigate to="/" />
          }
        />

        <Route
  path="/organizer-slots"
  element={
    user?.role === "ORGANIZER" || user?.role === "ADMIN"
      ? <OrganizerSlots />
      : <Navigate to="/" />
  }
/>

      </Routes>
    </BrowserRouter>
  );
}
console.log("App rendered");
export default App;
