import type { InputSample, InputValidationResult, SolutionDefinition } from '../../types';
import { MAX_N, MIN_N } from '../animation/layout';
import { buildCodes } from './codes';
import { buildDpSteps } from './dpSteps';
import { buildMatrixSteps } from './matrixSteps';
import { buildFormulaSteps } from './formulaSteps';

/** 校验单个整数 n：1 <= n <= 45（与题目约束一致）。 */
export function validateStairsInput(raw: string): InputValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: '请输入台阶数 n（1–45 的整数）' };
  }
  if (!/^[+-]?\d+$/.test(trimmed)) {
    return { valid: false, error: '台阶数必须是整数，例如 5' };
  }
  const value = Number(trimmed);
  if (!Number.isInteger(value)) {
    return { valid: false, error: '台阶数必须是整数，例如 5' };
  }
  if (value < MIN_N || value > MAX_N) {
    return { valid: false, error: `台阶数需满足 ${MIN_N} <= n <= ${MAX_N}` };
  }
  return { valid: true, parsed: value };
}

/** 随机合法输入：1–45，偏向中小值以便逐阶观看。 */
export function generateRandomStairs(): string {
  const upper = Math.min(MAX_N, 12);
  return String(MIN_N + Math.floor(Math.random() * (upper - MIN_N + 1)));
}

// s1 与 App 的默认输入保持一致：初始画面 = 点击 s1 后的画面（E2E-003 依赖这一点）。
const SAMPLES: InputSample[] = [
  { id: 's1', label: 'n = 5', value: '5' },
  { id: 's2', label: 'n = 2', value: '2' },
  { id: 's3', label: 'n = 12', value: '12' }
];

const THOUGHT_DP =
  '动态规划：f(x) 表示爬到第 x 阶的方案数。最后一步只能跨 1 阶或 2 阶，所以 f(x)=f(x−1)+f(x−2)，边界 f(0)=f(1)=1。' +
  '因为 f(x) 只依赖前两项，可以用滚动变量（或容量为 2 的队列）把空间压到 O(1)，时间 O(n)。';

const THOUGHT_MATRIX =
  '矩阵快速幂：把 [f(n+1), f(n)] = M^n [f(1), f(0)] 中的 M=[[1,1],[1,0]] 求 n 次幂。' +
  '二进制逐位处理：位为 1 时把当前基底累乘进结果，每处理一位就把基底平方，时间 O(log n)，空间 O(1)。';

const THOUGHT_FORMULA =
  '通项公式（Binet）：f(n) = (φ^(n+1) − ψ^(n+1)) / √5，其中 φ=(1+√5)/2、ψ=(1−√5)/2。' +
  '因为 |ψ|<1，n 较大时 ψ 项趋近于 0，取整即得整数答案；时间 O(1)，但浮点数精度限制了可用的 n 范围。';

/**
 * 解法注册表：三种解法各自独立生成步骤、代码锚点与输入校验。
 * n 作为输入参与步骤生成，切换输入后整条时间线重建。
 */
export function createSolutionRegistry(n = 5): SolutionDefinition[] {
  return [
    {
      id: 'dp',
      name: '动态规划（滚动窗口）',
      thought: THOUGHT_DP,
      samples: SAMPLES,
      codes: buildCodes('dp'),
      steps: buildDpSteps(n),
      validateInput: validateStairsInput,
      generateRandom: generateRandomStairs
    },
    {
      id: 'matrix',
      name: '矩阵快速幂',
      thought: THOUGHT_MATRIX,
      samples: SAMPLES,
      codes: buildCodes('matrix'),
      steps: buildMatrixSteps(n),
      validateInput: validateStairsInput,
      generateRandom: generateRandomStairs
    },
    {
      id: 'formula',
      name: '通项公式',
      thought: THOUGHT_FORMULA,
      samples: SAMPLES,
      codes: buildCodes('formula'),
      steps: buildFormulaSteps(n),
      validateInput: validateStairsInput,
      generateRandom: generateRandomStairs
    }
  ];
}
