import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Home, Loader2 } from 'lucide-react'
import { Document, Page, pdfjs } from 'react-pdf'
import { supabase, checkLibraryAccess, getSignedPdfUrl } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`

import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'

export default function Reader() {
    const { bookId } = useParams()
    const navigate = useNavigate()
    const { user, profile } = useAuthStore()

    const [book, setBook] = useState(null)
    const [pdfUrl, setPdfUrl] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [numPages, setNumPages] = useState(null)
    const [pageNumber, setPageNumber] = useState(1)
    const [scale, setScale] = useState(1.2)

    useEffect(() => {
        verifyAccessAndLoadPdf()

        // Disable right-click
        const handleContextMenu = (e) => e.preventDefault()
        document.addEventListener('contextmenu', handleContextMenu)

        return () => {
            document.removeEventListener('contextmenu', handleContextMenu)
        }
    }, [bookId, user])

    const verifyAccessAndLoadPdf = async () => {
        if (!user) {
            navigate('/login')
            return
        }

        try {
            // Check library access
            const hasAccess = await checkLibraryAccess(user.id, bookId)

            if (!hasAccess) {
                setError('Anda tidak memiliki akses ke buku ini')
                setTimeout(() => navigate('/'), 2000)
                return
            }

            // Fetch book details
            const { data: bookData, error: bookError } = await supabase
                .from('books')
                .select('*')
                .eq('id', bookId)
                .single()

            if (bookError || !bookData) {
                setError('Buku tidak ditemukan')
                return
            }

            setBook(bookData)

            // Generate signed URL for PDF
            if (bookData.pdf_file_path) {
                const signedUrl = await getSignedPdfUrl(bookData.pdf_file_path, 3600) // 60 minutes

                if (signedUrl) {
                    setPdfUrl(signedUrl)
                } else {
                    setError('Gagal memuat PDF')
                }
            } else {
                setError('File PDF tidak tersedia')
            }
        } catch (err) {
            console.error('Error loading reader:', err)
            setError('Terjadi kesalahan')
        } finally {
            setLoading(false)
        }
    }

    const onDocumentLoadSuccess = ({ numPages }) => {
        setNumPages(numPages)
    }

    const changePage = (offset) => {
        setPageNumber(prevPage => {
            const newPage = prevPage + offset
            if (newPage < 1) return 1
            if (newPage > numPages) return numPages
            return newPage
        })
    }

    const handleZoomIn = () => setScale(prev => Math.min(prev + 0.2, 3))
    const handleZoomOut = () => setScale(prev => Math.max(prev - 0.2, 0.5))

    // Keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'ArrowLeft') changePage(-1)
            if (e.key === 'ArrowRight') changePage(1)
            if (e.key === '+' || e.key === '=') handleZoomIn()
            if (e.key === '-') handleZoomOut()
            if (e.key === 'Escape') navigate(-1)
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [numPages])

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-12 h-12 text-primary-500 animate-spin mx-auto mb-4" />
                    <p className="text-white">Memuat buku...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center">
                <div className="text-center">
                    <p className="text-red-400 text-lg mb-4">{error}</p>
                    <button
                        onClick={() => navigate('/')}
                        className="text-primary-400 hover:text-primary-300"
                    >
                        Kembali ke Beranda
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-900 flex flex-col no-select">
            {/* Watermark */}
            <div className="watermark text-gray-600">
                Licensed to {profile?.full_name || user?.email}
            </div>

            {/* Top bar */}
            <header className="bg-gray-800/90 backdrop-blur border-b border-gray-700 py-3 px-4 flex items-center justify-between z-50">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-white font-medium line-clamp-1">{book?.title}</h1>
                        <p className="text-sm text-gray-400">{book?.author}</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Zoom controls */}
                    <button
                        onClick={handleZoomOut}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <ZoomOut className="w-5 h-5" />
                    </button>
                    <span className="text-sm text-gray-400 w-12 text-center">
                        {Math.round(scale * 100)}%
                    </span>
                    <button
                        onClick={handleZoomIn}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <ZoomIn className="w-5 h-5" />
                    </button>

                    <div className="w-px h-6 bg-gray-700 mx-2" />

                    {/* Home button */}
                    <button
                        onClick={() => navigate('/')}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <Home className="w-5 h-5" />
                    </button>
                </div>
            </header>

            {/* PDF viewer */}
            <main className="flex-1 overflow-auto flex items-start justify-center py-8 px-4">
                {pdfUrl ? (
                    <Document
                        file={pdfUrl}
                        onLoadSuccess={onDocumentLoadSuccess}
                        loading={
                            <div className="text-center py-12">
                                <Loader2 className="w-8 h-8 text-primary-500 animate-spin mx-auto mb-2" />
                                <p className="text-gray-400">Memuat halaman...</p>
                            </div>
                        }
                        error={
                            <div className="text-center py-12">
                                <p className="text-red-400">Gagal memuat PDF</p>
                            </div>
                        }
                    >
                        <Page
                            pageNumber={pageNumber}
                            scale={scale}
                            className="shadow-2xl"
                            renderTextLayer={true}
                            renderAnnotationLayer={true}
                        />
                    </Document>
                ) : (
                    <div className="text-center py-12">
                        <p className="text-gray-400">PDF tidak tersedia untuk buku ini</p>
                        <p className="text-sm text-gray-500 mt-2">
                            Silakan hubungi admin jika Anda membutuhkan bantuan
                        </p>
                    </div>
                )}
            </main>

            {/* Bottom navigation */}
            {numPages && (
                <footer className="bg-gray-800/90 backdrop-blur border-t border-gray-700 py-3 px-4 flex items-center justify-center gap-4 z-50">
                    <button
                        onClick={() => changePage(-1)}
                        disabled={pageNumber <= 1}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        <ChevronLeft className="w-6 h-6" />
                    </button>

                    <div className="flex items-center gap-2">
                        <input
                            type="number"
                            min={1}
                            max={numPages}
                            value={pageNumber}
                            onChange={(e) => {
                                const val = parseInt(e.target.value)
                                if (val >= 1 && val <= numPages) {
                                    setPageNumber(val)
                                }
                            }}
                            className="w-16 bg-gray-700 border border-gray-600 rounded-lg px-3 py-1.5 text-center text-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                        <span className="text-gray-400">dari {numPages}</span>
                    </div>

                    <button
                        onClick={() => changePage(1)}
                        disabled={pageNumber >= numPages}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        <ChevronRight className="w-6 h-6" />
                    </button>
                </footer>
            )}
        </div>
    )
}
