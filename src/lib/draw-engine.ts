/**
 * Secret Santa draw engine.
 *
 * Every participant gives exactly one gift and receives exactly one gift, nobody
 * draws themselves, exclusions and previous-year pairs are respected, and an
 * impossible set of rules is detected (with a human explanation) instead of
 * silently producing a bad draw. All randomness comes from the Web Crypto API.
 */
import type { Exclusion, ID, Pairing } from '@/lib/types'
import { secureShuffle } from '@/lib/random'

export const MIN_PARTICIPANTS = 3

export interface DrawInput {
  participants: Array<{ id: ID; name: string }>
  exclusions: Exclusion[]
  avoidPrevious: boolean
  previousPairs: Pairing[]
}

export interface FeasibilityIssue {
  code: 'too-few' | 'duplicate-id' | 'giver-blocked' | 'receiver-blocked' | 'group-blocked'
  message: string
  ids: ID[]
}

export interface Feasibility {
  ok: boolean
  issues: FeasibilityIssue[]
}

export type DrawResult =
  | { ok: true; assignments: Pairing[]; method: 'permutation' | 'backtracking' | 'matching' }
  | { ok: false; issues: FeasibilityIssue[] }

/** For each giver, the set of receivers they are allowed to draw. */
export function buildAllowed(input: DrawInput): Map<ID, Set<ID>> {
  const ids = input.participants.map((p) => p.id)
  const idSet = new Set(ids)
  const blocked = new Map<ID, Set<ID>>(ids.map((id) => [id, new Set([id])]))

  const block = (giver: ID, receiver: ID) => {
    if (idSet.has(giver) && idSet.has(receiver)) blocked.get(giver)!.add(receiver)
  }
  for (const ex of input.exclusions) {
    block(ex.giverId, ex.receiverId)
    if (ex.bidirectional) block(ex.receiverId, ex.giverId)
  }
  if (input.avoidPrevious) {
    for (const pair of input.previousPairs) block(pair.giverId, pair.receiverId)
  }

  const allowed = new Map<ID, Set<ID>>()
  for (const giver of ids) {
    const b = blocked.get(giver)!
    allowed.set(giver, new Set(ids.filter((r) => !b.has(r))))
  }
  return allowed
}

function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** Kuhn's augmenting-path maximum bipartite matching. Returns receiver → giver. */
function maxMatching(givers: ID[], allowed: Map<ID, Set<ID>>, shuffle: boolean): Map<ID, ID> {
  const matchOfReceiver = new Map<ID, ID>()
  const adjacency = new Map<ID, ID[]>()
  for (const g of givers) {
    const list = [...(allowed.get(g) ?? [])]
    adjacency.set(g, shuffle ? secureShuffle(list) : list)
  }
  const tryAssign = (giver: ID, seen: Set<ID>): boolean => {
    for (const r of adjacency.get(giver) ?? []) {
      if (seen.has(r)) continue
      seen.add(r)
      const current = matchOfReceiver.get(r)
      if (current === undefined || tryAssign(current, seen)) {
        matchOfReceiver.set(r, giver)
        return true
      }
    }
    return false
  }
  for (const g of shuffle ? secureShuffle(givers) : givers) tryAssign(g, new Set())
  return matchOfReceiver
}

/** Checks that a valid draw exists and explains why not when it doesn't. */
export function checkFeasibility(input: DrawInput): Feasibility {
  const issues: FeasibilityIssue[] = []
  const { participants } = input
  const name = new Map(participants.map((p) => [p.id, p.name]))

  if (new Set(participants.map((p) => p.id)).size !== participants.length) {
    issues.push({ code: 'duplicate-id', message: 'Some participants appear twice. Remove the duplicates and try again.', ids: [] })
    return { ok: false, issues }
  }
  if (participants.length < MIN_PARTICIPANTS) {
    issues.push({
      code: 'too-few',
      message: `A Secret Santa needs at least ${MIN_PARTICIPANTS} people. Add ${MIN_PARTICIPANTS - participants.length} more.`,
      ids: [],
    })
    return { ok: false, issues }
  }

  const allowed = buildAllowed(input)
  const givers = participants.map((p) => p.id)

  for (const g of givers) {
    if (allowed.get(g)!.size === 0) {
      issues.push({
        code: 'giver-blocked',
        message: `${name.get(g)} isn't allowed to give to anyone. Remove one of their exclusions.`,
        ids: [g],
      })
    }
  }
  for (const r of givers) {
    const canReceiveFrom = givers.filter((g) => allowed.get(g)!.has(r))
    if (canReceiveFrom.length === 0) {
      issues.push({
        code: 'receiver-blocked',
        message: `Nobody is allowed to give to ${name.get(r)}. Remove one of the exclusions that involve them.`,
        ids: [r],
      })
    }
  }
  if (issues.length) return { ok: false, issues }

  const matching = maxMatching(givers, allowed, false)
  if (matching.size === givers.length) return { ok: true, issues: [] }

  // Hall's theorem: find a group of givers whose combined options are too few.
  const matchedGiver = new Map<ID, ID>()
  for (const [r, g] of matching) matchedGiver.set(g, r)
  const unmatched = givers.find((g) => !matchedGiver.has(g))!
  const group = new Set<ID>([unmatched])
  const reach = new Set<ID>()
  const queue = [unmatched]
  while (queue.length) {
    const g = queue.shift()!
    for (const r of allowed.get(g)!) {
      if (reach.has(r)) continue
      reach.add(r)
      const owner = matching.get(r)
      if (owner !== undefined && !group.has(owner)) {
        group.add(owner)
        queue.push(owner)
      }
    }
  }
  const groupNames = [...group].map((id) => name.get(id)!)
  const reachNames = [...reach].map((id) => name.get(id)!)
  issues.push({
    code: 'group-blocked',
    message:
      `${listNames(groupNames)} (${group.size} people) can only give to ${listNames(reachNames)}` +
      ` (${reach.size} ${reach.size === 1 ? 'person' : 'people'}). Loosen an exclusion or previous-year rule for this group.`,
    ids: [...group],
  })
  return { ok: false, issues }
}

