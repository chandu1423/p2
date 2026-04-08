import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Navigation from './components/Navigation';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
// VolcanoIntelligencePage is still a separate view for database browsing
import VolcanoIntelligencePage from './pages/VolcanoIntelligencePage';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/intelligence" element={<VolcanoIntelligencePage />} />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  return (
    <Router>
      <div className="flex flex-col h-screen">
        <Navigation />
        <div className="flex-1 relative overflow-hidden">
          <AnimatedRoutes />
        </div>
      </div>
    </Router>
  );
}

export default App;
