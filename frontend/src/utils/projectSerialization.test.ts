import { describe, expect, it } from 'vitest';

import { sanitizeProjectForSerialization } from './projectSerialization';
import type { Project } from '@/types'

describe('sanitizeProjectForSerialization', () => {
  it('removes reserved keys recursively (__nb* and __NB_*)', () => {
    const input: Project & any = {
      version: '1.0.0',
      projectName: 'Test',
      created: '2026-01-01T00:00:00.000Z',
      modified: '2026-01-01T00:00:00.000Z',
      pages: [
        {
          id: 'p1',
          name: 'Home',
          slug: '/',
          blocks: [
            {
              id: 'b1',
              type: 'text-magazine-01',
              version: '1.0.0',
              visible: true,
              data: {
                title: 'ok',
                __nbRuntimeData: { a: 1 },
                nested: {
                  keep: true,
                  __NB_PREVIEW: { b: 2 },
                  deep: [{ x: 1, __nbInternal: 123 }, { y: 2 }],
                },
              },
            },
          ],
        },
      ],
      __nbRuntimeData: { root: true },
    };

    const output = sanitizeProjectForSerialization(input);

    expect((output as any).__nbRuntimeData).toBeUndefined()

    const data = (output as any).pages?.[0]?.blocks?.[0]?.data
    expect(data).toEqual({
      title: 'ok',
      nested: {
        keep: true,
        deep: [{ x: 1 }, { y: 2 }],
      },
    })
  });

  it('does not mutate the input object', () => {
    const input: Project & any = {
      version: '1.0.0',
      projectName: 'Test',
      created: '2026-01-01T00:00:00.000Z',
      modified: '2026-01-01T00:00:00.000Z',
      pages: [],
      a: 1,
      nested: { __nbX: 1, b: 2 },
    };

    const before = JSON.parse(JSON.stringify(input));
    sanitizeProjectForSerialization(input);

    expect(input).toEqual(before);
  });

  it('keeps arrays and primitive values intact', () => {
    const input: Project & any = {
      version: '1.0.0',
      projectName: 'Test',
      created: '2026-01-01T00:00:00.000Z',
      modified: '2026-01-01T00:00:00.000Z',
      pages: [],
      arr: [1, 'x', null, { ok: true, __NB_TMP: 'nope' }],
      num: 1,
      str: 's',
      bool: false,
      nil: null,
    };

    const output = sanitizeProjectForSerialization(input);

    expect((output as any).arr).toEqual([1, 'x', null, { ok: true }])
    expect((output as any).num).toBe(1)
    expect((output as any).str).toBe('s')
    expect((output as any).bool).toBe(false)
    expect((output as any).nil).toBeNull()
  });
});
