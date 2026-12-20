import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'vendor-react', test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/ },
              { name: 'vendor-firebase', test: /[\\/]node_modules[\\/](firebase|@firebase)[\\/]/ },
              { name: 'vendor-ui', test: /[\\/]node_modules[\\/](lucide-react|motion|framer-motion)[\\/]/ },
              { name: 'game-world-data', test: /[\\/]src[\\/]data[\\/](worldMaps|interiors|dialogueEn)[\\/]/ },
              { name: 'game-dex-data', test: /[\\/]src[\\/]data[\\/](pokemonData|canonLearnsets|moves|baseStatsOverride|abilitiesOverride|pokedexDirectory)[\\/]/ },
            ],
          },
        },
      },
      chunkSizeWarningLimit: 1200,
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      // ignored: pastas de BUILD (Electron .exe/.dll travados = EBUSY, assets
      // do Android, dist) não são fonte — vigiar elas fazia o dev server
      // spammar "page reload" infinito e travar o HMR.
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {
              ignored: [
                '**/release/**',
                '**/release-win/**',
                '**/android/**',
                '**/dist/**',
                '**/assets-backup/**',
                '**/test-out.txt',
                '**/*.apk',
              ],
            },
    },
  };
});
