import { Component, type ReactNode } from 'react'
import { pickData, useStore } from '../store/store'
import { downloadBackup } from '../lib/backup'

/** Last-resort screen so a crash never leaves a blank page, and data can still be saved. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="max-w-md mx-auto p-6 safe-top" role="alert" data-testid="crash">
        <h1 className="font-display text-3xl font-bold mt-10">Something went wrong</h1>
        <p className="text-dim font-semibold mt-2">Your data is still on this device. Save a backup, then reload.</p>
        <p className="text-sm text-dim mt-2 break-words">{this.state.error.message}</p>
        <div className="flex gap-2 mt-6">
          <button className="press clay-raised min-h-11 px-5 rounded-2xl font-bold flex-1" onClick={() => downloadBackup(pickData(useStore.getState()))}>Save Backup</button>
          <button className="press bg-accent text-on-accent min-h-11 px-5 rounded-2xl font-extrabold flex-1" onClick={() => location.reload()}>Reload</button>
        </div>
      </div>
    )
  }
}
