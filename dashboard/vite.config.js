import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Reads VITE_SUPABASE_* from the main site's .env.local (one folder up).
export default defineConfig({ plugins: [react()], envDir: '..' })
