import "./App.css";

import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home/Home";
import Methodology from "./pages/Methodology/Methodology";
import Events from "./pages/Events/Events";
import About from "./pages/About/AboutPulso";
import Login from "./pages/Login/Login";
import UserDashboard from "./pages/User/UserDashboard";

import PrivateSector from "./pages/PrivateSector/PrivateSector";
import PrivateSectorUpload from "./pages/PrivateSectorUpload/PrivateSectorUpload";

import DashboardICA from "./pages/DashboardICA/DashboardICA";
import ImportarICA from "./pages/User/ImportarICA";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route path="/methodology" element={<Methodology />} />

        <Route path="/events" element={<Events />} />

        <Route path="/about" element={<About />} />

        <Route path="/user-dashboard" element={<UserDashboard />} />

        <Route path="/private-sector" element={<PrivateSector />} />

        <Route
          path="/private-sector-upload"
          element={<PrivateSectorUpload />}
        />

        <Route path="/ica" element={<DashboardICA />} />

        <Route
          path="/user/importar-ica"
          element={<ImportarICA />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;