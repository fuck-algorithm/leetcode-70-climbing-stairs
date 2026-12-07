/**
 * 本题专用布局与数值工具。
 * 所有坐标在逻辑画布 1200×720 内计算，画布组件按容器比例扩展 viewBox。
 */

export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 720;

/** 题目约束：1 <= n <= 45。 */
export const MIN_N = 1;
export const MAX_N = 45;

export interface Point {
  x: number;
  y: number;
}

/** 节点标签只放得下短数字：大数用科学计数法，完整值放变量旁注。 */
export function formatNum(value: number): string {
  if (!Number.isFinite(value)) {
    return '?';
  }
  if (Math.abs(value) >= 1e6) {
    const exponent = Math.floor(Math.log10(Math.abs(value)));
    const mantissa = value / 10 ** exponent;
    return `${mantissa.toFixed(2)}e${exponent}`;
  }
  if (Number.isInteger(value)) {
    return String(value);
  }
  if (Math.abs(value) >= 100) {
    return value.toFixed(1);
  }
  return value.toFixed(2);
}

/** 箭头端点截到节点圆周外沿，避免箭头穿过节点中心。 */
export function trimSegment(
  from: Point,
  to: Point,
  radiusFrom: number,
  radiusTo: number,
  pad = 4
): { from: Point; to: Point } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  return {
    from: { x: from.x + ux * (radiusFrom + pad), y: from.y + uy * (radiusFrom + pad) },
    to: { x: to.x - ux * (radiusTo + pad), y: to.y - uy * (radiusTo + pad) }
  };
}

export interface LadderLayout {
  x: (order: number) => number;
  y: (order: number) => number;
  radius: number;
  pitch: number;
  rise: number;
  /** 砖块宽高：同级台阶大小一致，数值写在砖面上。 */
  brickWidth: number;
  brickHeight: number;
}

/**
 * 阶梯：第 0 阶在左下，最新一阶在右上，整段右端固定在 x≈820，
 * 使「最新一阶 → 右上角滚动窗口」的入队箭头始终很短。
 * 每一级是一块 66×26 左右的砖，踏面上写 f(i) 的值。
 */
export function ladderLayout(count: number): LadderLayout {
  const span = Math.max(count - 1, 1);
  const pitch = Math.min(180, 700 / span);
  const rise = Math.min(86, 400 / span);
  const brickWidth = Math.max(44, Math.min(96, pitch - 12));
  const brickHeight = Math.max(18, Math.min(28, rise - 10));
  const radius = Math.max(14, Math.min(22, (pitch - 10) / 2));
  const startX = 810 - span * pitch;
  const baseY = 660;
  return {
    x: (order: number) => startX + order * pitch,
    y: (order: number) => baseY - order * rise,
    radius,
    pitch,
    rise,
    brickWidth,
    brickHeight
  };
}

/** 滚动窗口泳道：右上角，与阶梯主体保持间距（y 留出下方说明标签的空间）。 */
export const WINDOW_BOX = { x: 880, y: 70, width: 280, height: 96 };
export const WINDOW_CAPACITY = 4;
export const WINDOW_ITEM_RADIUS = 16;

/** 出队元素淡出位置：窗口右下方外侧，避开窗口底部的说明标签与入队箭头。 */
export const EXIT_POS: Point = { x: 1080, y: 300 };
export const EXIT_RADIUS = 16;

/** 矩阵解法：基底矩阵与结果矩阵分列左右，单元格半径 42、间距 200（内容铺满画布）。 */
export const MATRIX_CELL_RADIUS = 42;

export function matrixCellPos(side: 'base' | 'result', row: number, col: number): Point {
  const originX = side === 'base' ? 250 : 850;
  return { x: originX + col * 200, y: 390 + row * 180 };
}

export const MATRIX_LABEL = {
  baseLeft: { x: 415, y: 405 },
  resultCenter: { x: 875, y: 405 }
} as const;

export function bitPos(index: number, count: number): Point {
  const gap = count > 4 ? 110 : 140;
  return { x: 620 - ((count - 1) * gap) / 2 + index * gap, y: 110 };
}

/** 通项公式解法的固定节点坐标（ID 与 nodes 一一对应）。 */
export const FORMULA_NODE_POSITIONS: Record<string, Point> = {
  phi: { x: 250, y: 520 },
  psi: { x: 250, y: 640 },
  'phi-pow': { x: 540, y: 420 },
  'psi-pow': { x: 540, y: 640 },
  diff: { x: 820, y: 500 },
  quotient: { x: 1010, y: 500 },
  result: { x: 1010, y: 320 }
};
