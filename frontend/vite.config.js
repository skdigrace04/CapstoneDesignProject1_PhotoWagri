import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/login.php': 'http://localhost:8000',
      '/post.php': 'http://localhost:8000',
      '/check_id.php': 'http://localhost:8000',
      '/session_check.php': 'http://localhost:8000',
      '/logout.php': 'http://localhost:8000',
      '/generate_character.php': 'http://localhost:8000',
      '/characters.php': 'http://localhost:8000',
      '/storage_image.php': 'http://localhost:8000',
      '/generate_motions.php': 'http://localhost:8000',
    },
  },
});