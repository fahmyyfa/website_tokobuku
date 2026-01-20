-- ============================================
-- KURNIA BUKU E-COMMERCE BOOKSTORE
-- Supabase Migration Script
-- ============================================
-- Run this script in Supabase SQL Editor
-- Dashboard > SQL Editor > New Query > Paste & Run
-- ============================================

-- ============================================
-- 1. PROFILES TABLE
-- ============================================
-- Stores user profile information with role-based access
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('admin', 'customer')),
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
    ON public.profiles FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- ============================================
-- 2. BOOKS TABLE
-- ============================================
-- Stores book catalog information
CREATE TABLE IF NOT EXISTS public.books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    description TEXT,
    category TEXT DEFAULT 'Umum',
    price INTEGER NOT NULL CHECK (price >= 0),
    cover_url TEXT,
    pdf_file_path TEXT, -- Path within secure-pdfs bucket
    is_published BOOLEAN NOT NULL DEFAULT false,
    rating REAL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
    rating_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

-- Books policies
CREATE POLICY "Anyone can view published books"
    ON public.books FOR SELECT
    USING (is_published = true);

CREATE POLICY "Admins can manage all books"
    ON public.books FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- ============================================
-- 3. TRANSACTIONS TABLE
-- ============================================
-- Stores payment transactions
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
    proof_url TEXT, -- Payment proof image URL
    total_amount INTEGER NOT NULL,
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Transactions policies
CREATE POLICY "Users can view own transactions"
    ON public.transactions FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create own transactions"
    ON public.transactions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all transactions"
    ON public.transactions FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can update transactions"
    ON public.transactions FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- ============================================
-- 4. LIBRARY ACCESS TABLE
-- ============================================
-- Stores granted book access per user
CREATE TABLE IF NOT EXISTS public.library_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
    transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, book_id)
);

-- Enable RLS
ALTER TABLE public.library_access ENABLE ROW LEVEL SECURITY;

-- Library access policies
CREATE POLICY "Users can view own library"
    ON public.library_access FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage library access"
    ON public.library_access FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- ============================================
-- 5. FUNCTIONS & TRIGGERS
-- ============================================

-- Function: Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        'customer'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: Create profile on auth.users insert
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers: Auto-update updated_at
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_books_updated_at
    BEFORE UPDATE ON public.books
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_transactions_updated_at
    BEFORE UPDATE ON public.transactions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at();

-- Function: Auto-grant library access when transaction verified
CREATE OR REPLACE FUNCTION public.handle_transaction_verified()
RETURNS TRIGGER AS $$
BEGIN
    -- Only trigger when status changes to 'verified'
    IF NEW.status = 'verified' AND (OLD.status IS NULL OR OLD.status != 'verified') THEN
        INSERT INTO public.library_access (user_id, book_id, transaction_id)
        VALUES (NEW.user_id, NEW.book_id, NEW.id)
        ON CONFLICT (user_id, book_id) DO NOTHING;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: Grant access on transaction approval
DROP TRIGGER IF EXISTS on_transaction_verified ON public.transactions;
CREATE TRIGGER on_transaction_verified
    AFTER UPDATE ON public.transactions
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_transaction_verified();

-- ============================================
-- 6. STORAGE BUCKETS
-- ============================================
-- Note: Create these buckets manually in Supabase Dashboard
-- Storage > Create new bucket

-- Bucket 1: secure-pdfs (PRIVATE)
-- - Set as Private bucket
-- - Files accessed only via Signed URLs

-- Bucket 2: payment-proofs (PUBLIC or PRIVATE)
-- - Stores payment receipt images
-- - Can be public for easy access in admin dashboard

-- ============================================
-- 7. STORAGE POLICIES
-- ============================================
-- Run these after creating the buckets

-- Policy for secure-pdfs bucket (admin upload only)
-- Only admins can upload PDFs
CREATE POLICY "Admins can upload PDFs"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'secure-pdfs' AND
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Policy for payment-proofs bucket
-- Users can upload their own payment proofs
CREATE POLICY "Users can upload payment proofs"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'payment-proofs' AND
        auth.uid() IS NOT NULL
    );

-- Users can view their own payment proofs
CREATE POLICY "Users can view own payment proofs"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'payment-proofs' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );

-- Admins can view all payment proofs
CREATE POLICY "Admins can view all payment proofs"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'payment-proofs' AND
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- ============================================
-- 8. SAMPLE DATA (OPTIONAL)
-- ============================================
-- Uncomment to add sample books for testing

/*
INSERT INTO public.books (title, author, description, category, price, cover_url, is_published, rating, rating_count)
VALUES
    ('Laskar Pelangi', 'Andrea Hirata', 'Novel inspiratif tentang pendidikan di Belitung', 'Novel', 85000, 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400', true, 4.8, 1250),
    ('Bumi Manusia', 'Pramoedya Ananta Toer', 'Tetralogi Buru bagian pertama', 'Novel', 95000, 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400', true, 4.9, 2100),
    ('Filosofi Teras', 'Henry Manampiring', 'Pengantar filsafat Stoa untuk kehidupan modern', 'Self-Help', 79000, 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=400', true, 4.7, 890),
    ('Atomic Habits', 'James Clear', 'Cara mudah membangun kebiasaan baik', 'Self-Help', 99000, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400', true, 4.8, 3200),
    ('Sapiens', 'Yuval Noah Harari', 'Sejarah singkat umat manusia', 'Sejarah', 125000, 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400', true, 4.6, 1560),
    ('Pulang', 'Tere Liye', 'Novel petualangan keluarga', 'Novel', 89000, 'https://images.unsplash.com/photo-1476275466078-4007374efbbe?w=400', true, 4.5, 780),
    ('The Psychology of Money', 'Morgan Housel', 'Pelajaran tentang uang dan kekayaan', 'Bisnis', 110000, 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400', true, 4.7, 2450),
    ('Dilan 1990', 'Pidi Baiq', 'Novel romantis anak SMA', 'Novel', 75000, 'https://images.unsplash.com/photo-1474366521946-c3d4b507abf2?w=400', true, 4.3, 5600);
*/

-- ============================================
-- SETUP COMPLETE!
-- ============================================
-- Next steps:
-- 1. Go to Storage > Create bucket "secure-pdfs" (Private)
-- 2. Go to Storage > Create bucket "payment-proofs" (Public)
-- 3. Upload sample book covers and PDFs
-- 4. To make a user admin: UPDATE profiles SET role = 'admin' WHERE id = 'user-uuid';
