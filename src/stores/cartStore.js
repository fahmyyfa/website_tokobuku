import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useCartStore = create(
    persist(
        (set, get) => ({
            items: [],

            // Add item to cart
            addItem: (book) => {
                const { items } = get()
                const exists = items.find(item => item.id === book.id)

                if (!exists) {
                    set({ items: [...items, book] })
                }
            },

            // Remove item from cart
            removeItem: (bookId) => {
                const { items } = get()
                set({ items: items.filter(item => item.id !== bookId) })
            },

            // Check if item is in cart
            isInCart: (bookId) => {
                const { items } = get()
                return items.some(item => item.id === bookId)
            },

            // Get cart total
            getTotal: () => {
                const { items } = get()
                return items.reduce((sum, item) => sum + item.price, 0)
            },

            // Clear cart
            clearCart: () => set({ items: [] }),

            // Get cart count
            getCount: () => get().items.length
        }),
        {
            name: 'kurnia-buku-cart'
        }
    )
)
