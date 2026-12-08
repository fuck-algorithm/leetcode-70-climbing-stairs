import type {
  AlgorithmStep,
  CanvasArrow,
  CanvasFrame,
  CanvasLabel,
  CanvasNode,
  NodeStatus
} from '../../types';
import { FORMULA_NODE_POSITIONS, formatNum, trimSegment } from '../animation/layout';
import type { CanvasDecoration } from '../../types';

/** Binet 公式：f(n) = (φ^{n+1} − ψ^{n+1}) / √5。 */
export function climbByFormula(n: number): number {
  const sqrt5 = Math.sqrt(5);
  const phi = (1 + sqrt5) / 2;
  const psi = (1 - sqrt5) / 2;
  return Math.round((phi ** (n + 1) - psi ** (n + 1)) / sqrt5);
}

export interface FormulaValues {
  sqrt5: number;
  phi: number;
  psi: number;
  phiPow: number;
  psiPow: number;
  diff: number;
  quotient: number;
  result: number;
}

export function formulaValues(n: number): FormulaValues {
  const sqrt5 = Math.sqrt(5);
  const phi = (1 + sqrt5) / 2;
  const psi = (1 - sqrt5) / 2;
  const phiPow = phi ** (n + 1);
  const psiPow = psi ** (n + 1);
  const diff = phiPow - psiPow;
  const quotient = diff / sqrt5;
  return { sqrt5, phi, psi, phiPow, psiPow, diff, quotient, result: Math.round(quotient) };
}

interface FormulaNode {
  id: string;
  key: keyof FormulaValues;
  text: string;
  sublabel: string;
  radius: number;
}

const NODES: FormulaNode[] = [
  // 节点标签必须短：完整公式写进解说与标注，节点里只放「名字 = 数值」。
  { id: 'phi', key: 'phi', text: 'φ', sublabel: '黄金比例', radius: 30 },
  { id: 'psi', key: 'psi', text: 'ψ', sublabel: '共轭根', radius: 30 },
  { id: 'phi-pow', key: 'phiPow', text: 'φ^m', sublabel: '第一项幂', radius: 36 },
  { id: 'psi-pow', key: 'psiPow', text: 'ψ^m', sublabel: '第二项幂', radius: 36 },
  { id: 'diff', key: 'diff', text: '差', sublabel: '两项之差', radius: 34 },
  { id: 'quotient', key: 'quotient', text: '商', sublabel: '除以 √5', radius: 34 },
  { id: 'result', key: 'result', text: '结果', sublabel: '四舍五入', radius: 34 }
];

const POS = FORMULA_NODE_POSITIONS;

interface FrameSpec {
  values: FormulaValues;
  visible: string[];
  statuses: Record<string, NodeStatus>;
  arrows: CanvasArrow[];
  labels: CanvasLabel[];
  notes: string[];
  metrics: CanvasFrame['metrics'];
}

const DECORATIONS: CanvasDecoration[] = [
  // 三段流程：根 → 幂 → 结果。面板只包住对应的节点，标题放在内容上方。
  {
    id: 'roots-panel',
    kind: 'panel',
    x: 170,
    y: 460,
    width: 160,
    height: 240,
    title: '根',
    subtitle: 'x² = x + 1'
  },
  {
    id: 'powers-panel',
    kind: 'panel',
    x: 440,
    y: 360,
    width: 200,
    height: 340,
    title: '幂',
    subtitle: 'm = n + 1'
  },
  {
    id: 'result-panel-f',
    kind: 'panel',
    x: 750,
    y: 260,
    width: 360,
    height: 320,
    title: '差 → 商 → 取整',
    subtitle: ''
  }
];

interface StepSpec extends Omit<AlgorithmStep, 'id' | 'frame'> {
  frame: FrameSpec;
}

function buildFrame(spec: FrameSpec): CanvasFrame {
  // 整条数据流始终可见（未计算的节点先显示 ?），与 DP 的阶梯占位一致：
  // 观众能提前看到「根 → 幂 → 差 → 商 → 结果」的完整路径，布局也跨步骤稳定。
  const nodes: CanvasNode[] = NODES.map((node) => {
    const computed = spec.visible.includes(node.id);
    return {
      id: node.id,
      label: computed ? `${node.text}=${formatNum(spec.values[node.key])}` : `${node.text}=?`,
      x: POS[node.id].x,
      y: POS[node.id].y,
      radius: node.radius,
      status: spec.statuses[node.id] ?? 'idle',
      sublabel: node.sublabel,
      shape: 'card' as const
    };
  });

  return {
    nodes,
    edges: [],
    arrows: spec.arrows,
    labels: spec.labels,
    decorations: DECORATIONS,
    notes: spec.notes,
    metrics: spec.metrics
  };
}

function dynamicLabel(id: string, targetId: string, values: number, detail: string): CanvasLabel {
  return {
    id,
    targetId,
    text: `${formatNum(values)}`,
    detail,
    position: 'top',
    variant: 'callout',
    tone: 'accent'
  };
}

