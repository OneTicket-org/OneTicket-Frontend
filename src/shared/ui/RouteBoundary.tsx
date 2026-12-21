import { Component, type ReactNode } from 'react'

export class RouteBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <section className="empty" role="alert">
      <strong>This page could not be displayed.</strong>
      <p>Reload the page to try again.</p>
      <button className="secondary" onClick={() => window.location.reload()}>Reload page</button>
    </section>
    return this.props.children
  }
}
