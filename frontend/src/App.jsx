import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import { RequireAuth, RequireRole } from './components/guards.jsx';
import AccessDenied from './pages/AccessDenied.jsx';
import AdminCarForm from './pages/AdminCarForm.jsx';
import AdminCars from './pages/AdminCars.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminUsers from './pages/AdminUsers.jsx';
import CarDetails from './pages/CarDetails.jsx';
import Catalogue from './pages/Catalogue.jsx';
import Favorites from './pages/Favorites.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import Register from './pages/Register.jsx';
import UserDashboard from './pages/UserDashboard.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <div className="shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <ScrollToTop />
      <main id="main" className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cars" element={<Catalogue />} />
          <Route path="/cars/:id" element={<CarDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<RequireAuth><UserDashboard /></RequireAuth>} />
          <Route path="/favorites" element={<RequireAuth><Favorites /></RequireAuth>} />
          <Route path="/admin" element={<RequireRole role="admin"><AdminDashboard /></RequireRole>} />
          <Route path="/admin/cars" element={<RequireRole role="admin"><AdminCars /></RequireRole>} />
          <Route path="/admin/cars/new" element={<RequireRole role="admin"><AdminCarForm /></RequireRole>} />
          <Route path="/admin/cars/:id/edit" element={<RequireRole role="admin"><AdminCarForm /></RequireRole>} />
          <Route path="/admin/users" element={<RequireRole role="admin"><AdminUsers /></RequireRole>} />
          <Route path="/access-denied" element={<AccessDenied />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
