import { Navigate, Route, Routes } from 'react-router-dom'
import { useStore } from './store'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Empresas from './pages/Empresas'
import EmpresaDetalle from './pages/EmpresaDetalle'
import Oportunidades from './pages/Oportunidades'
import OportunidadDetalle from './pages/OportunidadDetalle'
import Tareas from './pages/Tareas'
import Usuarios from './pages/Usuarios'
import AppLayout from './components/layout/AppLayout'

function Private({ children }) {
  const { sesion } = useStore()
  return sesion ? children : <Navigate to="/login" replace />
}

export default function App() {
  const { sesion } = useStore()
  return (
    <Routes>
      <Route path="/login" element={sesion ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/" element={<Private><AppLayout /></Private>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="empresas" element={<Empresas />} />
        <Route path="empresa/:id" element={<EmpresaDetalle />} />
        <Route path="oportunidades" element={<Oportunidades />} />
        <Route path="oportunidad/:id" element={<OportunidadDetalle />} />
        <Route path="tareas" element={<Tareas />} />
        <Route path="usuarios" element={<Usuarios />} />
      </Route>
      <Route path="*" element={<Navigate to={sesion ? '/dashboard' : '/login'} replace />} />
    </Routes>
  )
}
