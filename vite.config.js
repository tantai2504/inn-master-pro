import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react'; // 1. Import plugin react

export default defineConfig({
    plugins: [
        laravel({
            // 2. Đổi app.js thành app.tsx vì bạn dùng TypeScript
            input: ['resources/css/app.css', 'resources/js/index.tsx'],
            refresh: true,
        }),
        react(), // 3. Thêm plugin react vào danh sách
        tailwindcss(),
    ],
    // 4. Thêm Alias để các đường dẫn import @/... từ mẫu cũ hoạt động chính xác
    resolve: {
        alias: {
            '@': '/resources/js',
        },
    },
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
});
