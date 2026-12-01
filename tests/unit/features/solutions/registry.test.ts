import { describe, expect, it } from 'vitest';
import { createSolutionRegistry } from '../../../../features/solutions/solutionRegistry';

/** AC-022：注册表暴露的 validateInput 必须有正负向断言。 */
describe('solution validateInput', () => {
  it('accepts valid n for every solution', () => {
    for (const solution of createSolutionRegistry(5)) {
      expect(solution.validateInput('5')).toEqual({ valid: true, parsed: 5 });
    }
  });

  it('rejects invalid n for every solution', () => {
    for (const solution of createSolutionRegistry(5)) {
      for (const raw of ['', 'abc', '0', '46', '1.5']) {
        const result = solution.validateInput(raw);
        expect(result.valid).toBe(false);
        expect(result.error).toBeTruthy();
      }
    }
  });

  it('generateRandom output passes validateInput', () => {
    for (const solution of createSolutionRegistry(5)) {
      for (let round = 0; round < 10; round += 1) {
        expect(solution.validateInput(solution.generateRandom()).valid).toBe(true);
      }
    }
  });
});
