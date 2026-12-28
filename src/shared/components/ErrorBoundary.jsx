import { Component } from 'react';
import './ErrorBoundary.css';

/** Shows a friendly message instead of a blank page if something breaks. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Travel Route Planner error:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="error-screen">
        <h1>Something went wrong</h1>
        <p>Please refresh the page. Your saved trips are kept on this device.</p>
        <button onClick={() => window.location.reload()}>Refresh</button>
      </div>
    );
  }
}
