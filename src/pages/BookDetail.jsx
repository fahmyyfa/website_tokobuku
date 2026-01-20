import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, ShoppingCart, BookOpen, Check, Star, User, Calendar } from 'lucide-react'
import { supabase, checkLibraryAccess } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { useCartStore } from '../stores/cartStore'
import StarRating from '../components/StarRating'

export default function BookDetail() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { user } = useAuthStore()
    const { addItem, removeItem, isInCart } = useCartStore()

    const [book, setBook] = useState(null)
    const [loading, setLoading] = useState(true)
    const [hasAccess, setHasAccess] = useState(false)
    const [checkingAccess, setCheckingAccess] = useState(false)

    const inCart = book ? isInCart(book.id) : false

    useEffect(() => {
        fetchBook()
    }, [id])

    useEffect(() => {
        if (user && book) {
            checkAccess()
        }
    }, [user, book])

    const fetchBook = async () => {
        const { data, error } = await supabase
            .from('books')
            .select('*')
            .eq('id', id)
            .single()

        if (error) {
            console.error('Error fetching book:', error)
            navigate('/')
        } else {
            setBook(data)
        }
        setLoading(false)
    }

    const checkAccess = async () => {
        setCheckingAccess(true)
        const access = await checkLibraryAccess(user.id, book.id)
        setHasAccess(access)
        setCheckingAccess(false)
    }

    const handleCartToggle = () => {
        if (inCart) {
            removeItem(book.id)
        } else {
            addItem(book)
        }
    }

    const formatPrice = (price) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(price)
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full spinner"></div>
            </div>
        )
    }

    if (!book) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">Buku tidak ditemukan</h2>
                    <Link to="/" className="text-primary-500 hover:text-primary-600">
                        Kembali ke beranda
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Back button */}
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                    Kembali
                </button>

                <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
                    <div className="grid md:grid-cols-2 gap-0">
                        {/* Book cover */}
                        <div className="relative bg-gradient-to-br from-gray-100 to-gray-200 p-8 flex items-center justify-center">
                            <div className="relative">
                                <img
                                    src={book.cover_url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600'}
                                    alt={book.title}
                                    className="max-w-xs w-full rounded-2xl shadow-2xl"
                                />
                                {/* Category badge */}
                                <span className="absolute top-4 left-4 px-3 py-1 bg-white/90 backdrop-blur rounded-full text-sm font-medium text-gray-700">
                                    {book.category || 'Umum'}
                                </span>
                            </div>
                        </div>

                        {/* Book details */}
                        <div className="p-8 md:p-12 flex flex-col">
                            <div className="flex-1">
                                <h1 className="text-3xl font-bold text-gray-900 mb-3">{book.title}</h1>

                                <div className="flex items-center gap-4 mb-4">
                                    <div className="flex items-center gap-2 text-gray-600">
                                        <User className="w-4 h-4" />
                                        <span>{book.author}</span>
                                    </div>
                                    {book.created_at && (
                                        <div className="flex items-center gap-2 text-gray-500 text-sm">
                                            <Calendar className="w-4 h-4" />
                                            <span>{new Date(book.created_at).getFullYear()}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Rating */}
                                <div className="flex items-center gap-3 mb-6">
                                    <StarRating rating={book.rating || 0} size="md" />
                                    {book.rating_count > 0 && (
                                        <span className="text-sm text-gray-500">
                                            ({book.rating_count.toLocaleString('id-ID')} ulasan)
                                        </span>
                                    )}
                                </div>

                                {/* Price */}
                                <div className="mb-6">
                                    <span className="text-4xl font-bold text-primary-500">
                                        {formatPrice(book.price)}
                                    </span>
                                </div>

                                {/* Description */}
                                {book.description && (
                                    <div className="mb-8">
                                        <h2 className="text-lg font-semibold text-gray-900 mb-2">Deskripsi</h2>
                                        <p className="text-gray-600 leading-relaxed">{book.description}</p>
                                    </div>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="space-y-4">
                                {!user ? (
                                    // Not logged in
                                    <Link
                                        to="/login"
                                        state={{ from: { pathname: `/book/${book.id}` } }}
                                        className="btn-primary w-full py-4 text-center flex items-center justify-center gap-2"
                                    >
                                        <BookOpen className="w-5 h-5" />
                                        Login untuk Membeli
                                    </Link>
                                ) : checkingAccess ? (
                                    // Checking access
                                    <button disabled className="btn-secondary w-full py-4 flex items-center justify-center gap-2">
                                        <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full spinner"></div>
                                        Memeriksa akses...
                                    </button>
                                ) : hasAccess ? (
                                    // Has access - Read Now
                                    <Link
                                        to={`/read/${book.id}`}
                                        className="btn-success w-full py-4 text-center flex items-center justify-center gap-2"
                                    >
                                        <BookOpen className="w-5 h-5" />
                                        Baca Sekarang
                                    </Link>
                                ) : (
                                    // No access - Buy
                                    <>
                                        <button
                                            onClick={handleCartToggle}
                                            className={`w-full py-4 flex items-center justify-center gap-2 rounded-xl font-medium transition-all ${inCart
                                                    ? 'bg-accent-500 hover:bg-accent-600 text-white'
                                                    : 'btn-primary'
                                                }`}
                                        >
                                            {inCart ? (
                                                <>
                                                    <Check className="w-5 h-5" />
                                                    Ditambahkan ke Keranjang
                                                </>
                                            ) : (
                                                <>
                                                    <ShoppingCart className="w-5 h-5" />
                                                    Beli Akses - {formatPrice(book.price)}
                                                </>
                                            )}
                                        </button>

                                        {inCart && (
                                            <Link
                                                to="/checkout"
                                                className="btn-primary w-full py-4 text-center block"
                                            >
                                                Lanjutkan ke Pembayaran
                                            </Link>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
