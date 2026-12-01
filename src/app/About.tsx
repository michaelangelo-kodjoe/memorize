import { Sheet } from '../ui/ui'
import { ScoreExplainer } from './ScoreHelp'

/** Honest framing of what brain training can and cannot do. */
export function About({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} title="How Memorize Works" onClose={onClose}>
      <div className="space-y-3 font-semibold text-dim leading-relaxed" data-testid="about">
        <p><span className="text-ink font-extrabold">Games train the games.</span> Playing memory games makes you better at those games. Research finds that this mostly does not spread to everyday memory on its own, so treat the scores as a fun way to practise focus, not as a measure of your brain.</p>
        <p><span className="text-ink font-extrabold">What helps in real life:</span> reviewing the things you actually want to remember just before you forget them (spaced repetition, in the Decks tab), and using memory techniques like chunking, linking names to faces, and the memory palace. The tips before each game teach these.</p>
        <p><span className="text-ink font-extrabold">Also good for memory:</span> sleep, exercise and staying socially active.</p>
        <h3 className="text-ink font-display text-lg font-semibold pt-2">Memory Score</h3>
      </div>
      <ScoreExplainer />
      <div className="space-y-3 font-semibold text-dim leading-relaxed mt-3">
        <p><span className="text-ink font-extrabold">Your data</span> stays on this device. Nothing is sent anywhere. Use Export in Settings to back it up.</p>
      </div>
    </Sheet>
  )
}
