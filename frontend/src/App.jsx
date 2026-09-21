import './App.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Home from './pages/Home/Home';
import Methodology from './pages/Methodology/Methodology';
import PrivateSector from "./pages/PrivateSector/PrivateSector";

import Header from "./components/Header";
import Footer from "./components/Footer";

function App() { 
  return ( 
    <BrowserRouter> 

      <Header />

      <Routes> 
 
        <Route path="/" element={<Home />} /> 
 
        <Route path="/methodology" element={<Methodology />} /> 
 
        <Route path="/private-sector" element={<PrivateSector />} /> 

      </Routes>

      <Footer />

    </BrowserRouter> 
  ); 
} 


export default App;