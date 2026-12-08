import type {
  AlgorithmStep,
  CanvasArrow,
  CanvasFrame,
  CanvasLabel,
  CanvasNode,
  NodeStatus
} from '../../types';
import { createQueue } from '../animation/structures';
import {
  EXIT_POS,
  EXIT_RADIUS,
  formatNum,
  ladderLayout,
  trimSegment,
  WINDOW_BOX,
  WINDOW_CAPACITY,
  WINDOW_ITEM_RADIUS
} from '../animation/layout';
import type { CanvasDecoration } from '../../types';

/** 阶梯一屏最多 13 个节点（0..12 或尾部 12 阶）；超过时只演示最后一段。 */
const DISPLAY_LIMIT = 12;

type WindowEntry = { index: number; status: NodeStatus };

interface FrameSpec {
  values: number[];
  display: number[];
  computed: number[];
  currentId: string | null;
  doneId: string | null;
  windowItems: WindowEntry[];
  exitIndex: number | null;
  arrows: CanvasArrow[];
  labels: CanvasLabel[];
  /** 每一步都从「同一套楼梯底图」出发，只按已计算阶高亮，保证背景稳定不闪。 */
  litSteps?: number[];
  /** 读取步要同时高亮的相邻两级砖（compare），焦点仍保持在窗口里。 */
  compareSteps?: number[];
  notes: string[];
  metrics: CanvasFrame['metrics'];
}

interface StepSpec extends Omit<AlgorithmStep, 'id' | 'frame'> {
  frame: FrameSpec;
}

const ladderId = (index: number) => `f-${index}`;
const windowId = (index: number) => `w-${index}`;

function range(from: number, to: number): number[] {
  const result: number[] = [];
  for (let index = from; index <= to; index += 1) {
    result.push(index);
  }
  return result;
}

/** f(0)=1、f(1)=1，逐阶递推。 */
export function fibonacciSteps(n: number): number[] {
  const values = [1, 1];
  for (let i = 2; i <= n; i += 1) {
    values[i] = values[i - 1] + values[i - 2];
  }
  return values;
}

function buildQueue(items: WindowEntry[], values: number[], currentId: string | null) {
  return createQueue({
    id: 'window-queue',
    x: WINDOW_BOX.x,
    y: WINDOW_BOX.y,
    width: WINDOW_BOX.width,
    height: WINDOW_BOX.height,
    capacity: WINDOW_CAPACITY,
    itemRadius: WINDOW_ITEM_RADIUS,
    title: '滚动窗口',
    emptyText: '空队列',
    items: items.map((item) => ({
      id: windowId(item.index),
      label: formatNum(values[item.index]),
      status: windowId(item.index) === currentId ? 'current' : item.status,
      badge: `f${item.index}`
    }))
  });
}

/** 阶梯节点：只有「已计算」的阶才显示数值，未来阶保持 ? 的 idle 占位。 */
function buildLadderNodes(spec: FrameSpec): CanvasNode[] {
  const layout = ladderLayout(spec.display.length);
  return spec.display.map((index, order) => {
    const computed = spec.computed.includes(index);
    return {
      id: ladderId(index),
      label: computed ? formatNum(spec.values[index]) : '?',
      x: layout.x(order),
      y: layout.y(order),
      radius: layout.brickHeight / 2,
      width: layout.brickWidth,
      height: layout.brickHeight,
      status: computed ? 'visited' : 'idle',
      badge: `f${index}`,
      shape: 'block'
    };
  });
}

/** 孤立节点：箭头端点计算用，不进入帧。 */
function ghostNode(id: string, x: number, y: number, radius: number): CanvasNode {
  return { id, label: '', x, y, radius };
}

/**
 * 场景底图：地面平台 + 台阶之间的立柱 + 爬楼小人 + 终点旗帜。
 * 砖块本身上是节点（shape: block），这里只画「楼梯结构」这一层。
 */
