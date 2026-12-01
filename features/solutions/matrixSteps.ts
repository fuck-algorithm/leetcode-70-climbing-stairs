import type {
  AlgorithmStep,
  CanvasArrow,
  CanvasFrame,
  CanvasLabel,
  CanvasNode,
  NodeStatus
} from '../../types';
import {
  bitPos,
  formatNum,
  matrixCellPos,
  MATRIX_CELL_RADIUS,
  trimSegment
} from '../animation/layout';

type Matrix2 = [[number, number], [number, number]];

const BASE_MATRIX: Matrix2 = [
  [1, 1],
  [1, 0]
];
const IDENTITY: Matrix2 = [
  [1, 0],
  [0, 1]
];

export function multiplyMatrix(a: Matrix2, b: Matrix2): Matrix2 {
  const c: Matrix2 = [
    [0, 0],
    [0, 0]
  ];
  for (let i = 0; i < 2; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      c[i][j] = a[i][0] * b[0][j] + a[i][1] * b[1][j];
    }
  }
  return c;
}

/** 矩阵快速幂求 f(n)：M^n 的左上角元素。 */
export function climbByMatrix(n: number): number {
  let result = IDENTITY;
  let base: Matrix2 = BASE_MATRIX.map((row) => [...row]) as Matrix2;
  let exponent = n;
  while (exponent > 0) {
    if ((exponent & 1) === 1) {
      result = multiplyMatrix(result, base);
    }
    base = multiplyMatrix(base, base);
    exponent >>= 1;
  }
  return result[0][0];
}

export function describeMatrix(matrix: Matrix2): string {
  return `[[${matrix[0].join(',')}],[${matrix[1].join(',')}]]`;
}

const cellId = (side: 'b' | 'r', row: number, col: number) => `${side}-${row}${col}`;
const bitId = (index: number) => `bit-${index}`;

export const BITS_MAX = 6;

export function bitsOf(n: number): number[] {
  const bits: number[] = [];
  for (let value = n; value > 0; value >>= 1) {
    bits.push(value & 1);
  }
  return bits.length ? bits : [0];
}

interface CellStatus {
  currentId?: string | null;
  compareIds?: string[];
  doneIds?: string[];
  visitedIds?: string[];
}

function cellStatus(id: string, side: 'base' | 'result', spec: CellStatus): NodeStatus {
  if (spec.currentId === id) {
    return 'current';
  }
  if (spec.compareIds?.includes(id)) {
    return 'compare';
  }
  if (spec.doneIds?.includes(id)) {
    return 'done';
  }
  if (spec.visitedIds?.includes(id)) {
    return 'visited';
  }
  return side === 'result' ? 'visited' : 'idle';
}

function matrixNodes(side: 'base' | 'result', matrix: Matrix2, spec: CellStatus): CanvasNode[] {
  const prefix = side === 'base' ? 'b' : 'r';
  const nodes: CanvasNode[] = [];
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      const id = cellId(prefix, row, col);
      const position = matrixCellPos(side, row, col);
      nodes.push({
        id,
        label: formatNum(matrix[row][col]),
        x: position.x,
        y: position.y,
        radius: MATRIX_CELL_RADIUS,
        status: cellStatus(id, side, spec),
        badge: `${prefix}${row}${col}`
      });
    }
  }
  return nodes;
}

function bitNodes(
  bits: number[],
  spec: { currentId?: string | null; visitedCount?: number; compareIndex?: number; firstCompare?: boolean }
): CanvasNode[] {
  return bits.map((value, index) => {
    const id = bitId(index);
    const status: NodeStatus = spec.currentId === id
      ? 'current'
      : (spec.visitedCount ?? 0) > index
        ? 'visited'
        : spec.compareIndex === index
          ? 'compare'
          : spec.firstCompare && index === 0
            ? 'compare'
            : 'idle';
    return {
      id,
      label: String(value),
      x: bitPos(index, bits.length).x,
      y: bitPos(index, bits.length).y,
      radius: 24,
      status,
      badge: `2^${index}`
    };
  });
}

function ghostNode(id: string, x: number, y: number, radius = MATRIX_CELL_RADIUS): CanvasNode {
  return { id, label: '', x, y, radius };
}