function arrowBetween(
  id: string,
  a: { id: string; x: number; y: number; radius: number },
  b: { id: string; x: number; y: number; radius: number },
  text: string,
  options: { kind?: CanvasArrow['kind']; curve?: number; labelOffset?: { x: number; y: number } } = {}
): CanvasArrow {
  const trimmed = trimSegment({ x: a.x, y: a.y }, { x: b.x, y: b.y }, a.radius, b.radius, 6);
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

function nodeRef(id: string): { id: string; x: number; y: number; radius: number } {
  const node = NODES.find((item) => item.id === id);
  if (!node) {
    throw new Error(`unknown formula node ${id}`);
  }
  return { id, x: POS[id].x, y: POS[id].y, radius: node.radius };
}

/**
 * 解法三：通项公式 Binet。
 * 画布是一条「根 → 幂 → 差 → 商 → 结果」的数据流，
 * ψ 的绝对值小于 1，n 较大时几乎为 0，因此取整即可得到整数答案。
 */
export function buildFormulaSteps(n: number): AlgorithmStep[] {
  const values = formulaValues(n);
  const steps: StepSpec[] = [];

  steps.push({
    title: '计算两个根',
    description: '由特征方程 x² = x + 1 得到 φ=(1+√5)/2、ψ=(1−√5)/2。',
    operation: 'init',
    narration:
      `把等比形式 r^k 代入递推，得 x²=x+1；两个根 φ、ψ 组合后满足递推，再由 f(0)=f(1)=1 定系数。第 ${n} 阶对应幂次 ${n + 1}。`,
    binding: {
      anchorIds: ['init'],
      variables: { n, 'φ': values.phi, 'ψ': values.psi }
    },
    frame: {
      values,
      visible: ['phi', 'psi'],
      statuses: { phi: 'current', psi: 'compare' },
      arrows: [],
      labels: [],
      notes: ['两根来自 x²−x−1=0'],
      metrics: [
        { label: 'n', value: n },
        { label: 'φ^(n+1)', value: '-' },
        { label: '结果', value: '-' }
      ]
    }
  });

  steps.push({
    title: '计算 φ^(n+1)',
    description: `第一项是 φ 的 n+1 次幂：φ^(n+1) = ${formatNum(values.phiPow)}。`,
    operation: 'read',
    narration: `n=${n}，所以取 ${n + 1} 次幂：φ^${n + 1}=${formatNum(values.phiPow)}，这是递推解的增长主项。`,
    binding: {
      anchorIds: ['power'],
      variables: { n, 'φ^(n+1)': values.phiPow }
    },
    frame: {
      values,
      visible: ['phi', 'psi', 'phi-pow'],
      statuses: { phi: 'compare', psi: 'visited', 'phi-pow': 'current' },
      arrows: [arrowBetween('phi-to-pow', nodeRef('phi'), nodeRef('phi-pow'), 'φ^(n+1)', { curve: 26 })],
      labels: [],
      notes: [],
      metrics: [
        { label: 'n', value: n },
        { label: 'φ^(n+1)', value: formatNum(values.phiPow) },
        { label: '结果', value: '-' }
      ]
    }
  });

  steps.push({
    title: '计算 ψ^(n+1)',
    description: `第二项是 ψ 的 n+1 次幂：ψ^(n+1) = ${formatNum(values.psiPow)}，量级远小于第一项。`,
    operation: 'read',
    narration: `ψ=${formatNum(values.psi)}，其 ${n + 1} 次幂为 ${formatNum(values.psiPow)}；|ψ|<1，这项是保证公式符合递推的校正项。`,
    binding: {
      anchorIds: ['power'],
      variables: { n, 'ψ^(n+1)': values.psiPow }
    },
    frame: {
      values,
      visible: ['phi', 'psi', 'phi-pow', 'psi-pow'],
      statuses: { phi: 'visited', psi: 'compare', 'phi-pow': 'visited', 'psi-pow': 'current' },
      arrows: [arrowBetween('psi-to-pow', nodeRef('psi'), nodeRef('psi-pow'), 'ψ^(n+1)', { curve: 26 })],
      labels: [],
      notes: [],
      metrics: [
        { label: 'n', value: n },
        { label: 'φ^(n+1)', value: formatNum(values.phiPow) },
        { label: '结果', value: '-' }
      ]
    }
  });

  steps.push({
    title: '两项相减',
    description: `φ^(n+1) − ψ^(n+1) = ${formatNum(values.phiPow)} − ${formatNum(values.psiPow)} = ${formatNum(values.diff)}。`,
    operation: 'compare',
    narration: `${formatNum(values.phiPow)} − (${formatNum(values.psiPow)}) = ${formatNum(values.diff)}。${values.psiPow < 0 ? '减去负数等于加上它的绝对值。' : '从主项中减去正的校正项。'}`,
    binding: {
      anchorIds: ['subtract'],
      variables: { 'φ^(n+1)': values.phiPow, 'ψ^(n+1)': values.psiPow, '差': values.diff }
    },
    frame: {
      values,
      visible: ['phi', 'psi', 'phi-pow', 'psi-pow', 'diff'],
      statuses: { phi: 'visited', psi: 'visited', 'phi-pow': 'compare', 'psi-pow': 'compare', diff: 'current' },
      arrows: [
        arrowBetween('pow-to-diff-1', nodeRef('phi-pow'), nodeRef('diff'), 'φ^(n+1)', { curve: 34, labelOffset: { x: 0, y: -12 } }),
        arrowBetween('pow-to-diff-2', nodeRef('psi-pow'), nodeRef('diff'), '− ψ^(n+1)', { curve: -34, labelOffset: { x: 0, y: 20 } })
      ],
      labels: [],
      notes: [],
      metrics: [
        { label: 'n', value: n },
        { label: 'φ^(n+1)', value: formatNum(values.phiPow) },
        { label: '结果', value: '-' }
      ]
    }
  });

  steps.push({
    title: '除以 √5',
    description: `商 = 差 / √5 = ${formatNum(values.quotient)}，已经非常接近 f(${n})。`,
    operation: 'match',
    narration: `除以 √5=${formatNum(values.sqrt5)} 后得 ${formatNum(values.quotient)}，它接近整数 ${values.result}；下一步取整处理浮点误差。`,
    binding: {
      anchorIds: ['divide'],
      variables: { '差': values.diff, '√5': values.sqrt5, '商': values.quotient }
    },
    frame: {
      values,
      visible: ['phi', 'psi', 'phi-pow', 'psi-pow', 'diff', 'quotient'],
      statuses: {
        phi: 'visited',
        psi: 'visited',
        'phi-pow': 'visited',
        'psi-pow': 'visited',
        diff: 'compare',
        quotient: 'current'
      },
      arrows: [arrowBetween('diff-to-quotient', nodeRef('diff'), nodeRef('quotient'), '/ √5', { curve: 24 })],
      labels: [],
      notes: [],
      metrics: [
        { label: 'n', value: n },
        { label: 'φ^(n+1)', value: formatNum(values.phiPow) },
        { label: '结果', value: '-' }
      ]
    }
  });

  steps.push({
    title: '四舍五入',
    description: `Math.round(${formatNum(values.quotient)}) = ${values.result}。`,
    operation: 'done',
    narration: `理论上 f(n) 是整数，只是浮点表示有误差；取整后得到 ${values.result}，这就是答案。`,
    binding: {
      anchorIds: ['round'],
      variables: { '商': values.quotient, '结果': values.result }
    },
    frame: {
      values,
      visible: ['phi', 'psi', 'phi-pow', 'psi-pow', 'diff', 'quotient', 'result'],
      statuses: {
        phi: 'visited',
        psi: 'visited',
        'phi-pow': 'visited',
        'psi-pow': 'visited',
        diff: 'visited',
        quotient: 'compare',
        result: 'current'
      },
      arrows: [arrowBetween('quotient-to-result', nodeRef('quotient'), nodeRef('result'), `round → ${values.result}`, { kind: 'transfer', curve: -20 })],
      labels: [dynamicLabel('result-label', 'result', values.result, '整数答案')],
      notes: [],
      metrics: [
        { label: 'n', value: n },
        { label: 'φ^(n+1)', value: formatNum(values.phiPow) },
        { label: '结果', value: values.result }
      ]
    }
  });

  steps.push({
    title: `返回 f(${n})`,
    description: `三项常数级运算即可得到 f(${n}) = ${values.result}，时间 O(1)。`,
    operation: 'return',
    narration: `整个过程只做乘方、减法、除法和取整，与 n 的大小无关，因此时间复杂度是 O(1)。`,
    binding: {
      anchorIds: ['return'],
      variables: { n, 'f(n)': values.result }
    },
    frame: {
      values,
      visible: ['phi', 'psi', 'phi-pow', 'psi-pow', 'diff', 'quotient', 'result'],
      statuses: {
        phi: 'visited',
        psi: 'visited',
        'phi-pow': 'visited',
        'psi-pow': 'visited',
        diff: 'visited',
        quotient: 'visited',
        result: 'done'
      },
      arrows: [arrowBetween('result-arrow', nodeRef('quotient'), nodeRef('result'), `返回 ${values.result}`, { kind: 'return', curve: -20 })],
      labels: [],
      notes: [],
      metrics: [
        { label: 'n', value: n },
        { label: 'φ^(n+1)', value: formatNum(values.phiPow) },
        { label: '结果', value: values.result }
      ]
    }
  });

  return steps.map((step, index) => ({ ...step, id: index, frame: buildFrame(step.frame) }));
}
