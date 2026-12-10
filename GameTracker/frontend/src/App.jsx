import { Navigate, Route, Routes } from 'react-router-dom'
import { useEffect, useState } from 'react'
import AppShell from './components/AppShell.jsx'
import AdminPage from './pages/AdminPage.jsx'
import AchievementsPage from './pages/AchievementsPage.jsx'
import CommunityPage from './pages/CommunityPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LibraryPage from './pages/LibraryPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import RankingsPage from './pages/RankingsPage.jsx'
import StatisticsPage from './pages/StatisticsPage.jsx'
import RoutePlaceholder from './pages/RoutePlaceholder.jsx'
import { AppSettingsProvider } from './components/AppSettingsProvider.jsx'
import { getCurrentUser } from './services/authApi.js'
import './App.css'
import './styles/visual-refresh.css'

function AdminRoute() {
  const [status, setStatus] = useState('checking')

  useEffect(() => {
    let active = true
    getCurrentUser()
      .then((user) => {
        if (active) setStatus(user?.rol === 'administrador' ? 'admin' : 'denied')
      })
      .catch(() => {
        if (active) setStatus('denied')
      })
    return () => { active = false }
  }, [])

  if (status === 'checking') return <p role="status">Verificando acceso...</p>
  return status === 'admin' ? <AdminPage /> : <Navigate replace to="/" />
}

function App() {
  return (
    <AppSettingsProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/biblioteca" element={<LibraryPage />} />
          <Route path="/biblioteca/:gameId" element={<LibraryPage />} />
          <Route path="/estadisticas" element={<StatisticsPage />} />
          <Route path="/logros" element={<AchievementsPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
          <Route path="/rankings" element={<RankingsPage />} />
          <Route path="/comunidad" element={<CommunityPage />} />
          <Route path="/admin" element={<AdminRoute />} />
          <Route path="/admin/usuarios" element={<AdminRoute />} />
          <Route path="/admin/reportes" element={<AdminRoute />} />
          <Route path="/admin/catalogo" element={<AdminRoute />} />
          <Route path="/admin/comunidades" element={<AdminRoute />} />
          <Route path="/admin/roles" element={<AdminRoute />} />
          <Route path="/admin/actividad" element={<AdminRoute />} />
          <Route
            path="*"
            element={<RoutePlaceholder title="Página no encontrada" />}
          />
        </Route>
      </Routes>
    </AppSettingsProvider>
  )
}

export default App