function arrowBetween(
  id: string,
  from: CanvasNode,
  to: CanvasNode,
  text: string,
  options: { kind?: CanvasArrow['kind']; curve?: number; labelOffset?: { x: number; y: number } } = {}
): CanvasArrow {
  const trimmed = trimSegment(
    { x: from.x, y: from.y },
    { x: to.x, y: to.y },
    from.radius ?? 24,
    to.radius ?? 24,
    6
  );
  return {
    id,
    from: trimmed.from,
    to: trimmed.to,
    text,
    kind: options.kind ?? 'flow',
    curve: options.curve ?? 0,
    labelOffset: options.labelOffset ?? { x: 0, y: -10 }
  };
}

interface FrameSpec {
  base: Matrix2;
  result: Matrix2;
  exponent: number;
  bits: number[];
  cells: CellStatus;
  bitSpec: { currentId?: string | null; visitedCount?: number; compareIndex?: number; firstCompare?: boolean };
  arrows: CanvasArrow[];
  extraLabels: CanvasLabel[];
  notes: string[];
  metrics: CanvasFrame['metrics'];
}

interface StepSpec extends Omit<AlgorithmStep, 'id' | 'frame'> {
  frame: FrameSpec;
}

function buildFrame(spec: FrameSpec): CanvasFrame {
  const nodes: CanvasNode[] = [
    ...bitNodes(spec.bits, spec.bitSpec),
    ...matrixNodes('base', spec.base, spec.cells),
    ...matrixNodes('result', spec.result, spec.cells)
  ];

  const labels: CanvasLabel[] = [
    {
      id: 'base-title',
      targetId: cellId('b', 0, 0),
      text: '基底矩阵 B',
      detail: `= ${describeMatrix(spec.base)}`,
      position: 'top',
      variant: 'callout',
      tone: 'neutral'
    },
    {
      id: 'result-title',
      targetId: cellId('r', 1, 1),
      text: '结果矩阵 R',
      detail: `= ${describeMatrix(spec.result)}`,
      position: 'bottom',
      variant: 'callout',
      tone: 'accent'
    },
    ...spec.extraLabels
  ];

  return {
    nodes,
    edges: [],
    arrows: spec.arrows,
    labels,
    notes: spec.notes,
    metrics: spec.metrics
  };
}

/**
 * 解法二：矩阵快速幂。
 * 递推写成 [f(n+1),f(n)]^T = M^n [f(1),f(0)]^T，用二进制逐位平方/累乘，
 * 时间 O(log n)；画布中基底矩阵与结果矩阵逐位更新。
 */
