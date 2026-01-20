import { Link } from 'react-router-dom'
import { ShoppingCart, Check } from 'lucide-react'
import StarRating from './StarRating'
import { useCartStore } from '../stores/cartStore'

export default function BookCard({ book }) {
    const { addItem, removeItem, isInCart } = useCartStore()
    const inCart = isInCart(book.id)

    const formatPrice = (price) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(price)
    }

    const handleCartClick = (e) => {
        e.preventDefault()
        e.stopPropagation()

        if (inCart) {
            removeItem(book.id)
        } else {
            addItem(book)
        }
    }

    return (
        <Link
            to={`/book/${book.id}`}
            className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 card-hover"
        >
            {/* Cover image */}
            <div className="relative aspect-[3/4] overflow-hidden bg-gray-100">
                <img
                    src={book.cover_url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400'}
                    alt={book.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {/* Price badge */}
                <div className="absolute top-3 right-3">
                    <span className="price-tag">
                        {formatPrice(book.price)}
                    </span>
                </div>

                {/* Cart button */}
                <button
                    onClick={handleCartClick}
                    className={`absolute bottom-3 right-3 w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 ${inCart
                            ? 'bg-accent-500 text-white'
                            : 'bg-white text-gray-700 hover:bg-primary-500 hover:text-white'
                        }`}
                >
                    {inCart ? (
                        <Check className="w-5 h-5" />
                    ) : (
                        <ShoppingCart className="w-5 h-5" />
                    )}
                </button>
            </div>

            {/* Content */}
            <div className="p-4">
                <h3 className="font-semibold text-gray-900 line-clamp-2 mb-1 group-hover:text-primary-500 transition-colors">
                    {book.title}
                </h3>
                <p className="text-sm text-gray-500 mb-2">{book.author}</p>
                <StarRating rating={book.rating || 0} />
            </div>
        </Link>
    )
}
