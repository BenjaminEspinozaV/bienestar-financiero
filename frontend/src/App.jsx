import './App.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Home from './pages/Home/Home';
import Methodology from './pages/Methodology/Methodology';
import Login from './pages/Login/Login';
import AdminDashboard from './pages/Admin/AdminDashboard';
function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        
        <Route path="/methodology" element={<Methodology />} />
        <Route
                    path="/admin"
                    element={<AdminDashboard />}
                />
      </Routes>
    </BrowserRouter>
  );
}

export default App;