/** Returns a list of problems with a set of assignments; empty means valid. */
export function validateAssignments(input: DrawInput, assignments: Pairing[]): string[] {
  const errors: string[] = []
  const ids = new Set(input.participants.map((p) => p.id))
  const allowed = buildAllowed(input)
  const givers = new Set<ID>()
  const receivers = new Set<ID>()

  if (assignments.length !== ids.size) errors.push(`Expected ${ids.size} assignments, got ${assignments.length}.`)
  for (const { giverId, receiverId } of assignments) {
    if (!ids.has(giverId)) errors.push('An assignment has an unknown giver.')
    if (!ids.has(receiverId)) errors.push('An assignment has an unknown recipient.')
    if (giverId === receiverId) errors.push('Someone was assigned to themselves.')
    if (givers.has(giverId)) errors.push('Someone was given two recipients.')
    if (receivers.has(receiverId)) errors.push('Someone would receive two gifts.')
    givers.add(giverId)
    receivers.add(receiverId)
    if (giverId !== receiverId && ids.has(giverId) && !allowed.get(giverId)?.has(receiverId)) {
      errors.push('An assignment breaks an exclusion or previous-year rule.')
    }
  }
  for (const id of ids) {
    if (!givers.has(id)) errors.push('Someone was left without a recipient.')
    if (!receivers.has(id)) errors.push('Someone would not receive a gift.')
  }
  return [...new Set(errors)]
}

function tryPermutations(givers: ID[], allowed: Map<ID, Set<ID>>, attempts: number): Pairing[] | null {
  for (let a = 0; a < attempts; a++) {
    const receivers = secureShuffle(givers)
    if (givers.every((g, i) => allowed.get(g)!.has(receivers[i]))) {
      return givers.map((g, i) => ({ giverId: g, receiverId: receivers[i] }))
    }
  }
  return null
}

function tryBacktracking(givers: ID[], allowed: Map<ID, Set<ID>>, nodeLimit: number): Pairing[] | null {
  // Most-constrained givers first; random tie-break comes from the pre-shuffle.
  const order = secureShuffle(givers).sort((a, b) => allowed.get(a)!.size - allowed.get(b)!.size)
  const used = new Set<ID>()
  const result: Pairing[] = []
  let nodes = 0

  const step = (i: number): boolean => {
    if (i === order.length) return true
    if (++nodes > nodeLimit) return false
    const giver = order[i]
    for (const r of secureShuffle([...allowed.get(giver)!])) {
      if (used.has(r)) continue
      used.add(r)
      result.push({ giverId: giver, receiverId: r })
      // Forward check: every remaining giver still has an option.
      const viable = order.slice(i + 1).every((g) => [...allowed.get(g)!].some((x) => !used.has(x)))
      if (viable && step(i + 1)) return true
      used.delete(r)
      result.pop()
    }
    return false
  }
  return step(0) ? result : null
}

export interface GenerateOptions {
  permutationAttempts?: number
  backtrackingNodeLimit?: number
}

/** Generates a random valid draw, or explains why none exists. */
export function generateAssignments(input: DrawInput, options: GenerateOptions = {}): DrawResult {
  const feasibility = checkFeasibility(input)
  if (!feasibility.ok) return { ok: false, issues: feasibility.issues }

  const allowed = buildAllowed(input)
  const givers = input.participants.map((p) => p.id)
  const finish = (assignments: Pairing[], method: 'permutation' | 'backtracking' | 'matching'): DrawResult => {
    const errors = validateAssignments(input, assignments)
    if (errors.length) {
      return { ok: false, issues: errors.map((message) => ({ code: 'group-blocked' as const, message, ids: [] })) }
    }
    // Present in a shuffled order so array position reveals nothing.
    return { ok: true, assignments: secureShuffle(assignments), method }
  }

  // 1. Uniform: random permutations, keep the first that satisfies every rule.
  const perm = tryPermutations(givers, allowed, options.permutationAttempts ?? 400)
  if (perm) return finish(perm, 'permutation')

  // 2. Heavily constrained groups: randomised backtracking with forward checking.
  const bt = tryBacktracking(givers, allowed, options.backtrackingNodeLimit ?? 50_000)
  if (bt) return finish(bt, 'backtracking')

  // 3. Guaranteed fallback (feasibility already proven): randomised perfect matching.
  const matching = maxMatching(givers, allowed, true)
  const assignments = [...matching].map(([receiverId, giverId]) => ({ giverId, receiverId }))
  return finish(assignments, 'matching')
}

export function toDrawInput(event: {
  participants: Array<{ id: ID; name: string }>
  exclusions: Exclusion[]
  rules: { avoidPrevious: boolean; previousPairs: Pairing[] }
}): DrawInput {
  return {
    participants: event.participants.map((p) => ({ id: p.id, name: p.name })),
    exclusions: event.exclusions,
    avoidPrevious: event.rules.avoidPrevious,
    previousPairs: event.rules.previousPairs,
  }
}
