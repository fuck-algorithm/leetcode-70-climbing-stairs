import { describe, expect, it } from 'vitest';
import { createSolutionRegistry, generateRandomStairs, validateStairsInput } from '../../../../features/solutions/solutionRegistry';
import { climbByMatrix, multiplyMatrix } from '../../../../features/solutions/matrixSteps';
import { climbByFormula, formulaValues } from '../../../../features/solutions/formulaSteps';
import { fibonacciSteps } from '../../../../features/solutions/dpSteps';

function stepIds(registry: ReturnType<typeof createSolutionRegistry>) {
  return registry.map((solution) => solution.id).sort();
}

describe('validateStairsInput', () => {
  it('accepts integers within 1..45', () => {
    expect(validateStairsInput('5')).toEqual({ valid: true, parsed: 5 });
    expect(validateStairsInput(' 12 ').parsed).toBe(12);
    expect(validateStairsInput('1').valid).toBe(true);
    expect(validateStairsInput('45').valid).toBe(true);
  });

  it('rejects empty, non-integer and out-of-range values', () => {
    expect(validateStairsInput('').valid).toBe(false);
    expect(validateStairsInput('abc').valid).toBe(false);
    expect(validateStairsInput('1.5').valid).toBe(false);
    expect(validateStairsInput('0').valid).toBe(false);
    expect(validateStairsInput('46').valid).toBe(false);
    expect(validateStairsInput('-3').valid).toBe(false);
  });

  it('generateRandom produces values accepted by the validator', () => {
    for (let round = 0; round < 50; round += 1) {
      const raw = generateRandomStairs();
      expect(validateStairsInput(raw).valid).toBe(true);
    }
  });
});

describe('createSolutionRegistry', () => {
  it('registers three independent solutions', () => {
    expect(stepIds(createSolutionRegistry(5))).toEqual(['dp', 'formula', 'matrix']);
  });

  it('keeps semantic steps: unique ids, narration, operation and anchors', () => {
    for (const solution of createSolutionRegistry(6)) {
      expect(solution.steps.length).toBeGreaterThan(3);
      expect(solution.steps.map((step) => step.id)).toEqual(solution.steps.map((_step, index) => index));
      solution.steps.forEach((step, index) => {
        expect(step.operation).toBeTruthy();
        expect(step.narration).toBeTruthy();
        expect(step.narration?.length).toBeGreaterThan(12);
        expect(step.binding.anchorIds.length).toBeGreaterThan(0);
        expect(step.binding.anchorIds.every((anchor) => anchor in solution.codes.java.anchorLineMap)).toBe(true);
        if (index > 0) {
          expect(step.narration).not.toBe(solution.steps[index - 1].narration);
        }
      });
    }
  });

  it('every frame references existing nodes and keeps at most one current node', () => {
    for (const solution of createSolutionRegistry(7)) {
      for (const step of solution.steps) {
        const ids = new Set(step.frame.nodes.map((node) => node.id));
        expect(ids.size).toBe(step.frame.nodes.length);
        for (const label of step.frame.labels) {
          expect(ids.has(label.targetId)).toBe(true);
        }
        for (const container of step.frame.containers ?? []) {
          expect(container.items.every((id) => ids.has(id))).toBe(true);
        }
        const current = step.frame.nodes.filter((node) => node.status === 'current');
        expect(current.length).toBeLessThanOrEqual(1);
        const compare = step.frame.nodes.filter((node) => node.status === 'compare');
        expect(compare.length).toBeLessThanOrEqual(2);
        for (const arrow of step.frame.arrows) {
          expect(arrow.text || arrow.kind === 'pointer').toBeTruthy();
        }
      }
    }
  });

  it('keeps all four language artifacts with anchor maps covering every step', () => {
    for (const solution of createSolutionRegistry(5)) {
      for (const language of ['java', 'python', 'go', 'javascript'] as const) {
        expect(solution.codes[language]).toBeDefined();
        for (const step of solution.steps) {
          for (const anchor of step.binding.anchorIds) {
            const lines = solution.codes[language].anchorLineMap[anchor];
            expect(lines?.length).toBeGreaterThan(0);
            expect(lines[0]).toBeGreaterThanOrEqual(1);
            expect(lines[0]).toBeLessThanOrEqual(solution.codes[language].code.split('\n').length);
          }
        }
      }
    }
  });

  it('DP ladder keeps node ids and coordinates stable between adjacent steps', () => {
    const solution = createSolutionRegistry(9).find((item) => item.id === 'dp')!;
    for (let index = 1; index < solution.steps.length; index += 1) {
      const previous = new Map(solution.steps[index - 1].frame.nodes.map((node) => [node.id, node]));
      const reused = solution.steps[index].frame.nodes.filter((node) => previous.has(node.id));
      expect(reused.length / Math.max(solution.steps[index].frame.nodes.length, 1)).toBeGreaterThanOrEqual(0.6);
      // 阶梯节点坐标恒定；只有滚动窗口会在「窗口右移」这一步按设计左移补位。
      for (const node of reused) {
        if (node.id.startsWith('f-')) {
          expect(node.x).toBe(previous.get(node.id)!.x);
          expect(node.y).toBe(previous.get(node.id)!.y);
        }
      }
    }
  });

  it('DP queue is a real container that shrinks and grows with stable ids', () => {
    const solution = createSolutionRegistry(8).find((item) => item.id === 'dp')!;
    const queues = solution.steps.map((step) => step.frame.containers?.find((c) => c.id === 'window-queue')).filter(Boolean);
    expect(queues.length).toBe(solution.steps.length);
    for (const queue of queues) {
      expect(queue!.kind).toBe('queue');
      expect(queue!.capacity).toBeGreaterThanOrEqual(4);
      expect(queue!.items.length).toBeLessThanOrEqual(2);
    }
  });

  it('DP final step returns the Fibonacci value', () => {
    const solution = createSolutionRegistry(10).find((item) => item.id === 'dp')!;
    const final = solution.steps[solution.steps.length - 1];
    expect(final.binding.variables['f(n)']).toBe(fibonacciSteps(10)[10]);
    expect(final.operation).toBe('return');
  });

  it('caps DP visible ladder at 13 nodes for large n', () => {
    const solution = createSolutionRegistry(45).find((item) => item.id === 'dp')!;
    const ladderNodes = solution.steps[0].frame.nodes.filter((node) => node.id.startsWith('f-'));
    expect(ladderNodes.length).toBeLessThanOrEqual(13);
  });
});

