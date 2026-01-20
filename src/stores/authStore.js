import { create } from 'zustand'
import { supabase } from '../lib/supabase'

export const useAuthStore = create((set, get) => ({
    user: null,
    profile: null,
    loading: true,

    // Initialize auth state
    initialize: async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession()

            if (session?.user) {
                const profile = await get().fetchProfile(session.user.id)
                set({ user: session.user, profile, loading: false })
            } else {
                set({ user: null, profile: null, loading: false })
            }

            // Listen for auth changes
            supabase.auth.onAuthStateChange(async (event, session) => {
                if (session?.user) {
                    const profile = await get().fetchProfile(session.user.id)
                    set({ user: session.user, profile })
                } else {
                    set({ user: null, profile: null })
                }
            })
        } catch (error) {
            console.error('Auth initialization error:', error)
            set({ loading: false })
        }
    },

    // Fetch user profile
    fetchProfile: async (userId) => {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single()

        if (error) {
            console.error('Error fetching profile:', error)
            return null
        }

        return data
    },

    // Sign up
    signUp: async (email, password, fullName) => {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: fullName
                }
            }
        })

        if (error) throw error
        return data
    },

    // Sign in
    signIn: async (email, password) => {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        })

        if (error) throw error
        return data
    },

    // Sign out
    signOut: async () => {
        const { error } = await supabase.auth.signOut()
        if (error) throw error
        set({ user: null, profile: null })
    },

    // Check if user is admin
    isAdmin: () => {
        const { profile } = get()
        return profile?.role === 'admin'
    }
}))
