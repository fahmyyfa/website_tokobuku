import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuthStore } from './stores/authStore'

// Layout
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'

// Pages
import Home from './pages/Home'
import BookDetail from './pages/BookDetail'
import Checkout from './pages/Checkout'
import Login from './pages/Login'
import Register from './pages/Register'
import Library from './pages/Library'
import Reader from './pages/Reader'
import Admin from './pages/Admin'

function App() {
    const { initialize, loading } = useAuthStore()

    useEffect(() => {
        initialize()
    }, [initialize])

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full spinner mx-auto mb-4"></div>
                    <p className="text-gray-600">Memuat...</p>
                </div>
            </div>
        )
    }

    return (
        <BrowserRouter>
            <Routes>
                {/* Public routes with layout */}
                <Route path="/" element={<Layout />}>
                    <Route index element={<Home />} />
                    <Route path="book/:id" element={<BookDetail />} />
                    <Route path="login" element={<Login />} />
                    <Route path="register" element={<Register />} />

                    {/* Protected routes */}
                    <Route path="checkout" element={
                        <ProtectedRoute>
                            <Checkout />
                        </ProtectedRoute>
                    } />
                    <Route path="library" element={
                        <ProtectedRoute>
                            <Library />
                        </ProtectedRoute>
                    } />
                </Route>

                {/* Admin route */}
                <Route path="/admin" element={
                    <AdminRoute>
                        <Admin />
                    </AdminRoute>
                } />

                {/* Reader route (no layout - zen mode) */}
                <Route path="/read/:bookId" element={
                    <ProtectedRoute>
                        <Reader />
                    </ProtectedRoute>
                } />
            </Routes>
        </BrowserRouter>
    )
}

export default App
