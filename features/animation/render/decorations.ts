import * as d3 from 'd3';
import type { CanvasDecoration } from '../../../types';
import { fadeOutAndRemove, type LayerSelection, type RenderTiming } from './common';

/**
 * 装饰层：只负责「场景感」——阶梯楼梯、落脚平台、扫描射线、面板底纹。
 * 它最先绘制、不参与状态语义，退场统一淡出；同一 id 复用同一 DOM，
 * 因此阶梯、面板在步骤之间是稳定的，不会跟着节点重建而闪烁。
 */
export function renderDecorations(
  layer: LayerSelection,
  decorations: CanvasDecoration[],
  timing: RenderTiming
): void {
  const join = layer
    .selectAll<SVGGElement, CanvasDecoration>('g.canvas-decoration')
    .data(decorations, (item) => item.id);

  const enter = join
    .enter()
    .append('g')
    .attr('class', 'canvas-decoration')
    .attr('opacity', 0)
    .call((group) => group.append('rect').attr('class', 'deco-panel').attr('rx', 10))
    .call((group) => group.append('rect').attr('class', 'deco-platform').attr('rx', 6))
    .call((group) => group.append('line').attr('class', 'deco-step-edge'))
    .call((group) => group.append('rect').attr('class', 'deco-step-riser'))
    .call((group) => group.append('line').attr('class', 'deco-beam'))
    .call((group) => group.append('text').attr('class', 'deco-title').attr('text-anchor', 'start'))
    .call((group) => group.append('text').attr('class', 'deco-subtitle').attr('text-anchor', 'start'))
    .call((group) => group.append('text').attr('class', 'deco-hint').attr('text-anchor', 'middle'))
    .call((group) => group.append('text').attr('class', 'deco-platform-label').attr('text-anchor', 'middle'))
    .call((group) => group.append('rect').attr('class', 'deco-brick').attr('rx', 2))
    .call((group) => group.append('g').attr('class', 'deco-figure'))
    .call((group) => group.append('g').attr('class', 'deco-flag'));

  const items = enter.merge(join);
  items
    .attr('class', (item) => `canvas-decoration deco--${item.kind}${'lit' in item && item.lit ? ' is-lit' : ''}`)
    .attr('data-decoration-id', (item) => item.id)
    .attr('data-decoration-kind', (item) => item.kind);

  items.each(function (item) {
    const group = d3.select(this);
    const show = (selector: string) => group.select(selector).attr('display', null);
    const hide = (selector: string) => group.select(selector).attr('display', 'none');
    hide('rect.deco-panel');
    hide('rect.deco-platform');
    hide('line.deco-step-edge');
    hide('rect.deco-step-riser');
    hide('line.deco-beam');
    hide('text.deco-title');
    hide('text.deco-subtitle');
    hide('text.deco-hint');
    hide('text.deco-platform-label');
    hide('rect.deco-brick');
    hide('g.deco-figure');
    hide('g.deco-flag');

    if (item.kind === 'brick') {
      // 楼梯实体柱：砖块下方延伸到地面的实心墙，让整段楼梯连成一体
      show('rect.deco-brick');
      group
        .select('rect.deco-brick')
        .attr('x', item.x)
        .attr('y', item.y)
        .attr('width', item.width)
        .attr('height', item.height);
    } else if (item.kind === 'figure') {
      // 一个小小的爬楼小人：头、身体、两条腿都画在同一组里，入场淡入即可。
      const figure = group.select<SVGGElement>('g.deco-figure');
      drawFigure(figure);
      show('g.deco-figure');
      moveDecoration(group, item.x, item.y, timing);
      if (item.label) {
        show('text.deco-hint');
        group.select('text.deco-hint').attr('x', 0).attr('y', 66).attr('class', 'deco-hint').text(item.label);
      }
    } else if (item.kind === 'flag') {
      const flag = group.select('g.deco-flag');
      if (!flag.select('line.flag-pole').size()) {
        flag.append('line').attr('class', 'flag-pole');
        flag.append('path').attr('class', 'flag-cloth');
      }
      flag
        .select<SVGLineElement>('line.flag-pole')
        .attr('x1', 0)
        .attr('y1', 34)
        .attr('x2', 0)
        .attr('y2', 0);
      flag
        .select<SVGPathElement>('path.flag-cloth')
        .attr('d', 'M0,0 L30,6 L0,12 Z');
      show('g.deco-flag');
      if (item.label) {
        show('text.deco-hint');
        group.select('text.deco-hint').attr('x', 16).attr('y', -8).attr('class', 'deco-hint deco-hint--accent').text(item.label);
      }
      moveDecoration(group, item.x, item.y, timing);
    } else if (item.kind === 'step') {
      // 一级楼梯：一条踏面 + 一块立面。台阶从 (from..to) 的水平踏面向下延伸 thickness。
      const thickness = item.thickness ?? 10;
      const left = Math.min(item.from.x, item.to.x);
      const right = Math.max(item.from.x, item.to.x);
      const top = Math.min(item.from.y, item.to.y);
      show('line.deco-step-edge');
      group
        .select('line.deco-step-edge')
        .attr('x1', left)
        .attr('y1', top)
        .attr('x2', right)
        .attr('y2', top);
      show('rect.deco-step-riser');
      group
        .select('rect.deco-step-riser')
        .attr('x', left)
        .attr('y', top)
        .attr('width', right - left)
        .attr('height', thickness);
    } else if (item.kind === 'platform') {
      show('rect.deco-platform');
      group
        .select('rect.deco-platform')
        .attr('x', item.x)
        .attr('y', item.y)
        .attr('width', item.width)
        .attr('height', item.height);
      if (item.label) {
        show('text.deco-platform-label');
        group
          .select('text.deco-platform-label')
          .attr('x', item.x + item.width / 2)
          .attr('y', item.y + item.height - 6)
          .text(item.label);
      }
    } else if (item.kind === 'panel') {
      show('rect.deco-panel');
      group
        .select('rect.deco-panel')
        .attr('x', item.x)
        .attr('y', item.y)
        .attr('width', item.width)
        .attr('height', item.height);
      if (item.title) {
        show('text.deco-title');
        group.select('text.deco-title').attr('x', item.x + 14).attr('y', item.y + 20).text(item.title);
      }
      if (item.subtitle) {
        show('text.deco-subtitle');
        group.select('text.deco-subtitle').attr('x', item.x + 14).attr('y', item.y + 36).text(item.subtitle);
      }
    } else if (item.kind === 'beam') {
      show('line.deco-beam');
      group
        .select('line.deco-beam')
        .attr('x1', item.from.x)
        .attr('y1', item.from.y)
        .attr('x2', item.to.x)
        .attr('y2', item.to.y)
        .attr('stroke-width', item.width ?? 2);
    } else if (item.kind === 'hint') {
      show('text.deco-hint');
      group
        .select('text.deco-hint')
        .attr('x', item.x)
        .attr('y', item.y)
        .attr('class', `deco-hint deco-hint--${item.tone ?? 'neutral'}`)
        .text(item.text);
    }
  });

  if (timing.reduced) {
    fadeOutAndRemove(join.exit<CanvasDecoration>(), timing);
    items.attr('opacity', 1);
    return;
  }

  fadeOutAndRemove(join.exit<CanvasDecoration>(), timing);
  items.interrupt('exit').interrupt('fade').transition('fade').duration(timing.enterMs).attr('opacity', 1);
}

