import type { ComponentType } from 'react'
import type { Area, GameId } from '../engine/types'
import type { GameProps } from './common'
import { NumberSpan } from './number-span/NumberSpan'
import { NBack } from './nback/NBack'
import { GridRecall } from './grid-recall/GridRecall'
import { PairFlip } from './pair-flip/PairFlip'
import { NameTag } from './name-tag/NameTag'
import { DeckReview } from './decks/DeckReview'
import * as span from './number-span/logic'
import * as nb from './nback/logic'
import * as grid from './grid-recall/logic'
import * as pf from './pair-flip/logic'
import * as nt from './name-tag/logic'

export interface GameDef {
  id: GameId
  area: Area
  title: string
  blurb: string
  howTo: string[]
  maxLevel: number
  describe: (level: number) => string
  tip: { title: string; text: string }
  Component: ComponentType<GameProps>
}

export const GAMES: Record<GameId, GameDef> = {
  'number-span': {
    id: 'number-span', area: 'wm', title: 'Number Span', maxLevel: span.MAX_LEVEL, Component: NumberSpan,
    blurb: 'Hold a string of digits in your head.',
    howTo: ['Digits appear one at a time.', 'Type them back when they stop.', 'From level 11 you type them backward.'],
    describe: (l) => { const c = span.spanConfig(l); return `${c.length} digits${c.backward ? ', backward' : ''}` },
    tip: { title: 'Chunking', text: 'Group digits into chunks of 2 or 3, like a phone number: 4-8-2-9-1-7 becomes 48 29 17. Three chunks are easier to hold than six digits.' },
  },
  nback: {
    id: 'nback', area: 'wm', title: 'N-Back Tiles', maxLevel: nb.MAX_LEVEL, Component: NBack,
    blurb: 'Track positions while new ones keep coming.',
    howTo: ['A tile lights up, then another, and so on.', 'Tap Match when the tile is in the same spot as N tiles ago.', 'Do not tap when it is not a match.'],
    describe: (l) => { const c = nb.nbackConfig(l); return `${c.n}-back, ${(c.intervalMs / 1000).toFixed(1)} s pace` },
    tip: { title: 'Say it quietly', text: 'Name each spot in your head ("top-left, middle, top-left"). A short spoken loop helps you keep the last few positions.' },
  },
  'grid-recall': {
    id: 'grid-recall', area: 'spatial', title: 'Grid Recall', maxLevel: grid.MAX_LEVEL, Component: GridRecall,
    blurb: 'Remember where the tiles lit up.',
    howTo: ['Some tiles light up together for a moment.', 'Tap every tile that lit up.', 'One wrong tap ends the round.'],
    describe: (l) => { const c = grid.gridConfig(l); return `${c.count} tiles on a ${c.size}×${c.size} grid` },
    tip: { title: 'See a shape', text: 'Do not memorise tiles one by one. Look for the shape they make together, like an L, a zigzag or a letter.' },
  },
  'pair-flip': {
    id: 'pair-flip', area: 'spatial', title: 'Pair Flip', maxLevel: pf.MAX_LEVEL, Component: PairFlip,
    blurb: 'Find matching pairs with as few misses as possible.',
    howTo: ['Flip two cards at a time.', 'Matching pairs stay face up.', 'Finish with no more misses than there are pairs.'],
    describe: (l) => `${pf.pairConfig(l).pairs} pairs`,
    tip: { title: 'Name the spot', text: 'When a card flips, tie its shape to its place: "star, top row, second". Words plus place stick better than the picture alone.' },
  },
  'name-tag': {
    id: 'name-tag', area: 'faces', title: 'Name Tag', maxLevel: nt.MAX_LEVEL, Component: NameTag,
    blurb: 'Put names to faces after a short break.',
    howTo: ['Study the faces and names.', 'Do a quick sum to clear your head.', 'Pick the right name for each face.'],
    describe: (l) => { const c = nt.nameConfig(l); return `${c.people} people${c.withDetail ? ' + jobs' : ''}` },
    tip: { title: 'Link name to face', text: 'Find one feature on the face and link it to the name: "Rosa has rosy cheeks", "Ben has big glasses". The odder the link, the better it sticks.' },
  },
  decks: {
    id: 'decks', area: 'facts', title: 'My Decks', maxLevel: 1, Component: DeckReview,
    blurb: 'Review your own flashcards when they are due.',
    howTo: ['Read the front and try to recall the back.', 'Tap Show Answer, then rate how well you knew it.', 'Cards you know well come back less often.'],
    describe: () => 'Due cards',
    tip: { title: 'Memory palace', text: 'Picture a walk through your home. Place each item you must remember at a stop: the door, the sofa, the sink. To recall, walk the route again.' },
  },
}

export const GAME_LIST: GameDef[] = Object.values(GAMES)

export const GAMES_BY_AREA: Record<Area, GameId[]> = {
  wm: ['number-span', 'nback'],
  spatial: ['grid-recall', 'pair-flip'],
  faces: ['name-tag'],
  facts: ['decks'],
}
