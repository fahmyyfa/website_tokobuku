import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Clock, CheckCircle, XCircle, Library as LibraryIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'

export default function Library() {
    const { user } = useAuthStore()
    const [activeTab, setActiveTab] = useState('library')
    const [libraryBooks, setLibraryBooks] = useState([])
    const [transactions, setTransactions] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (user) {
            fetchData()
        }
    }, [user])

    const fetchData = async () => {
        setLoading(true)

        // Fetch library access with book details
        const { data: libraryData } = await supabase
            .from('library_access')
            .select(`
        id,
        granted_at,
        books (
          id,
          title,
          author,
          cover_url
        )
      `)
            .eq('user_id', user.id)
            .order('granted_at', { ascending: false })

        // Fetch transactions with book details
        const { data: txData } = await supabase
            .from('transactions')
            .select(`
        id,
        status,
        total_amount,
        created_at,
        books (
          id,
          title,
          author,
          cover_url
        )
      `)
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })

        setLibraryBooks(libraryData || [])
        setTransactions(txData || [])
        setLoading(false)
    }

    const formatPrice = (price) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(price)
    }

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })
    }

    const getStatusBadge = (status) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                        <Clock className="w-3 h-3" />
                        Menunggu Verifikasi
                    </span>
                )
            case 'verified':
                return (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        <CheckCircle className="w-3 h-3" />
                        Terverifikasi
                    </span>
                )
            case 'rejected':
                return (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                        <XCircle className="w-3 h-3" />
                        Ditolak
                    </span>
                )
            default:
                return null
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full spinner"></div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-2xl font-bold text-gray-900 mb-8">Koleksi Saya</h1>

                {/* Tabs */}
                <div className="flex gap-2 mb-8">
                    <button
                        onClick={() => setActiveTab('library')}
                        className={`px-5 py-2.5 rounded-xl font-medium transition-colors ${activeTab === 'library'
                                ? 'bg-primary-500 text-white'
                                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                            }`}
                    >
                        <span className="flex items-center gap-2">
                            <BookOpen className="w-4 h-4" />
                            Buku Saya ({libraryBooks.length})
                        </span>
                    </button>
                    <button
                        onClick={() => setActiveTab('transactions')}
                        className={`px-5 py-2.5 rounded-xl font-medium transition-colors ${activeTab === 'transactions'
                                ? 'bg-primary-500 text-white'
                                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                            }`}
                    >
                        <span className="flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            Riwayat Transaksi ({transactions.length})
                        </span>
                    </button>
                </div>

                {/* Library books */}
                {activeTab === 'library' && (
                    <>
                        {libraryBooks.length === 0 ? (
                            <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <LibraryIcon className="w-10 h-10 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">Belum Ada Buku</h3>
                                <p className="text-gray-500 mb-6">Anda belum memiliki buku di koleksi</p>
                                <Link to="/" className="btn-primary inline-flex">
                                    Jelajahi Buku
                                </Link>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                                {libraryBooks.map(item => (
                                    <Link
                                        key={item.id}
                                        to={`/read/${item.books.id}`}
                                        className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 group card-hover"
                                    >
                                        <div className="aspect-[3/4] overflow-hidden bg-gray-100 relative">
                                            <img
                                                src={item.books.cover_url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400'}
                                                alt={item.books.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-6">
                                                <span className="btn-success py-2 px-4 text-sm flex items-center gap-2">
                                                    <BookOpen className="w-4 h-4" />
                                                    Baca Sekarang
                                                </span>
                                            </div>
                                        </div>
                                        <div className="p-4">
                                            <h3 className="font-semibold text-gray-900 line-clamp-2 mb-1">{item.books.title}</h3>
                                            <p className="text-sm text-gray-500">{item.books.author}</p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {/* Transactions */}
                {activeTab === 'transactions' && (
                    <>
                        {transactions.length === 0 ? (
                            <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Clock className="w-10 h-10 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">Belum Ada Transaksi</h3>
                                <p className="text-gray-500">Anda belum melakukan transaksi apapun</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {transactions.map(tx => (
                                    <div key={tx.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex gap-4">
                                        <img
                                            src={tx.books.cover_url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=100'}
                                            alt={tx.books.title}
                                            className="w-16 h-20 object-cover rounded-lg flex-shrink-0"
                                        />
                                        <div className="flex-1">
                                            <div className="flex items-start justify-between gap-4">
                                                <div>
                                                    <h3 className="font-semibold text-gray-900">{tx.books.title}</h3>
                                                    <p className="text-sm text-gray-500">{tx.books.author}</p>
                                                </div>
                                                {getStatusBadge(tx.status)}
                                            </div>
                                            <div className="flex items-center justify-between mt-3">
                                                <span className="text-sm text-gray-500">{formatDate(tx.created_at)}</span>
                                                <span className="font-semibold text-primary-500">{formatPrice(tx.total_amount)}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}
