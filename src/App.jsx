import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ProfileProvider } from './contexts/ProfileContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Profiles from './pages/Profiles'
import Register from './pages/Register'
import History from './pages/History'
import Patterns from './pages/Patterns'
import Report from './pages/Report'
import Compare from './pages/Compare'
import './index.css'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center text-slate-400">
          <div className="text-4xl animate-pulse">📓</div>
          <p className="mt-2 text-sm">Carregando...</p>
        </div>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return children
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route
        path="/*"
        element={
          <PrivateRoute>
            <ProfileProvider>
              <Layout>
                <Routes>
                  <Route path="/" element={<Navigate to="/register" replace />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/history" element={<History />} />
                  <Route path="/patterns" element={<Patterns />} />
                  <Route path="/report" element={<Report />} />
                  <Route path="/compare" element={<Compare />} />
                  <Route path="/profiles" element={<Profiles />} />
                </Routes>
              </Layout>
            </ProfileProvider>
          </PrivateRoute>
        }
      />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
