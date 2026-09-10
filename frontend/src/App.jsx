import './App.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Home from './pages/Home/Home';
import Methodology from './pages/Methodology/Methodology';

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/methodology" element={<Methodology />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;