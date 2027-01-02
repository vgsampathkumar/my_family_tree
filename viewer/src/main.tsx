import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main style={{ fontFamily: 'system-ui,sans-serif', padding: 32, maxWidth: 560, margin: '10vh auto', textAlign: 'center' }}>
        <div aria-hidden="true" style={{ fontSize: 36, color: '#c19a2e' }}>❦</div>
        <h1 style={{ fontFamily: 'Georgia,serif', color: '#3d0f1a' }}>Something tangled in the branches</h1>
        <p>Your family file on your device has not been changed. Reload to try again — if it keeps happening, open the file in Chrome or Edge and export a fresh JSON copy.</p>
        <button className="btn btn-primary btn-lg" onClick={() => window.location.reload()}>Reload Paramparai</button>
      </main>
    )
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