/**
 * 爬楼小人：约 22×46 的简笔剪影，腿随台阶站姿。
 * 返回 group 便于调用方设置 transform；内部元素只在首次创建时绘制。
 */
function moveDecoration(
  group: d3.Selection<SVGGElement, unknown, null, undefined>,
  x: number,
  y: number,
  timing: RenderTiming
): void {
  group.interrupt('move');
  const target = `translate(${x},${y})`;
  if (timing.reduced) {
    group.attr('transform', target);
    return;
  }
  group.transition('move').duration(timing.updateMs).ease(d3.easeCubicOut).attr('transform', target);
}

function drawFigure(group: d3.Selection<SVGGElement, unknown, null, undefined>) {
  if (!group.select('circle.fig-head').size()) {
    group.append('circle').attr('class', 'fig-head').attr('r', 7);
    group.append('path').attr('class', 'fig-body').attr('d', 'M0,7 L0,26');
    group.append('path').attr('class', 'fig-arm').attr('d', 'M0,13 L-9,20 M0,13 L9,20');
    group.append('path').attr('class', 'fig-leg').attr('d', 'M0,26 L-8,44 M0,26 L8,44');
    group.append('circle').attr('class', 'fig-glow').attr('r', 16);
    // 头部置于身体顶端，圆点在 (0,-7) 附近
    group.select('circle.fig-head').attr('cy', -7);
    group.select('circle.fig-glow').attr('cy', 8);
  }
  return group;
}
