import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { LoadingSpinner } from './Shared.jsx'
export function ProtectedRoute() { const { user, loading } = useAuth(); const location = useLocation(); if (loading) return <LoadingSpinner label="Checking your session..." />; return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} /> }
export function GuestRoute() { const { user, loading } = useAuth(); if (loading) return <LoadingSpinner label="Checking your session..." />; return user ? <Navigate to="/" replace /> : <Outlet /> }
