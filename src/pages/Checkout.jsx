import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Trash2, Upload, CreditCard, CheckCircle, AlertCircle, ArrowLeft, Image } from 'lucide-react'
import { supabase, uploadPaymentProof } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { useCartStore } from '../stores/cartStore'

export default function Checkout() {
    const navigate = useNavigate()
    const { user } = useAuthStore()
    const { items, removeItem, clearCart, getTotal } = useCartStore()

    const [step, setStep] = useState('cart') // cart, payment, success
    const [proofFile, setProofFile] = useState(null)
    const [proofPreview, setProofPreview] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const total = getTotal()

    const formatPrice = (price) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(price)
    }

    const handleFileChange = (e) => {
        const file = e.target.files[0]
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                setError('Ukuran file maksimal 5MB')
                return
            }
            setProofFile(file)
            setProofPreview(URL.createObjectURL(file))
            setError('')
        }
    }

    const handleSubmit = async () => {
        if (!proofFile) {
            setError('Silakan upload bukti pembayaran')
            return
        }

        setLoading(true)
        setError('')

        try {
            // Upload payment proof
            const proofUrl = await uploadPaymentProof(user.id, proofFile)

            if (!proofUrl) {
                throw new Error('Gagal mengupload bukti pembayaran')
            }

            // Create transactions for each item
            for (const item of items) {
                const { error: txError } = await supabase.from('transactions').insert({
                    user_id: user.id,
                    book_id: item.id,
                    status: 'pending',
                    proof_url: proofUrl,
                    total_amount: item.price
                })

                if (txError) {
                    throw txError
                }
            }

            // Success
            clearCart()
            setStep('success')
        } catch (err) {
            console.error('Checkout error:', err)
            setError(err.message || 'Terjadi kesalahan saat memproses pembayaran')
        } finally {
            setLoading(false)
        }
    }

    // Success state
    if (step === 'success') {
        return (
            <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-12 px-4">
                <div className="w-full max-w-md text-center">
                    <div className="w-20 h-20 bg-accent-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle className="w-10 h-10 text-accent-500" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Pembayaran Berhasil Dikirim!</h1>
                    <p className="text-gray-500 mb-6">
                        Bukti pembayaran Anda sedang diverifikasi oleh admin.
                        Anda akan mendapatkan akses buku setelah pembayaran dikonfirmasi.
                    </p>
                    <div className="space-y-3">
                        <Link to="/library" className="btn-primary w-full inline-flex items-center justify-center">
                            Lihat Koleksi Saya
                        </Link>
                        <Link to="/" className="btn-secondary w-full inline-flex items-center justify-center">
                            Lanjutkan Belanja
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    // Empty cart
    if (items.length === 0) {
        return (
            <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-12 px-4">
                <div className="w-full max-w-md text-center">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CreditCard className="w-10 h-10 text-gray-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Keranjang Kosong</h1>
                    <p className="text-gray-500 mb-6">
                        Anda belum menambahkan buku apapun ke keranjang.
                    </p>
                    <Link to="/" className="btn-primary inline-flex items-center justify-center">
                        Jelajahi Buku
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Back */}
                <button
                    onClick={() => step === 'cart' ? navigate(-1) : setStep('cart')}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
                >
                    <ArrowLeft className="w-5 h-5" />
                    {step === 'cart' ? 'Kembali' : 'Kembali ke Keranjang'}
                </button>

                <h1 className="text-2xl font-bold text-gray-900 mb-8">
                    {step === 'cart' ? 'Keranjang Belanja' : 'Pembayaran'}
                </h1>

                <div className="grid md:grid-cols-3 gap-8">
                    {/* Cart items */}
                    <div className="md:col-span-2 space-y-4">
                        {step === 'cart' ? (
                            // Cart items list
                            items.map(item => (
                                <div key={item.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex gap-4">
                                    <img
                                        src={item.cover_url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=100'}
                                        alt={item.title}
                                        className="w-20 h-28 object-cover rounded-lg flex-shrink-0"
                                    />
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-gray-900">{item.title}</h3>
                                        <p className="text-sm text-gray-500 mb-2">{item.author}</p>
                                        <p className="text-lg font-bold text-primary-500">{formatPrice(item.price)}</p>
                                    </div>
                                    <button
                                        onClick={() => removeItem(item.id)}
                                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors self-start"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            ))
                        ) : (
                            // Payment instructions
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                                <h2 className="text-lg font-semibold text-gray-900 mb-4">Instruksi Pembayaran</h2>

                                <div className="bg-gray-50 rounded-xl p-5 mb-6">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-gray-600">Bank</span>
                                        <span className="font-semibold text-gray-900">BCA</span>
                                    </div>
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-gray-600">No. Rekening</span>
                                        <span className="font-mono font-semibold text-gray-900">1234567890</span>
                                    </div>
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-gray-600">Atas Nama</span>
                                        <span className="font-semibold text-gray-900">Kurnia Buku</span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-gray-200 pt-3 mt-3">
                                        <span className="text-gray-600">Total Transfer</span>
                                        <span className="text-xl font-bold text-primary-500">{formatPrice(total)}</span>
                                    </div>
                                </div>

                                {/* Upload proof */}
                                <div className="mb-6">
                                    <h3 className="text-sm font-medium text-gray-700 mb-3">Upload Bukti Transfer</h3>

                                    {proofPreview ? (
                                        <div className="relative">
                                            <img
                                                src={proofPreview}
                                                alt="Bukti transfer"
                                                className="w-full max-h-64 object-contain rounded-xl border border-gray-200"
                                            />
                                            <button
                                                onClick={() => {
                                                    setProofFile(null)
                                                    setProofPreview(null)
                                                }}
                                                className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-primary-400 hover:bg-primary-50/30 transition-colors">
                                            <div className="flex flex-col items-center">
                                                <Image className="w-10 h-10 text-gray-400 mb-2" />
                                                <span className="text-sm text-gray-500">Klik untuk upload gambar</span>
                                                <span className="text-xs text-gray-400 mt-1">PNG, JPG (max 5MB)</span>
                                            </div>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleFileChange}
                                                className="hidden"
                                            />
                                        </label>
                                    )}
                                </div>

                                {error && (
                                    <div className="mb-4 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3">
                                        <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                                        <p className="text-sm text-red-600">{error}</p>
                                    </div>
                                )}

                                <button
                                    onClick={handleSubmit}
                                    disabled={loading || !proofFile}
                                    className="w-full btn-primary py-4 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {loading ? (
                                        <>
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full spinner" />
                                            Memproses...
                                        </>
                                    ) : (
                                        <>
                                            <Upload className="w-5 h-5" />
                                            Kirim Bukti Pembayaran
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Order summary */}
                    <div className="md:col-span-1">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">Ringkasan Pesanan</h2>

                            <div className="space-y-3 mb-4">
                                {items.map(item => (
                                    <div key={item.id} className="flex justify-between text-sm">
                                        <span className="text-gray-600 truncate flex-1 mr-2">{item.title}</span>
                                        <span className="text-gray-900">{formatPrice(item.price)}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t border-gray-100 pt-4 mb-6">
                                <div className="flex justify-between">
                                    <span className="font-semibold text-gray-900">Total</span>
                                    <span className="text-xl font-bold text-primary-500">{formatPrice(total)}</span>
                                </div>
                            </div>

                            {step === 'cart' && (
                                <button
                                    onClick={() => setStep('payment')}
                                    className="w-full btn-primary py-3"
                                >
                                    Lanjutkan ke Pembayaran
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
