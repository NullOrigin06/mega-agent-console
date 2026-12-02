import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/ibm-plex-sans/700.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/600.css'
import './index.css'
import App from './App.tsx'
import { queryClient } from './queryClient'
import { refreshRuntimeApiBaseUrl } from './api/realApi'

import { captureUrlToken } from "./utils/urlToken";
const startupToken = captureUrlToken();

// Resolve the API address before the first query fires, so no request is
// ever sent to a stale build-time URL.
void refreshRuntimeApiBaseUrl().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App initialToken={startupToken} />
        <Toaster theme="dark" position="top-right" richColors />
      </QueryClientProvider>
    </StrictMode>,
  )
})
