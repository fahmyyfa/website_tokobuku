import { Star } from 'lucide-react'

export default function StarRating({ rating = 0, size = 'sm' }) {
    const fullStars = Math.floor(rating)
    const hasHalfStar = rating % 1 >= 0.5
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0)

    const starSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'

    return (
        <div className="flex items-center gap-0.5">
            {/* Full stars */}
            {[...Array(fullStars)].map((_, i) => (
                <Star
                    key={`full-${i}`}
                    className={`${starSize} fill-amber-400 text-amber-400`}
                />
            ))}

            {/* Half star */}
            {hasHalfStar && (
                <div className="relative">
                    <Star className={`${starSize} text-gray-300`} />
                    <div className="absolute inset-0 overflow-hidden w-1/2">
                        <Star className={`${starSize} fill-amber-400 text-amber-400`} />
                    </div>
                </div>
            )}

            {/* Empty stars */}
            {[...Array(emptyStars)].map((_, i) => (
                <Star
                    key={`empty-${i}`}
                    className={`${starSize} text-gray-300`}
                />
            ))}

            {/* Rating number */}
            <span className="ml-1 text-sm font-medium text-gray-600">
                {rating.toFixed(1)}
            </span>
        </div>
    )
}
