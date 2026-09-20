import './App.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Home from './pages/Home/Home';
import Methodology from './pages/Methodology/Methodology';
import DashboardICA from "./pages/DashboardICA/DashboardICA";
import ImportarICA from "./pages/DashboardICA/ImportarICA";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/methodology" element={<Methodology />} />
        <Route path="/ica" element={<DashboardICA />} />
        <Route path="/importar-ica" element={<ImportarICA />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;