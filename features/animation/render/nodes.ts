import * as d3 from 'd3';
import type { CanvasNode } from '../../../types';
import { normalizeNodeStatus } from '../motion';
import { fadeOutAndRemove, nodeRadius, type LayerSelection, type RenderTiming } from './common';

/**
 * 按稳定 id 复用节点，位置只动 transform；
 * 入场缩放淡入、退场缩放淡出，避免整屏重建。
 *
 * 形态：
 * - circle：默认圆点（滚动窗口项等）
 * - platform：台阶上的圆牌，下面带一块小踏板（阶梯上的 f(i)）
 * - card：圆角方牌（矩阵格、公式节点），文字可以更长
 */
export function renderNodes(layer: LayerSelection, nodesData: CanvasNode[], timing: RenderTiming): void {
  const join = layer
    .selectAll<SVGGElement, CanvasNode>('g.canvas-node')
    .data(nodesData, (node) => node.id);

  const enter = join
    .enter()
    .append('g')
    .attr('class', 'canvas-node')
    .attr('transform', (node) => `translate(${node.x},${node.y})`)
    .attr('opacity', 0)
    .call((group) => group.append('rect').attr('class', 'node-block').attr('rx', 3))
    .call((group) => group.append('rect').attr('class', 'node-plinth').attr('rx', 4))
    .call((group) => group.append('circle').attr('class', 'node-ring').attr('r', 0))
    .call((group) => group.append('circle').attr('class', 'node-core').attr('r', 0))
    .call((group) => group.append('rect').attr('class', 'node-card').attr('rx', 12))
    .call((group) =>
      group.append('text').attr('class', 'node-label').attr('text-anchor', 'middle').attr('dy', '0.35em')
    )
    .call((group) => group.append('text').attr('class', 'node-badge').attr('text-anchor', 'middle'))
    .call((group) =>
      group.append('text').attr('class', 'node-sublabel').attr('text-anchor', 'middle')
    );

  const nodes = enter.merge(join);
  const position = (node: CanvasNode) => `translate(${node.x},${node.y})`;
  const isCard = (node: CanvasNode) => node.shape === 'card';
  const isBlock = (node: CanvasNode) => node.shape === 'block';
  const isCircleLike = (node: CanvasNode) => node.shape !== 'card' && node.shape !== 'block';

  nodes
    .attr('class', (node) => {
      const status = normalizeNodeStatus(node);
      return `canvas-node node--${status}${node.kind === 'null' ? ' is-null' : ''} node-shape-${node.shape ?? 'circle'}`;
    })
    .attr('data-node-id', (node) => node.id)
    .attr('data-status', (node) => normalizeNodeStatus(node));

  // 阶梯块：整级台阶的砖块本体，数值直接写在砖面上。
  nodes
    .select<SVGRectElement>('rect.node-block')
    .attr('x', (node) => -(node.width ?? 120) / 2)
    .attr('y', (node) => -(node.height ?? 26) / 2)
    .attr('width', (node) => node.width ?? 120)
    .attr('height', (node) => node.height ?? 26)
    .attr('rx', 3)
    .attr('opacity', (node) => (isBlock(node) ? 1 : 0));

  // 台阶上的小踏板：长度随半径变化，始终贴在节点正下方。
  nodes
    .select<SVGRectElement>('rect.node-plinth')
    .attr('x', (node) => -nodeRadius(node) - 10)
    .attr('y', (node) => nodeRadius(node) - 2)
    .attr('width', (node) => (nodeRadius(node) + 10) * 2)
    .attr('height', 7)
    .attr('opacity', (node) => (node.shape === 'platform' ? 1 : 0));

  // 卡片：宽度随文字长度估算，高度固定，圆角矩阵/公式节点共用。
  const cardSize = (node: CanvasNode) => {
    const width = Math.min(nodeRadius(node) * 2 + 30, Math.max(nodeRadius(node) * 2, node.label.length * 11 + 22));
    const height = nodeRadius(node) * 1.7;
    return { width, height };
  };
  nodes
    .select<SVGRectElement>('rect.node-card')
    .attr('x', (node) => -cardSize(node).width / 2)
    .attr('y', (node) => -cardSize(node).height / 2)
    .attr('width', (node) => cardSize(node).width)
    .attr('height', (node) => cardSize(node).height)
    .attr('opacity', (node) => (isCard(node) ? 1 : 0));

  if (timing.reduced) {
    fadeOutAndRemove(join.exit<CanvasNode>(), timing);
    nodes.attr('transform', position).attr('opacity', 1);
    nodes.select<SVGCircleElement>('circle.node-core').attr('r', (node) => (isCircleLike(node) ? nodeRadius(node) : 0));
    nodes.select<SVGCircleElement>('circle.node-ring').attr('r', (node) => (isCircleLike(node) ? nodeRadius(node) + 7 : 0));
  } else {
    fadeOutAndRemove(join.exit<CanvasNode>(), timing);

    // 同一 id 重新出现时取消退场，避免被上一轮 exit 过渡删掉。
    nodes.interrupt('exit');

    nodes
      .interrupt('move')
      .transition('move')
      .duration(timing.updateMs)
      .ease(d3.easeCubicOut)
      .attr('transform', position);

    join.attr('opacity', 1);
    enter
      .interrupt('enter')
      .transition('enter')
      .duration(timing.enterMs)
      .ease(d3.easeBackOut)
      .attr('opacity', 1);

    nodes
      .select<SVGCircleElement>('circle.node-core')
      .interrupt('radius')
      .transition('radius')
      .duration(timing.updateMs)
      .ease(d3.easeCubicOut)
      .attr('r', (node) => (isCircleLike(node) ? nodeRadius(node) : 0));

    nodes
      .select<SVGCircleElement>('circle.node-ring')
      .interrupt('ring')
      .transition('ring')
      .duration(timing.updateMs)
      .ease(d3.easeCubicOut)
      .attr('r', (node) => (isCircleLike(node) ? nodeRadius(node) + 7 : 0));
  }

  nodes.select<SVGTextElement>('text.node-label').text((node) => node.label);

  nodes
    .select<SVGTextElement>('text.node-badge')
    .text((node) => node.badge ?? '')
    .attr('y', (node) => {
      if (isBlock(node)) {
        return -(node.height ?? 26) / 2 - 5;
      }
      return isCard(node) ? -cardSize(node).height / 2 - 6 : -nodeRadius(node) - 10;
    })
    .attr('opacity', (node) => (node.badge ? 1 : 0));

  nodes
    .select<SVGTextElement>('text.node-sublabel')
    .text((node) => node.sublabel ?? '')
    .attr('y', (node) => {
      if (isBlock(node)) {
        return (node.height ?? 26) / 2 + 12;
      }
      return isCard(node) ? cardSize(node).height / 2 + 13 : nodeRadius(node) + 16;
    })
    .attr('opacity', (node) => (node.sublabel ? 1 : 0));
}