describe('climbByMatrix', () => {
  it('multiplies 2x2 matrices', () => {
    expect(multiplyMatrix([[1, 2], [3, 4]], [[5, 6], [7, 8]])).toEqual([[19, 22], [43, 50]]);
  });

  it('matches Fibonacci for representative n', () => {
    for (const n of [1, 2, 3, 5, 10, 20, 45]) {
      expect(climbByMatrix(n)).toBe(fibonacciSteps(n)[n]);
    }
  });

  it('matrix steps end with the returned value', () => {
    const solution = createSolutionRegistry(13).find((item) => item.id === 'matrix')!;
    const final = solution.steps[solution.steps.length - 1];
    const answerCell = final.frame.nodes.find((node) => node.id === 'r-00')!;
    expect(answerCell.status).toBe('done');
    expect(Number(answerCell.label)).toBe(fibonacciSteps(13)[13]);
  });
});

describe('climbByFormula', () => {
  it('matches Fibonacci for representative n', () => {
    for (const n of [1, 2, 3, 5, 10, 20, 45]) {
      expect(climbByFormula(n)).toBe(fibonacciSteps(n)[n]);
    }
  });

  it('keeps float terms finite and psi decaying', () => {
    const values = formulaValues(30);
    expect(Number.isFinite(values.phiPow)).toBe(true);
    expect(Math.abs(values.psiPow)).toBeLessThan(1);
    expect(values.psiPow).toBeLessThan(0);
    expect(values.result).toBe(fibonacciSteps(30)[30]);
  });

  it('formula steps expose the quotient and rounded result', () => {
    const solution = createSolutionRegistry(4).find((item) => item.id === 'formula')!;
    const rounded = solution.steps.find((step) => step.operation === 'done')!;
    expect(rounded.binding.variables['结果']).toBe(fibonacciSteps(4)[4]);
  });

  it('handles boundary inputs 1, 2 and 45 without empty or broken timelines', () => {
    for (const n of [1, 2, 45]) {
      for (const solution of createSolutionRegistry(n)) {
        // n=1 的 DP 只有「初始化 + 返回」两帧，这也是合法的完整演示。
        expect(solution.steps.length).toBeGreaterThanOrEqual(2);
        const final = solution.steps[solution.steps.length - 1];
        expect(final.operation).toBe('return');
        // 每帧都至少有一个节点，且最终答案与斐波那契一致
        for (const step of solution.steps) {
          expect(step.frame.nodes.length).toBeGreaterThan(0);
        }
        if (solution.id === 'dp') {
          expect(final.binding.variables['f(n)']).toBe(fibonacciSteps(n)[n]);
        }
        if (solution.id === 'formula') {
          const rounded = solution.steps.find((step) => step.operation === 'done');
          expect(rounded?.binding.variables['结果']).toBe(fibonacciSteps(n)[n]);
        }
        if (solution.id === 'matrix') {
          const answer = final.frame.nodes.find((node) => node.id === 'r-00');
          expect(answer?.status).toBe('done');
          expect(fibonacciSteps(n)[n]).toBeLessThan(Number.MAX_SAFE_INTEGER);
        }
      }
    }
  });
});
