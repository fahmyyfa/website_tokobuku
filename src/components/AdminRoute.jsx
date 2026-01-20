import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'

export default function AdminRoute({ children }) {
    const { user, isAdmin, loading } = useAuthStore()

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full spinner"></div>
            </div>
        )
    }

    if (!user) {
        return <Navigate to="/login" replace />
    }

    if (!isAdmin()) {
        return <Navigate to="/" replace />
    }

    return children
}
