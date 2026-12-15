import { describe, expect, it } from 'vitest'
import type { Exclusion, Pairing } from '@/lib/types'
import { buildAllowed, checkFeasibility, generateAssignments, validateAssignments, type DrawInput } from './draw-engine'

const people = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Person ${i}` }))
const input = (n: number, exclusions: Exclusion[] = [], previousPairs: Pairing[] = [], avoidPrevious = true): DrawInput => ({
  participants: people(n),
  exclusions,
  previousPairs,
  avoidPrevious,
})
const ex = (giverId: string, receiverId: string, bidirectional = true): Exclusion => ({ id: `${giverId}-${receiverId}`, giverId, receiverId, bidirectional })

function expectValid(i: DrawInput, assignments: Pairing[]) {
  expect(validateAssignments(i, assignments)).toEqual([])
  const givers = new Set(assignments.map((a) => a.giverId))
  const receivers = new Set(assignments.map((a) => a.receiverId))
  expect(givers.size).toBe(i.participants.length)
  expect(receivers.size).toBe(i.participants.length)
  for (const a of assignments) expect(a.giverId).not.toBe(a.receiverId)
}

describe('draw engine', () => {
  it('never assigns anyone to themselves (many runs, several sizes)', () => {
    for (const n of [3, 4, 5, 8, 13]) {
      for (let run = 0; run < 100; run++) {
        const i = input(n)
        const r = generateAssignments(i)
        expect(r.ok).toBe(true)
        if (r.ok) expectValid(i, r.assignments)
      }
    }
  })

  it('never gives anyone two gifts (no duplicate recipients)', () => {
    const i = input(30)
    for (let run = 0; run < 50; run++) {
      const r = generateAssignments(i)
      if (!r.ok) throw new Error('draw failed')
      expect(new Set(r.assignments.map((a) => a.receiverId)).size).toBe(30)
    }
  })

  it('handles large groups', () => {
    const i = input(250)
    const r = generateAssignments(i)
    expect(r.ok).toBe(true)
    if (r.ok) expectValid(i, r.assignments)
  })

  it('respects one-way exclusions', () => {
    const i = input(4, [ex('p0', 'p1', false)])
    for (let run = 0; run < 200; run++) {
      const r = generateAssignments(i)
      if (!r.ok) throw new Error('draw failed')
      expect(r.assignments.find((a) => a.giverId === 'p0')!.receiverId).not.toBe('p1')
    }
  })

  it('respects bidirectional exclusions both ways', () => {
    const i = input(5, [ex('p0', 'p1'), ex('p2', 'p3')])
    for (let run = 0; run < 200; run++) {
      const r = generateAssignments(i)
      if (!r.ok) throw new Error('draw failed')
      const to = (g: string) => r.assignments.find((a) => a.giverId === g)!.receiverId
      expect(to('p0')).not.toBe('p1')
      expect(to('p1')).not.toBe('p0')
      expect(to('p2')).not.toBe('p3')
      expect(to('p3')).not.toBe('p2')
    }
  })

  it('respects previous-year pairings when enabled', () => {
    const prev: Pairing[] = [
      { giverId: 'p0', receiverId: 'p1' },
      { giverId: 'p1', receiverId: 'p2' },
      { giverId: 'p2', receiverId: 'p3' },
      { giverId: 'p3', receiverId: 'p0' },
    ]
    const i = input(5, [], prev, true)
    for (let run = 0; run < 200; run++) {
      const r = generateAssignments(i)
      if (!r.ok) throw new Error('draw failed')
      for (const p of prev) {
        expect(r.assignments.some((a) => a.giverId === p.giverId && a.receiverId === p.receiverId)).toBe(false)
      }
    }
  })

  it('ignores previous-year pairings when disabled', () => {
    const allowed = buildAllowed(input(3, [], [{ giverId: 'p0', receiverId: 'p1' }], false))
    expect(allowed.get('p0')!.has('p1')).toBe(true)
  })

  it('finds the single valid draw in a tightly constrained group', () => {
    // Only cycle p0→p1→p2→p3→p0 is allowed.
    const exclusions = [ex('p0', 'p2', false), ex('p0', 'p3', false), ex('p1', 'p3', false), ex('p1', 'p0', false), ex('p2', 'p0', false), ex('p2', 'p1', false), ex('p3', 'p1', false), ex('p3', 'p2', false)]
    const i = input(4, exclusions)
    const r = generateAssignments(i, { permutationAttempts: 0 })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expectValid(i, r.assignments)
      const to = Object.fromEntries(r.assignments.map((a) => [a.giverId, a.receiverId]))
      expect(to).toEqual({ p0: 'p1', p1: 'p2', p2: 'p3', p3: 'p0' })
    }
  })

  it('falls back to matching when backtracking is cut short', () => {
    const i = input(6, [ex('p0', 'p1'), ex('p2', 'p3')])
    const r = generateAssignments(i, { permutationAttempts: 0, backtrackingNodeLimit: 0 })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.method).toBe('matching')
      expectValid(i, r.assignments)
    }
  })

  it('rejects fewer than three participants', () => {
    const r = generateAssignments(input(2))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.issues[0].code).toBe('too-few')
  })

  it('explains when someone cannot give to anyone', () => {
    const r = checkFeasibility(input(3, [ex('p0', 'p1', false), ex('p0', 'p2', false)]))
    expect(r.ok).toBe(false)
    expect(r.issues[0].code).toBe('giver-blocked')
    expect(r.issues[0].message).toContain('Person 0')
  })

  it('explains when nobody can give to someone', () => {
    const r = checkFeasibility(input(3, [ex('p1', 'p0', false), ex('p2', 'p0', false)]))
    expect(r.ok).toBe(false)
    expect(r.issues.some((x) => x.code === 'receiver-blocked' && x.ids.includes('p0'))).toBe(true)
  })

  it('explains a group-level (Hall) conflict', () => {
    // p0 and p1 may both only give to p2.
    const r = checkFeasibility(input(4, [ex('p0', 'p1', false), ex('p0', 'p3', false), ex('p1', 'p0', false), ex('p1', 'p3', false)]))
    expect(r.ok).toBe(false)
    expect(r.issues[0].code).toBe('group-blocked')
    expect(r.issues[0].ids.sort()).toEqual(['p0', 'p1'])
    expect(r.issues[0].message).toContain('can only give to Person 2')
  })

  it('never returns an invalid draw for impossible rules', () => {
    const r = generateAssignments(input(3, [ex('p0', 'p1'), ex('p1', 'p2'), ex('p0', 'p2')]))
    expect(r.ok).toBe(false)
  })

  it('validator catches broken assignments', () => {
    const i = input(3)
    expect(validateAssignments(i, [{ giverId: 'p0', receiverId: 'p0' }, { giverId: 'p1', receiverId: 'p2' }, { giverId: 'p2', receiverId: 'p1' }])).toContain('Someone was assigned to themselves.')
    expect(validateAssignments(i, [{ giverId: 'p0', receiverId: 'p1' }, { giverId: 'p1', receiverId: 'p1' }, { giverId: 'p2', receiverId: 'p0' }]).join()).toMatch(/two gifts/)
    expect(validateAssignments(i, [{ giverId: 'p0', receiverId: 'p1' }])).not.toEqual([])
  })

  it('produces varied results (randomness sanity check)', () => {
    const i = input(6)
    const seen = new Set<string>()
    for (let run = 0; run < 60; run++) {
      const r = generateAssignments(i)
      if (r.ok) seen.add(r.assignments.map((a) => `${a.giverId}>${a.receiverId}`).sort().join('|'))
    }
    expect(seen.size).toBeGreaterThan(20)
  })

  it('distributes recipients roughly uniformly for an unconstrained group', () => {
    const i = input(4)
    const counts: Record<string, number> = { p1: 0, p2: 0, p3: 0 }
    const runs = 3000
    for (let run = 0; run < runs; run++) {
      const r = generateAssignments(i)
      if (r.ok) counts[r.assignments.find((a) => a.giverId === 'p0')!.receiverId]++
    }
    for (const c of Object.values(counts)) expect(c / runs).toBeGreaterThan(0.27)
  })
})
