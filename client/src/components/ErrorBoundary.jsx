import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, RotateCw } from 'lucide-react'

export default class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('CampusNest UI error', error?.name, info?.componentStack) }
  render() {
    if (!this.state.error) return this.props.children
    return <div className="page-wrap error-boundary"><p className="eyebrow">Something went off track</p><h1>Let’s get you <em>back home.</em></h1><p>The page could not be displayed. Your account and listing data are still saved.</p><div><button className="button button-dark" onClick={() => { this.setState({ error: null }); window.location.reload() }}><RotateCw size={16} />Reload page</button><Link className="button button-outline" to="/"><ArrowLeft size={16} />Go home</Link></div></div>
  }
}
