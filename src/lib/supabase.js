import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://siwdynclpicoatjcoxbl.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNpd2R5bmNscGljb2F0amNveGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg4NjIwODAsImV4cCI6MjA4NDQzODA4MH0.rTVrC8Wq7VWF5FypIzh0L58bSIklcwWDt6ixmgx_hoo'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Helper function to generate signed URL for secure PDFs
export async function getSignedPdfUrl(filePath, expiresIn = 3600) {
    const { data, error } = await supabase.storage
        .from('secure-pdfs')
        .createSignedUrl(filePath, expiresIn)

    if (error) {
        console.error('Error generating signed URL:', error)
        return null
    }

    return data.signedUrl
}

// Helper function to upload payment proof
export async function uploadPaymentProof(userId, file) {
    const fileExt = file.name.split('.').pop()
    const fileName = `${userId}/${Date.now()}.${fileExt}`

    const { data, error } = await supabase.storage
        .from('payment-proofs')
        .upload(fileName, file)

    if (error) {
        console.error('Error uploading payment proof:', error)
        return null
    }

    // Get public URL
    const { data: urlData } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(fileName)

    return urlData.publicUrl
}

// Helper to check library access
export async function checkLibraryAccess(userId, bookId) {
    const { data, error } = await supabase
        .from('library_access')
        .select('id')
        .eq('user_id', userId)
        .eq('book_id', bookId)
        .single()

    if (error && error.code !== 'PGRST116') {
        console.error('Error checking library access:', error)
        return false
    }

    return !!data
}
