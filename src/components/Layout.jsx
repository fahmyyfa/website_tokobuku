import { Outlet, Link, useNavigate } from 'react-router-dom'
import { BookOpen, ShoppingCart, User, LogOut, Library, Shield } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { useCartStore } from '../stores/cartStore'

export default function Layout() {
    const { user, profile, signOut, isAdmin } = useAuthStore()
    const cartCount = useCartStore(state => state.getCount())
    const navigate = useNavigate()

    const handleLogout = async () => {
        await signOut()
        navigate('/')
    }

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        {/* Logo */}
                        <Link to="/" className="flex items-center gap-2 group">
                            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow">
                                <BookOpen className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-xl font-bold text-gray-900">
                                Kurnia <span className="text-primary-500">Buku</span>
                            </span>
                        </Link>

                        {/* Navigation */}
                        <nav className="flex items-center gap-2">
                            {user ? (
                                <>
                                    {/* Library */}
                                    <Link
                                        to="/library"
                                        className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-primary-500 hover:bg-gray-50 rounded-xl transition-colors"
                                    >
                                        <Library className="w-5 h-5" />
                                        <span className="hidden sm:inline">Koleksi Saya</span>
                                    </Link>

                                    {/* Cart */}
                                    <Link
                                        to="/checkout"
                                        className="relative flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-primary-500 hover:bg-gray-50 rounded-xl transition-colors"
                                    >
                                        <ShoppingCart className="w-5 h-5" />
                                        {cartCount > 0 && (
                                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                                                {cartCount}
                                            </span>
                                        )}
                                    </Link>

                                    {/* Admin */}
                                    {isAdmin() && (
                                        <Link
                                            to="/admin"
                                            className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-primary-500 hover:bg-gray-50 rounded-xl transition-colors"
                                        >
                                            <Shield className="w-5 h-5" />
                                            <span className="hidden sm:inline">Admin</span>
                                        </Link>
                                    )}

                                    {/* User menu */}
                                    <div className="flex items-center gap-2 pl-2 border-l border-gray-200">
                                        <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl">
                                            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                                                <User className="w-4 h-4 text-primary-600" />
                                            </div>
                                            <span className="text-sm font-medium text-gray-700 hidden sm:inline">
                                                {profile?.full_name || user.email?.split('@')[0]}
                                            </span>
                                        </div>
                                        <button
                                            onClick={handleLogout}
                                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                                            title="Keluar"
                                        >
                                            <LogOut className="w-5 h-5" />
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <Link
                                        to="/login"
                                        className="px-4 py-2 text-gray-600 hover:text-primary-500 font-medium transition-colors"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        to="/register"
                                        className="btn-primary"
                                    >
                                        Daftar
                                    </Link>
                                </>
                            )}
                        </nav>
                    </div>
                </div>
            </header>

            {/* Main content */}
            <main className="flex-1">
                <Outlet />
            </main>

            {/* Footer */}
            <footer className="bg-white border-t border-gray-100 py-8">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                            <BookOpen className="w-5 h-5 text-primary-500" />
                            <span className="text-gray-600">Kurnia Buku © 2026</span>
                        </div>
                        <p className="text-sm text-gray-500">
                            Toko buku digital terpercaya dengan koleksi lengkap
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    )
}
