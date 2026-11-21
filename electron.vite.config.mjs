// @ts-nocheck
import { defineConfig } from 'electron-vite';
import riot from 'rollup-plugin-riot'; 
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  main: {
  },
  preload: {
  },
  renderer: {
    plugins: [riot()],
    extensions: ['.js', '.mjs', '.riot'],
    build: {
      rollupOptions: {
        input: {
          index: path.resolve(__dirname, 'src/renderer/index.html'),
          player: path.resolve(__dirname, 'src/renderer/player.html'),
        }
      }
    }
  }
});