function staircaseDecorations(
  display: number[],
  layout: ReturnType<typeof ladderLayout>,
  climberOrder: number,
  reachedTop: boolean
): CanvasDecoration[] {
  const span = Math.abs(layout.x(display.length - 1) - layout.x(0));
  const startX = Math.min(layout.x(0), layout.x(display.length - 1)) - layout.brickWidth;
  return [
    {
      id: 'ground',
      kind: 'platform',
      x: startX,
      y: layout.y(0) + layout.brickHeight / 2 + 4,
      width: Math.max(360, span + layout.brickWidth * 2.4),
      height: 18,
      label: '地面 · 楼梯起点'
    },
    // 楼梯实体：每级砖下方到地面之间的实心柱，拼成一段连续楼梯而不是悬空砖块
    ...display.map((_index, order) => ({
      id: `wall-${order}`,
      kind: 'brick' as const,
      x: layout.x(order) - layout.brickWidth / 2,
      y: layout.y(order) - layout.brickHeight / 2,
      width: layout.brickWidth,
      height: layout.y(0) + layout.brickHeight / 2 - (layout.y(order) - layout.brickHeight / 2),
      lit: order < climberOrder
    })),
    // 爬楼小人站在当前这一级的砖面上
    {
      id: 'climber',
      kind: 'figure' as const,
      x: layout.x(climberOrder),
      y: layout.y(climberOrder) - layout.brickHeight / 2 - 46,
      label: reachedTop ? '到达楼顶' : ''
    },
    // 终点旗帜：立在最后一级砖的右上方
    {
      id: 'finish-flag',
      kind: 'flag' as const,
      x: layout.x(display.length - 1) + layout.brickWidth / 2 + 10,
      y: layout.y(display.length - 1) - layout.brickHeight / 2 - 30,
      label: `楼顶 f(${display[display.length - 1]})`
    }
  ];
}

function buildFrame(spec: FrameSpec): CanvasFrame {
  const compareIds = new Set((spec.compareSteps ?? []).map((index) => ladderId(index)));
  const ladderNodes = buildLadderNodes(spec).map((node) => {
    if (node.id === spec.doneId) {
      return { ...node, status: 'done' as NodeStatus };
    }
    if (node.id === spec.currentId) {
      return { ...node, status: 'current' as NodeStatus };
    }
    if (compareIds.has(node.id)) {
      return { ...node, status: 'compare' as NodeStatus };
    }
    return node;
  });

  const queue = buildQueue(spec.windowItems, spec.values, spec.currentId);
  const nodes = [...ladderNodes, ...queue.nodes];

  const layout = ladderLayout(spec.display.length);
  const focusIndex = spec.doneId
    ? spec.display.indexOf(Number(spec.doneId.replace('f-', '')))
    : spec.currentId && spec.currentId.startsWith('f-')
      ? spec.display.indexOf(Number(spec.currentId.replace('f-', '')))
      : null;
  const climberOrder = focusIndex !== null && focusIndex >= 0
    ? focusIndex
    : Math.max(0, spec.computed.reduce((max, index) => Math.max(max, spec.display.indexOf(index)), 0));
  const reachedTop = spec.display[spec.display.length - 1] === Number((spec.doneId ?? '').replace('f-', ''));
  const decorations: CanvasDecoration[] = [
    ...staircaseDecorations(spec.display, layout, climberOrder, reachedTop),
    {
      id: 'window-panel',
      kind: 'panel',
      x: WINDOW_BOX.x - 12,
      y: WINDOW_BOX.y - 20,
      width: WINDOW_BOX.width + 24,
      height: WINDOW_BOX.height + 26,
      subtitle: '最近两阶 · 空间 O(1)'
    }
  ];

  if (spec.exitIndex !== null) {
    nodes.push({
      id: windowId(spec.exitIndex),
      label: formatNum(spec.values[spec.exitIndex]),
      x: EXIT_POS.x,
      y: EXIT_POS.y,
      radius: EXIT_RADIUS,
      status: 'visited',
      badge: `f${spec.exitIndex}`
    });
  }

  return {
    nodes,
    edges: [],
    arrows: spec.arrows,
    labels: spec.labels,
    decorations,
    containers: queue.containers,
    notes: spec.notes,
    metrics: spec.metrics
  };
}

