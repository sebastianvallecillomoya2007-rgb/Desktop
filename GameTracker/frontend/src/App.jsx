import { Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import AdminPage from './pages/AdminPage.jsx'
import AchievementsPage from './pages/AchievementsPage.jsx'
import CommunityPage from './pages/CommunityPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LibraryPage from './pages/LibraryPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import RankingsPage from './pages/RankingsPage.jsx'
import StatisticsPage from './pages/StatisticsPage.jsx'
import RoutePlaceholder from './pages/RoutePlaceholder.jsx'
import './App.css'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegisterPage />} />
      <Route element={<AppShell />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/biblioteca" element={<LibraryPage />} />
        <Route path="/biblioteca/:gameId" element={<LibraryPage />} />
        <Route path="/estadisticas" element={<StatisticsPage />} />
        <Route path="/logros" element={<AchievementsPage />} />
        <Route path="/perfil" element={<ProfilePage />} />
        <Route path="/rankings" element={<RankingsPage />} />
        <Route path="/comunidad" element={<CommunityPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route
          path="*"
          element={<RoutePlaceholder title="Página no encontrada" />}
        />
      </Route>
    </Routes>
  )
}

export default App
