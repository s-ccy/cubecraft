import { describe, expect, it } from 'vitest'
import { LESSONS, MODULE_IDS } from '../../src/data/learn'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, invertAlgorithm, parseAlgorithm } from '../../src/core/cube/moves'
import { LANGUAGES, resources } from '../../src/locales'

describe('learn course data', () => {
  it('uses unique lesson ids', () => {
    const ids = LESSONS.map((lesson) => lesson.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('parses every demo algorithm', () => {
    for (const lesson of LESSONS) {
      for (const demo of lesson.demos) {
        expect(() => parseAlgorithm(demo.moves), `${lesson.id}/${demo.id}`).not.toThrow()
      }
    }
  })

  it('has lesson text for every lesson in every language', () => {
    for (const { code } of LANGUAGES) {
      const learn = resources[code].translation.learn as {
        lessons: Record<string, { demos?: Record<string, unknown> }>
        ui: {
          modules: Record<string, unknown>
          moduleDescriptions: Record<string, unknown>
        }
      }
      for (const lesson of LESSONS) {
        expect(learn.lessons[lesson.id], `${code}/${lesson.id}`).toBeDefined()
        for (const demo of lesson.demos) {
          if (!demo.explanationKey) continue
          const descriptionId = demo.explanationKey.split('.').pop()
          expect(descriptionId).toBeDefined()
          if (!descriptionId) continue
          expect(learn.lessons[lesson.id].demos?.[descriptionId], `${code}/${lesson.id}/${demo.id}`).toBeTruthy()
        }
      }
      expect(learn.ui.modules['5'], `${code}/module 5`).toBeDefined()
      expect(learn.ui.modules['6'], `${code}/module 6`).toBeDefined()
      expect(learn.ui.modules['7'], `${code}/module 7`).toBeDefined()
      expect(learn.ui.modules['8'], `${code}/module 8`).toBeDefined()
      expect(learn.ui.modules['9'], `${code}/module 9`).toBeDefined()
      expect(learn.ui.moduleDescriptions['5'], `${code}/module 5 description`).toBeDefined()
      expect(learn.ui.moduleDescriptions['6'], `${code}/module 6 description`).toBeDefined()
      expect(learn.ui.moduleDescriptions['7'], `${code}/module 7 description`).toBeDefined()
      expect(learn.ui.moduleDescriptions['8'], `${code}/module 8 description`).toBeDefined()
      expect(learn.ui.moduleDescriptions['9'], `${code}/module 9 description`).toBeDefined()
    }
  })

  it('explains both middle-edge insertions and recovery cases', () => {
    const lesson = resources.en.translation.learn as {
      lessons: Record<string, { sections: { heading: string; paragraphs?: string[] }[] }>
    }
    const sections = lesson.lessons['middle-layer-edges'].sections
    const algorithm = sections.find((section) => section.heading === 'Algorithm')?.paragraphs?.join(' ')
    const mistakes = sections.find((section) => section.heading === 'Common mistakes')?.paragraphs?.join(' ')
    expect(algorithm).toContain("D R D' R' D' B' D B")
    expect(algorithm).toContain("D' L' D L D B D' B'")
    expect(mistakes).toContain('eject it into the yellow layer')
    expect(mistakes).toContain('Do not insert a yellow edge')
  })

  it('includes OLL, PLL, and alternative advanced methods in the later modules', () => {
    expect(MODULE_IDS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(LESSONS.filter((lesson) => lesson.module === 5).map((lesson) => lesson.id)).toEqual([
      'oll-overview',
      'pll-overview',
      'oll-two-look',
      'pll-two-look',
      'last-layer-recognition',
    ])
    expect(LESSONS.filter((lesson) => lesson.module === 6).map((lesson) => lesson.id)).toEqual([
      'cfop-method',
      'f2l-overview',
      'advanced-f2l-cases',
      'efficient-cross',
      'lookahead-technique',
      'finger-tricks',
      'advanced-practice',
    ])
    expect(LESSONS.filter((lesson) => lesson.module === 7).map((lesson) => lesson.id)).toEqual([
      'roux-method',
      'zz-method',
      'petrus-method',
      'other-solving-methods',
    ])
    expect(LESSONS.filter((lesson) => lesson.module === 8).map((lesson) => lesson.id)).toEqual([
      'commutators-conjugates',
      'move-cancellation',
      'cube-rotations',
      'move-efficiency',
      'algorithm-optimization',
      'recognition-techniques',
    ])
    expect(LESSONS.filter((lesson) => lesson.module === 9).map((lesson) => lesson.id)).toEqual([
      'case-study-sledgehammer',
      'case-study-sune',
      'case-study-antisune',
      'case-study-oll33',
      'case-study-tperm',
      'case-study-yperm',
      'case-study-uaperm',
      'case-study-jbperm',
    ])
  })

  it('gives every Module 9 case study an explained demo that plays to a solved cube', () => {
    const visualLessons = LESSONS.filter((lesson) => lesson.module === 9)
    for (const lesson of visualLessons) {
      expect(lesson.demos.length, lesson.id).toBeGreaterThan(0)
      for (const demo of lesson.demos) {
        expect(demo.startFromCase, `${lesson.id}/${demo.id}`).toBe(true)
        const moves = parseAlgorithm(demo.moves)
        const start = applyAlgorithm(SOLVED_FACELETS, invertAlgorithm(moves))
        expect(applyAlgorithm(start, moves), `${lesson.id}/${demo.id}`).toBe(SOLVED_FACELETS)
      }
    }
  })

  it('uses the established Sexy Move as the commutator example', () => {
    const lesson = LESSONS.find((entry) => entry.id === 'commutators-conjugates')
    expect(lesson?.demos[0].moves).toBe("R U R' U'")
    expect(applyAlgorithm(SOLVED_FACELETS, parseAlgorithm("R U R' U'"))).not.toBe(SOLVED_FACELETS)
  })

  it('uses an identity only to demonstrate move cancellation', () => {
    const lesson = LESSONS.find((entry) => entry.id === 'move-cancellation')
    const demo = lesson?.demos[0]
    expect(demo?.moves).toBe("R U U' R'")
    expect(applyAlgorithm(SOLVED_FACELETS, parseAlgorithm(demo?.moves ?? ''))).toBe(SOLVED_FACELETS)
  })
})