interface ArrowOptions {
  kind?: CanvasArrow['kind'];
  curve?: number;
  labelOffset?: { x: number; y: number };
  labelPosition?: number;
}

function arrowBetween(
  id: string,
  fromNode: CanvasNode,
  toNode: CanvasNode,
  text: string,
  options: ArrowOptions = {}
): CanvasArrow {
  const trimmed = trimSegment(
    { x: fromNode.x, y: fromNode.y },
    { x: toNode.x, y: toNode.y },
    fromNode.radius ?? 24,
    toNode.radius ?? 24,
    6
  );
  return {
    id,
    from: trimmed.from,
    to: trimmed.to,
    text,
    kind: options.kind ?? 'transfer',
    curve: options.curve ?? 0,
    labelPosition: options.labelPosition ?? 0.5,
    labelOffset: options.labelOffset ?? { x: 0, y: -10 }
  };
}

/**
 * 解法一：动态规划（滚动窗口）。
 * 每阶固定三个语义步骤：读取窗口两阶 → 计算 f(i) → 窗口右移。
 * 117 阶以内完整逐阶演示；更大时只演示最后 12 阶，首帧说明前面已预计算（同一递推规则）。
 */
export function buildDpSteps(n: number): AlgorithmStep[] {
  const values = fibonacciSteps(n);
  const display = n <= DISPLAY_LIMIT ? range(0, n) : range(n - (DISPLAY_LIMIT - 1), n);
  const startI = Math.max(2, display[0] + 2);
  const layout = ladderLayout(display.length);
  const steps: StepSpec[] = [];

  const windowMetrics = (current: number | string, extra?: { label: string; value: string | number }[]) => [
    { label: '当前阶', value: current },
    ...(extra ?? [
      { label: '窗口', value: `2/${WINDOW_CAPACITY}` },
      { label: '目标 n', value: n }
    ])
  ];

  const firstWindow = [startI - 2, startI - 1];

  steps.push({
    title: '初始化边界',
    description: '先固定 f(0)=1、f(1)=1，再把它们放进滚动窗口；之后每一阶都只由窗口里的两阶相加得到。',
    operation: 'init',
    narration:
      n > DISPLAY_LIMIT
        ? `本题 n=${n}：前 ${startI - 2} 阶已按同一递推规则算好，本演示聚焦最后 ${DISPLAY_LIMIT} 阶，从 f(${startI - 2})=${formatNum(values[startI - 2])} 与 f(${startI - 1})=${formatNum(values[startI - 1])} 开始。`
        : '先用边界 f(0)=1、f(1)=1 打底并放入滚动窗口；此后每一阶都只由窗口里相邻两阶相加得到，所以空间只需 O(1)。',
    binding: {
      anchorIds: ['init'],
      variables: { 'f(0)': 1, 'f(1)': 1, n }
    },
    frame: {
      values,
      display,
      computed: display.filter((index) => index <= startI - 1),
      currentId: ladderId(startI - 1),
      doneId: null,
      windowItems: firstWindow.map((index) => ({ index, status: 'visited' })),
      exitIndex: null,
      arrows: [],
      labels: [
        {
          id: 'boundary-label',
          targetId: ladderId(display[0]),
          text: `f(${display[0]})=${formatNum(values[display[0]])}`,
          detail: '递推的边界条件',
          position: 'right',
          variant: 'callout',
          tone: 'accent'
        }
      ],
      notes: ['窗口只保留最近两阶', 'f(0)、f(1) 是递推边界'],
      metrics: [
        { label: '已计算', value: display.filter((index) => index <= startI - 1).length },
        { label: '窗口', value: `2/${WINDOW_CAPACITY}` },
        { label: '目标 n', value: n }
      ]
    }
  });

  for (let i = startI; i <= n; i += 1) {
    const prev2 = i - 2;
    const prev1 = i - 1;
    const targetOrder = display.indexOf(i);
    const sourceBrick = (index: number): CanvasNode => ({
      id: ladderId(index),
      label: formatNum(values[index]),
      x: layout.x(display.indexOf(index)),
      y: layout.y(display.indexOf(index)),
      width: layout.brickWidth,
      height: layout.brickHeight,
      radius: layout.brickHeight / 2,
      badge: `f${index}`
    });
    const targetNode: CanvasNode = {
      id: ladderId(i),
      label: formatNum(values[i]),
      x: layout.x(targetOrder),
      y: layout.y(targetOrder),
      radius: layout.radius,
      status: 'current',
      badge: `f${i}`
    };

    // ① 读取窗口中的两阶；焦点放在待算阶上，避免整帧没有 current。
    const queueBefore = buildQueue(
      [prev2, prev1].map((index) => ({ index, status: 'compare' as NodeStatus })),
      values,
      null
    );

    steps.push({
      title: `读取窗口：f(${prev2}) 与 f(${prev1})`,
      description: `从窗口取出 f(${prev2})=${formatNum(values[prev2])}、f(${prev1})=${formatNum(values[prev1])}，它们是 f(${i}) 的两条来源。`,
      operation: 'compare',
      narration: `现在要算第 ${i} 阶：最后一步可以从第 ${prev1} 阶跨 1 阶（f(${prev1})=${formatNum(values[prev1])} 种），也可以从第 ${prev2} 阶跨 2 阶（f(${prev2})=${formatNum(values[prev2])} 种）。两种来源正是窗口里的两个数。`,
      binding: {
        anchorIds: ['read'],
        variables: { i, 'f(i-2)': values[prev2], 'f(i-1)': values[prev1] }
      },
      frame: {
        values,
        display,
        computed: display.filter((index) => index <= prev1),
        currentId: null,
        doneId: null,
        windowItems: [
          { index: prev2, status: 'compare' },
          { index: prev1, status: 'current' }
        ],
        exitIndex: null,
        arrows: [],
        labels: [],
        notes: [],
        metrics: windowMetrics(i)
      }
    });

    // ② 计算 f(i)：两条来源用箭头汇入新阶。
    steps.push({
      title: `计算 f(${i})`,
      description: `f(${i}) = f(${prev1}) + f(${prev2}) = ${formatNum(values[prev1])} + ${formatNum(values[prev2])} = ${formatNum(values[i])}。`,
      operation: 'match',
      narration: `要到第 ${i} 阶，最后一步只能从第 ${prev1} 阶跨 1 阶，或从第 ${prev2} 阶跨 2 阶；两种走法不会重复，所以把两边的方案数相加：${formatNum(values[prev2])} + ${formatNum(values[prev1])} = ${formatNum(values[i])}。`,
      binding: {
        anchorIds: ['compute'],
        variables: { i, 'f(i-2)': values[prev2], 'f(i-1)': values[prev1], 'f(i)': values[i] }
      },
      frame: {
        values,
        display,
        computed: display.filter((index) => index <= i),
        currentId: ladderId(i),
        doneId: null,
        windowItems: [
          { index: prev2, status: 'compare' },
          { index: prev1, status: 'compare' }
        ],
        exitIndex: null,
        arrows: [
          arrowBetween('from-prev2', sourceBrick(prev2), targetNode, `跨 2 阶：f(${prev2})=${formatNum(values[prev2])}`, {
            curve: -14,
            labelPosition: 0.62,
            labelOffset: { x: 0, y: -10 }
          }),
          arrowBetween('from-prev1', sourceBrick(prev1), targetNode, `跨 1 阶：f(${prev1})=${formatNum(values[prev1])}`, {
            curve: 14,
            labelPosition: 0.62,
            labelOffset: { x: 0, y: 12 }
          })
        ],
        labels: [],
        notes: [],
        metrics: windowMetrics(i, [
          { label: 'f(i)', value: formatNum(values[i]) },
          { label: '目标 n', value: n }
        ])
      }
    });

    // ③ 窗口右移：队首出队、新值入队，其余元素左移补位。
    const queueAfter = buildQueue(
      [prev1, i].map((index) => ({ index, status: index === i ? 'current' : 'visited' })),
      values,
      windowId(i)
    );
    const tailSlot = queueAfter.nodes[1];
    const exitNode = ghostNode(windowId(prev2), EXIT_POS.x, EXIT_POS.y, EXIT_RADIUS);

    steps.push({
      title: '窗口右移一格',
      description: `把 f(${prev2}) 移出窗口，再把 f(${i}) 入队；窗口仍是两项，空间保持 O(1)。`,
      operation: 'move',
      narration: `更旧的 f(${prev2}) 已不会再被后续阶引用，移出即可；f(${i}) 成为今后两阶的来源，从队尾入队。`,
      binding: {
        anchorIds: ['slide', 'loop'],
        variables: { i, '窗口': `[f(${prev1}), f(${i})]`, '移除': `f(${prev2})` }
      },
      frame: {
        values,
        display,
        computed: display,
        currentId: windowId(i),
        doneId: null,
        windowItems: [prev1, i].map((index) => ({ index, status: index === i ? 'current' : 'visited' })),
        exitIndex: prev2,
        arrows: [
          arrowBetween('dequeue', queueBefore.nodes[0], exitNode, `出队 f(${prev2})=${formatNum(values[prev2])}`, {
            kind: 'flow',
            curve: -30,
            labelPosition: 0.82,
            labelOffset: { x: 0, y: -12 }
          }),
          arrowBetween('enqueue', targetNode, tailSlot, `入队 f(${i})=${formatNum(values[i])}`, {
            curve: 34,
            labelPosition: 0.8,
            labelOffset: { x: 0, y: -12 }
          })
        ],
        labels: [],
        notes: ['窗口右移：其余元素左移补位'],
        metrics: windowMetrics(i)
      }
    });
  }

  const lastWindow = n <= 1 ? [0, 1] : [n - 1, n];
  const answerTargetId = n <= 1 ? ladderId(1) : ladderId(n);
  const answerOrder = n <= 1 ? 1 : display.length - 1;
  const answerQueue = buildQueue(lastWindow.map((index) => ({ index, status: 'visited' })), values, null);
  const answerNode = ghostNode(answerTargetId, layout.x(answerOrder), layout.y(answerOrder), layout.radius);

  steps.push({
    title: `返回 f(${n})`,
    description: `递推结束：f(${n}) = ${formatNum(values[n])}，返回最后一阶的值就是答案。`,
    operation: 'return',
    narration: `所有阶都累加完毕，最后一阶 f(${n})=${formatNum(values[n])} 就是爬到楼顶的方法总数，直接返回它。`,
    binding: {
      anchorIds: ['return'],
      variables: { n, 'f(n)': values[n] }
    },
    frame: {
      values,
      display,
      computed: display,
      currentId: null,
      doneId: answerTargetId,
      windowItems: lastWindow.map((index) => ({ index, status: 'visited' })),
      exitIndex: null,
      arrows: [arrowBetween('answer-arrow', answerQueue.nodes[1], answerNode, `返回 ${formatNum(values[n])}`, {
        kind: 'return',
        curve: -40,
        labelOffset: { x: 0, y: 24 }
      })],
      labels: [
        {
          id: 'answer-label',
          targetId: answerTargetId,
          text: `答案 f(${n})=${formatNum(values[n])}`,
          detail: '返回最后一阶',
          position: 'top',
          variant: 'callout',
          tone: 'accent'
        }
      ],
      notes: [],
      metrics: [
        { label: '已计算', value: display.length },
        { label: 'f(n)', value: formatNum(values[n]) },
        { label: '目标 n', value: n }
      ]
    }
  });

  return steps.map((step, index) => ({ ...step, id: index, frame: buildFrame(step.frame) }));
}
