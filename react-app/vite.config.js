
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';



//build into the Refad folder, and send /api to php while working on react
export default defineConfig(() => ({
    plugins: [react()],
    base: '/',
    server: {
        proxy: { '/api': 'http://localhost:8000' },
    },
    build: {
        outDir: '../Refad',
        emptyOutDir: false,
        rollupOptions: {
            output: {
                entryFileNames: 'build/app.js',
                chunkFileNames: 'build/[name].js',
                assetFileNames: 'build/[name][extname]',
            },
        },
    },
}));
