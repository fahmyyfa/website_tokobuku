import { useState, useEffect } from 'react'
import { Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react'
import { supabase } from '../lib/supabase'
import BookCard from '../components/BookCard'

const CATEGORIES = [
    'Semua',
    'Novel',
    'Self-Help',
    'Bisnis',
    'Sejarah',
    'Teknologi',
    'Pendidikan',
    'Agama',
    'Anak-anak'
]

export default function Home() {
    const [books, setBooks] = useState([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [category, setCategory] = useState('Semua')
    const [priceRange, setPriceRange] = useState([0, 200000])
    const [showFilters, setShowFilters] = useState(false)
    const [sortBy, setSortBy] = useState('newest')

    useEffect(() => {
        fetchBooks()
    }, [category, sortBy])

    const fetchBooks = async () => {
        setLoading(true)

        let query = supabase
            .from('books')
            .select('*')
            .eq('is_published', true)

        if (category !== 'Semua') {
            query = query.eq('category', category)
        }

        // Sorting
        switch (sortBy) {
            case 'newest':
                query = query.order('created_at', { ascending: false })
                break
            case 'price-low':
                query = query.order('price', { ascending: true })
                break
            case 'price-high':
                query = query.order('price', { ascending: false })
                break
            case 'rating':
                query = query.order('rating', { ascending: false })
                break
            default:
                query = query.order('created_at', { ascending: false })
        }

        const { data, error } = await query

        if (error) {
            console.error('Error fetching books:', error)
        } else {
            setBooks(data || [])
        }

        setLoading(false)
    }

    // Client-side filtering for search and price
    const filteredBooks = books.filter(book => {
        const matchesSearch = search === '' ||
            book.title.toLowerCase().includes(search.toLowerCase()) ||
            book.author.toLowerCase().includes(search.toLowerCase())

        const matchesPrice = book.price >= priceRange[0] && book.price <= priceRange[1]

        return matchesSearch && matchesPrice
    })

    const formatPrice = (price) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(price)
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Hero Section */}
            <section className="bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700 text-white py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-3xl mx-auto">
                        <h1 className="text-4xl md:text-5xl font-bold mb-4 animate-fade-in">
                            Temukan Buku Favoritmu
                        </h1>
                        <p className="text-lg text-primary-100 mb-8 animate-slide-up">
                            Koleksi buku digital berkualitas dengan harga terjangkau.
                            Baca kapan saja, di mana saja.
                        </p>

                        {/* Search bar */}
                        <div className="relative max-w-xl mx-auto animate-slide-up">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Cari judul buku atau penulis..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white text-gray-900 placeholder-gray-400 shadow-xl focus:ring-4 focus:ring-white/30 transition-all"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Main content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Sidebar Filters - Desktop */}
                    <aside className="hidden lg:block w-72 flex-shrink-0">
                        <div className="sticky top-24 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                <SlidersHorizontal className="w-5 h-5" />
                                Filter
                            </h2>

                            {/* Categories */}
                            <div className="mb-6">
                                <h3 className="text-sm font-medium text-gray-700 mb-3">Kategori</h3>
                                <div className="space-y-2">
                                    {CATEGORIES.map(cat => (
                                        <button
                                            key={cat}
                                            onClick={() => setCategory(cat)}
                                            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${category === cat
                                                    ? 'bg-primary-50 text-primary-600 font-medium'
                                                    : 'text-gray-600 hover:bg-gray-50'
                                                }`}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Price Range */}
                            <div className="mb-6">
                                <h3 className="text-sm font-medium text-gray-700 mb-3">Rentang Harga</h3>
                                <div className="space-y-3">
                                    <input
                                        type="range"
                                        min="0"
                                        max="200000"
                                        step="10000"
                                        value={priceRange[1]}
                                        onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                                        className="w-full accent-primary-500"
                                    />
                                    <div className="flex items-center justify-between text-sm text-gray-500">
                                        <span>{formatPrice(priceRange[0])}</span>
                                        <span>{formatPrice(priceRange[1])}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Reset */}
                            <button
                                onClick={() => {
                                    setCategory('Semua')
                                    setPriceRange([0, 200000])
                                    setSearch('')
                                }}
                                className="w-full text-sm text-primary-500 hover:text-primary-600 font-medium"
                            >
                                Reset Filter
                            </button>
                        </div>
                    </aside>

                    {/* Mobile filter button */}
                    <div className="lg:hidden">
                        <button
                            onClick={() => setShowFilters(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl shadow-sm border border-gray-200"
                        >
                            <SlidersHorizontal className="w-5 h-5" />
                            Filter
                        </button>
                    </div>

                    {/* Mobile filter modal */}
                    {showFilters && (
                        <div className="fixed inset-0 z-50 lg:hidden">
                            <div className="absolute inset-0 bg-black/50" onClick={() => setShowFilters(false)} />
                            <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto animate-slide-up">
                                <div className="flex items-center justify-between mb-6">
                                    <h2 className="text-lg font-semibold">Filter</h2>
                                    <button onClick={() => setShowFilters(false)}>
                                        <X className="w-6 h-6" />
                                    </button>
                                </div>

                                {/* Categories */}
                                <div className="mb-6">
                                    <h3 className="text-sm font-medium text-gray-700 mb-3">Kategori</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {CATEGORIES.map(cat => (
                                            <button
                                                key={cat}
                                                onClick={() => setCategory(cat)}
                                                className={`px-4 py-2 rounded-full text-sm transition-colors ${category === cat
                                                        ? 'bg-primary-500 text-white'
                                                        : 'bg-gray-100 text-gray-600'
                                                    }`}
                                            >
                                                {cat}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Price Range */}
                                <div className="mb-6">
                                    <h3 className="text-sm font-medium text-gray-700 mb-3">Rentang Harga</h3>
                                    <input
                                        type="range"
                                        min="0"
                                        max="200000"
                                        step="10000"
                                        value={priceRange[1]}
                                        onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                                        className="w-full accent-primary-500"
                                    />
                                    <div className="flex items-center justify-between text-sm text-gray-500 mt-2">
                                        <span>{formatPrice(priceRange[0])}</span>
                                        <span>{formatPrice(priceRange[1])}</span>
                                    </div>
                                </div>

                                <button
                                    onClick={() => setShowFilters(false)}
                                    className="w-full btn-primary"
                                >
                                    Terapkan Filter
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Book grid */}
                    <div className="flex-1">
                        {/* Sort & results count */}
                        <div className="flex items-center justify-between mb-6">
                            <p className="text-gray-600">
                                <span className="font-semibold text-gray-900">{filteredBooks.length}</span> buku ditemukan
                            </p>

                            <div className="relative">
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    className="appearance-none bg-white border border-gray-200 rounded-xl px-4 py-2 pr-10 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                >
                                    <option value="newest">Terbaru</option>
                                    <option value="price-low">Harga: Rendah ke Tinggi</option>
                                    <option value="price-high">Harga: Tinggi ke Rendah</option>
                                    <option value="rating">Rating Tertinggi</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        {/* Loading state */}
                        {loading ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                                {[...Array(8)].map((_, i) => (
                                    <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 animate-pulse">
                                        <div className="aspect-[3/4] bg-gray-200" />
                                        <div className="p-4 space-y-3">
                                            <div className="h-4 bg-gray-200 rounded w-3/4" />
                                            <div className="h-3 bg-gray-200 rounded w-1/2" />
                                            <div className="h-3 bg-gray-200 rounded w-1/3" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : filteredBooks.length === 0 ? (
                            <div className="text-center py-16">
                                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Search className="w-10 h-10 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">Tidak ada buku ditemukan</h3>
                                <p className="text-gray-500">Coba ubah filter atau kata kunci pencarian</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                                {filteredBooks.map(book => (
                                    <BookCard key={book.id} book={book} />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
