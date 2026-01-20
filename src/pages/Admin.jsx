import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
    Shield, Clock, CheckCircle, XCircle, Eye, Search,
    ChevronDown, BookOpen, LogOut, Users, DollarSign, BookMarked
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'

export default function Admin() {
    const { user, profile, signOut } = useAuthStore()
    const [transactions, setTransactions] = useState([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState('pending')
    const [search, setSearch] = useState('')
    const [processingId, setProcessingId] = useState(null)
    const [stats, setStats] = useState({ pending: 0, verified: 0, rejected: 0 })

    useEffect(() => {
        fetchTransactions()
        fetchStats()
    }, [filter])

    const fetchStats = async () => {
        const { data: pending } = await supabase
            .from('transactions')
            .select('id', { count: 'exact' })
            .eq('status', 'pending')

        const { data: verified } = await supabase
            .from('transactions')
            .select('id', { count: 'exact' })
            .eq('status', 'verified')

        const { data: rejected } = await supabase
            .from('transactions')
            .select('id', { count: 'exact' })
            .eq('status', 'rejected')

        setStats({
            pending: pending?.length || 0,
            verified: verified?.length || 0,
            rejected: rejected?.length || 0
        })
    }

    const fetchTransactions = async () => {
        setLoading(true)

        let query = supabase
            .from('transactions')
            .select(`
                *,
                profiles ( full_name ),
                books ( id, title, author, cover_url )
            `)
            .order('created_at', { ascending: false })

        if (filter !== 'all') {
            query = query.eq('status', filter)
        }

        const { data, error } = await query

        if (error) {
            console.error('Error fetching transactions:', error)
        } else {
            console.log('Fetched transactions:', data)
            setTransactions(data || [])
        }

        setLoading(false)
    }

    const updateTransaction = async (id, status) => {
        setProcessingId(id)

        const { error } = await supabase
            .from('transactions')
            .update({ status })
            .eq('id', id)

        if (error) {
            console.error('Error updating transaction:', error)
            alert('Gagal mengupdate transaksi')
        } else {
            // Refresh data
            await fetchTransactions()
            await fetchStats()
        }

        setProcessingId(null)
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
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const filteredTransactions = transactions.filter(tx => {
        if (!search) return true
        const searchLower = search.toLowerCase()
        return (
            tx.books?.title?.toLowerCase().includes(searchLower) ||
            tx.profiles?.full_name?.toLowerCase().includes(searchLower)
        )
    })

    return (
        <div className="min-h-screen bg-gray-100">
            {/* Sidebar */}
            <div className="fixed inset-y-0 left-0 w-64 bg-gray-900 text-white">
                <div className="p-6">
                    <Link to="/" className="flex items-center gap-2">
                        <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center">
                            <BookOpen className="w-5 h-5" />
                        </div>
                        <span className="text-lg font-bold">Kurnia Buku</span>
                    </Link>
                </div>

                <nav className="mt-6 px-3">
                    <div className="space-y-1">
                        <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-800 text-white">
                            <DollarSign className="w-5 h-5" />
                            Transaksi
                        </button>
                    </div>
                </nav>

                {/* User info */}
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-800">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-500/20 rounded-full flex items-center justify-center">
                            <Shield className="w-5 h-5 text-primary-400" />
                        </div>
                        <div className="flex-1">
                            <p className="text-sm font-medium">{profile?.full_name || 'Admin'}</p>
                            <p className="text-xs text-gray-400">Administrator</p>
                        </div>
                        <button
                            onClick={signOut}
                            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg"
                        >
                            <LogOut className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Main content */}
            <div className="ml-64 p-8">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">Dashboard Admin</h1>
                    <p className="text-gray-500">Kelola transaksi dan verifikasi pembayaran</p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-6 mb-8">
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500">Menunggu</p>
                                <p className="text-3xl font-bold text-amber-500">{stats.pending}</p>
                            </div>
                            <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                                <Clock className="w-6 h-6 text-amber-500" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500">Terverifikasi</p>
                                <p className="text-3xl font-bold text-green-500">{stats.verified}</p>
                            </div>
                            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                                <CheckCircle className="w-6 h-6 text-green-500" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500">Ditolak</p>
                                <p className="text-3xl font-bold text-red-500">{stats.rejected}</p>
                            </div>
                            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                                <XCircle className="w-6 h-6 text-red-500" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filters & Search */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-6">
                    <div className="p-4 flex items-center justify-between gap-4">
                        <div className="flex gap-2">
                            {['pending', 'verified', 'rejected', 'all'].map(f => (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f)}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === f
                                        ? 'bg-primary-500 text-white'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                >
                                    {f === 'pending' && 'Menunggu'}
                                    {f === 'verified' && 'Terverifikasi'}
                                    {f === 'rejected' && 'Ditolak'}
                                    {f === 'all' && 'Semua'}
                                </button>
                            ))}
                        </div>

                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Cari transaksi..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                    </div>
                </div>

                {/* Transactions table */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    {loading ? (
                        <div className="p-12 text-center">
                            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full spinner mx-auto"></div>
                        </div>
                    ) : filteredTransactions.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <BookMarked className="w-8 h-8 text-gray-400" />
                            </div>
                            <p className="text-gray-500">Tidak ada transaksi</p>
                        </div>
                    ) : (
                        <table className="w-full">
                            <thead className="bg-gray-50 border-b border-gray-100">
                                <tr>
                                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Buku</th>
                                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Pembeli</th>
                                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Jumlah</th>
                                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Tanggal</th>
                                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Bukti</th>
                                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredTransactions.map(tx => (
                                    <tr key={tx.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={tx.books?.cover_url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=60'}
                                                    alt=""
                                                    className="w-10 h-14 object-cover rounded"
                                                />
                                                <div>
                                                    <p className="font-medium text-gray-900 line-clamp-1">{tx.books?.title}</p>
                                                    <p className="text-sm text-gray-500">{tx.books?.author}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-gray-900">{tx.profiles?.full_name || 'Unknown'}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="font-medium text-gray-900">{formatPrice(tx.total_amount)}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm text-gray-500">{formatDate(tx.created_at)}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            {tx.proof_url ? (
                                                <a
                                                    href={tx.proof_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-sm text-primary-500 hover:text-primary-600"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    Lihat
                                                </a>
                                            ) : (
                                                <span className="text-sm text-gray-400">-</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            {tx.status === 'pending' ? (
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => updateTransaction(tx.id, 'verified')}
                                                        disabled={processingId === tx.id}
                                                        className="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
                                                    >
                                                        {processingId === tx.id ? '...' : 'Approve'}
                                                    </button>
                                                    <button
                                                        onClick={() => updateTransaction(tx.id, 'rejected')}
                                                        disabled={processingId === tx.id}
                                                        className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
                                                    >
                                                        Reject
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${tx.status === 'verified'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-red-100 text-red-700'
                                                    }`}>
                                                    {tx.status === 'verified' ? (
                                                        <><CheckCircle className="w-3 h-3" /> Verified</>
                                                    ) : (
                                                        <><XCircle className="w-3 h-3" /> Rejected</>
                                                    )}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    )
}