export function buildMatrixSteps(n: number): AlgorithmStep[] {
  const bits = bitsOf(n);
  const steps: StepSpec[] = [];
  let base: Matrix2 = BASE_MATRIX.map((row) => [...row]) as Matrix2;
  let result: Matrix2 = IDENTITY.map((row) => [...row]) as Matrix2;
  let exponent = n;
  let processed = 0;

  const metrics = (extra: { label: string; value: string | number }[]): CanvasFrame['metrics'] => [
    { label: '指数 e', value: exponent },
    { label: '已处理位', value: `${processed}/${bits.length}` },
    ...extra
  ];

  const visitedSoFar = () => processed;

  steps.push({
    title: '初始化矩阵',
    description: '把递推写成矩阵乘法：基底 B=[[1,1],[1,0]]，结果矩阵先置为单位阵 I，指数取 n。',
    operation: 'init',
    narration:
      '爬楼梯的递推 f(n)=f(n-1)+f(n-2) 可以写成矩阵形式：M^n 的左上角就是 f(n)（M^1[0][0]=f(1)，每乘一次就前进一阶），所以只要快速求出 M^n。',
    binding: {
      anchorIds: ['init'],
      variables: { '基底': describeMatrix(base), '结果': '单位阵 I', n }
    },
    frame: {
      base,
      result,
      exponent,
      bits,
      cells: {
        currentId: cellId('b', 0, 0)
      },
      bitSpec: { firstCompare: true },
      arrows: [],
      extraLabels: [
        {
          id: 'exponent-label',
          targetId: bitId(0),
          text: `指数 e = ${n}`,
          detail: `二进制共 ${bits.length} 位，从低位处理`,
          position: 'bottom',
          variant: 'caption',
          tone: 'neutral'
        }
      ],
      notes: ['M^n 的左上角就是 f(n)', '结果矩阵初始为单位阵'],
      metrics: [
        { label: '指数 e', value: exponent },
        { label: '已处理位', value: `0/${bits.length}` },
        { label: '当前位', value: '-' }
      ]
    }
  });

  for (let index = 0; index < bits.length; index += 1) {
    const bit = bits[index];
    const baseBefore: Matrix2 = base.map((row) => [...row]) as Matrix2;

    // ① 读取当前最低位
    steps.push({
      title: `读取第 ${index} 位 = ${bit}`,
      description: `指数的最低有效位是 ${bit}；为 1 时把当前基底累乘进结果矩阵，为 0 时跳过累乘。`,
      operation: 'read',
      narration: `第 ${index} 位承担权重 2 的 ${index} 次幂：为 1 意味着 M 的 ${2 ** index} 次幂必须计入乘积，所以先看清这一位是 ${bit} 再决定要不要累乘。`,
      binding: {
        anchorIds: ['read'],
        variables: { '指数': exponent, '当前位': bit, '基底': describeMatrix(baseBefore) }
      },
      frame: {
        base,
        result,
        exponent,
        bits,
        cells: {},
        bitSpec: { visitedCount: visitedSoFar(), compareIndex: index },
        arrows: [],
        extraLabels: [
          {
            id: 'bit-label',
            targetId: bitId(index),
            text: bit ? '这一位为 1' : '这一位为 0',
            detail: bit ? '需要把基底累乘进结果' : '跳过累乘，只更新基底',
            position: 'bottom',
            variant: 'callout',
            tone: bit ? 'accent' : 'neutral'
          }
        ],
        notes: ['基底 4 格同为 compare，表示即将参与运算'],
        metrics: metrics([{ label: '当前位', value: bit }])
      }
    });

    // ② 位为 1：结果矩阵累乘
    if (bit === 1) {
      // 先做累乘再取快照：这一步的「结果矩阵」必须展示乘完后的值。
      const previousResult: Matrix2 = result;
      result = multiplyMatrix(result, baseBefore);
      const resultCells = matrixNodes('result', previousResult, {});
      const baseCells = matrixNodes('base', baseBefore, {});
      const arrows: CanvasArrow[] = [];
      for (let row = 0; row < 2; row += 1) {
        for (let col = 0; col < 2; col += 1) {
          arrows.push(
            arrowBetween(
              `mul-${row}${col}`,
              baseCells[row * 2 + col],
              resultCells[row * 2 + col],
              `×B`,
              { kind: 'transfer', curve: row === 0 ? 20 : -20, labelOffset: { x: 0, y: row === 0 ? -10 : 14 } }
            )
          );
        }
      }
      steps.push({
        title: '结果矩阵累乘基底',
        description: `这一位为 1：结果矩阵 ← 结果矩阵 × 基底，变成 ${describeMatrix(result)}。`,
        operation: 'match',
        narration: `二进制每位代表 M 的 2 的幂次；第 ${index} 位为 1，就把 M 的 ${2 ** index} 次幂乘进结果，最终连乘即得 M^n。`,
        binding: {
          anchorIds: ['multiply'],
          variables: { '指数': exponent, '结果': describeMatrix(result), '基底': describeMatrix(baseBefore) }
        },
        frame: {
          base,
          result,
          exponent,
          bits,
          cells: { currentId: cellId('r', 0, 0), doneIds: ['r-00', 'r-01', 'r-10', 'r-11'] },
          bitSpec: { visitedCount: visitedSoFar(), compareIndex: index },
          arrows,
          extraLabels: [
            {
              id: 'mul-label',
              targetId: cellId('r', 0, 1),
              text: 'R ← R × B',
              detail: `第 ${index} 位为 1`,
              position: 'right',
              variant: 'callout',
              tone: 'accent'
            }
          ],
          notes: ['结果矩阵 4 格整体更新'],
          metrics: metrics([{ label: '结果 f(n)', value: formatNum(result[0][0]) }])
        }
      });
    }

    // ③ 基底平方，为下一位准备
    const squared = multiplyMatrix(baseBefore, baseBefore);
    base = squared;
    const baseCellsBefore = matrixNodes('base', baseBefore, {});
    steps.push({
      title: '基底自乘（平方）',
      description: `基底 ← 基底 × 基底，变成 ${describeMatrix(squared)}；这样下一位对应的权重才是 2 的更高次幂。`,
      operation: 'move',
      narration: '每处理一位就把基底平方一次：M 的 2 的 k 次幂被抬升为 2 的 k+1 次幂；正因为只需平方而无需逐次相乘，总时间才是 O(log n)。',
      binding: {
        anchorIds: ['square'],
        variables: { '指数': exponent, '基底': describeMatrix(squared) }
      },
      frame: {
        base: squared,
        result,
        exponent,
        bits,
        cells: { currentId: 'b-11', compareIds: ['b-00'] },
        bitSpec: { visitedCount: visitedSoFar(), compareIndex: index },
        arrows: [
          arrowBetween('square-arrow', baseCellsBefore[0], baseCellsBefore[3], `B × B → ${formatNum(squared[1][1])}`, {
            kind: 'flow',
            curve: -34,
            labelOffset: { x: 0, y: -10 }
          })
        ],
        extraLabels: [
          {
            id: 'square-label',
            targetId: cellId('b', 1, 1),
            text: 'B ← B × B',
            detail: '为下一位抬升指数',
            position: 'bottom',
            variant: 'callout',
            tone: 'neutral'
          }
        ],
        notes: ['基底 4 格整体替换'],
        metrics: metrics([{ label: '当前位', value: bit }])
      }
    });

    // ④ 指数右移
    const previousExponent = exponent;
    exponent >>= 1;
    processed += 1;
    const shiftSource = ghostNode(bitId(index), bitPos(index, bits.length).x, bitPos(index, bits.length).y, 24);
    const shiftTarget = ghostNode('shift-target', bitPos(Math.min(index + 1, bits.length - 1), bits.length).x, bitPos(Math.min(index + 1, bits.length - 1), bits.length).y, 24);
    steps.push({
      title: '指数右移一位',
      description: `e 从 ${previousExponent} 右移成 ${exponent}，第 ${index} 位处理完毕；继续看下一位直到 e = 0。`,
      operation: 'move',
      narration: `右移把已处理的位丢弃，剩余指数变为 ${exponent}；指数归零时所有位都处理完，结果矩阵已是 M^n。`,
      binding: {
        anchorIds: ['shift'],
        variables: { '指数': exponent, '已处理位': `${processed}/${bits.length}` }
      },
      frame: {
        base,
        result,
        exponent,
        bits,
        cells: {},
        bitSpec: { visitedCount: processed },
        arrows: [arrowBetween('shift-arrow', shiftSource, shiftTarget, `e >>= 1 → ${exponent}`, {
          kind: 'pointer',
          labelOffset: { x: 0, y: -14 }
        })],
        extraLabels: [
          {
            id: 'shift-label',
            targetId: bitId(0),
            text: '指数右移',
            detail: `剩余 e = ${exponent}`,
            position: 'left',
            variant: 'caption',
            tone: 'neutral'
          }
        ],
        notes: ['已处理的位转为 visited 留痕'],
        metrics: metrics([{ label: '当前位', value: bit }])
      }
    });
  }

  steps.push({
    title: `返回 M^n[0][0] = ${formatNum(result[0][0])}`,
    description: `所有二进制位处理完毕，结果矩阵左上角 ${formatNum(result[0][0])} 就是 M^n[0][0]，也就是 f(n)。`,
    operation: 'return',
    narration:
      '指数归零后结果矩阵已经是 M^n；由 [f(n+1),f(n)] = M^n [f(1),f(0)]，左上角元素等于 f(n)，直接返回它。',
    binding: {
      anchorIds: ['return'],
      variables: { n, 'M^n': describeMatrix(result) }
    },
    frame: {
      base,
      result,
      exponent: 0,
      bits,
      cells: { doneIds: ['r-00'], visitedIds: ['r-01', 'r-10', 'r-11'] },
      bitSpec: { visitedCount: bits.length },
      arrows: [],
      extraLabels: [
        {
          id: 'answer-label',
          targetId: cellId('r', 0, 0),
          text: `答案 ${formatNum(result[0][0])}`,
          detail: 'M^n 的左上角',
          position: 'right',
          variant: 'callout',
          tone: 'accent'
        }
      ],
      notes: ['结果左上角保持 done 状态'],
      metrics: [
        { label: '指数 e', value: 0 },
        { label: '已处理位', value: `${bits.length}/${bits.length}` },
        { label: 'f(n)', value: formatNum(result[0][0]) }
      ]
    }
  });

  return steps.map((step, index) => ({ ...step, id: index, frame: buildFrame(step.frame) }));
}
