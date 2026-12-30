<script setup lang="ts">
import { computed } from "#imports";
/**
 * 棋盘线稿：viewBox 900×1000，交叉点圆心 (50 + 列 × 100, 50 + 行 × 100)，与棋子层同一坐标系。
 */
const props = defineProps<{
  riverLeft: string;
  riverRight: string;
}>();

const horizontalLines = Array.from({ length: 10 }, (_, row) => 50 + row * 100);
const innerColumns = Array.from({ length: 7 }, (_, index) => 150 + index * 100);

/** 炮位、兵卒位的「十字花」 */
const markerPoints: Array<[number, number]> = [
  [2, 1], [2, 7], [7, 1], [7, 7],
  [3, 0], [3, 2], [3, 4], [3, 6], [3, 8],
  [6, 0], [6, 2], [6, 4], [6, 6], [6, 8],
];

const markerPath = markerPoints
  .map(([row, col]) => {
    const cx = 50 + col * 100;
    const cy = 50 + row * 100;
    const gap = 9;
    const length = 22;
    return [-1, 1]
      .flatMap((dx) => [-1, 1].map((dy) => [dx, dy] as const))
      .filter(([dx]) => !(col === 0 && dx < 0) && !(col === 8 && dx > 0))
      .map(([dx, dy]) => {
        const x = cx + dx * gap;
        const y = cy + dy * gap;
        return `M${x} ${y + dy * length}L${x} ${y}L${x + dx * length} ${y}`;
      })
      .join("");
  })
  .join("");

const riverLeftChars = computed(() => [...props.riverLeft]);
const riverRightChars = computed(() => [...props.riverRight]);
</script>

<template>
  <svg class="jq-lines" viewBox="0 0 900 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <rect x="9" y="9" width="882" height="982" class="jq-lines__frame-outer"></rect>
    <rect x="50" y="50" width="800" height="900" class="jq-lines__frame"></rect>

    <g class="jq-lines__grid">
      <line v-for="y in horizontalLines" :key="`h-${y}`" x1="50" :y1="y" x2="850" :y2="y"></line>
      <template v-for="x in innerColumns" :key="`v-${x}`">
        <line :x1="x" y1="50" :x2="x" y2="450"></line>
        <line :x1="x" y1="550" :x2="x" y2="950"></line>
      </template>
      <line x1="350" y1="50" x2="550" y2="250"></line>
      <line x1="550" y1="50" x2="350" y2="250"></line>
      <line x1="350" y1="750" x2="550" y2="950"></line>
      <line x1="550" y1="750" x2="350" y2="950"></line>
    </g>

    <path class="jq-lines__markers" :d="markerPath"></path>

    <g class="jq-lines__river">
      <text v-for="(char, index) in riverLeftChars" :key="`l-${index}`" :x="190 + Number(index) * 120" y="503">{{ char }}</text>
      <text v-for="(char, index) in riverRightChars" :key="`r-${index}`" :x="590 + Number(index) * 120" y="503">{{ char }}</text>
    </g>
  </svg>
</template>

<style scoped>
.jq-lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
  shape-rendering: geometricPrecision;
}

.jq-lines__frame-outer {
  fill: none;
  stroke: rgb(92 40 12 / 0.78);
  stroke-width: 6;
}

.jq-lines__frame {
  fill: none;
  stroke: rgb(92 40 12 / 0.9);
  stroke-width: 4.5;
}

.jq-lines__grid line {
  stroke: rgb(92 40 12 / 0.78);
  stroke-width: 2.6;
  stroke-linecap: square;
}

.jq-lines__markers {
  fill: none;
  stroke: rgb(92 40 12 / 0.78);
  stroke-width: 2.6;
}

.jq-lines__river text {
  fill: rgb(92 40 12 / 0.62);
  font-family: var(--jq-glyph-font);
  font-size: 62px;
  font-weight: 700;
  text-anchor: middle;
  dominant-baseline: central;
  paint-order: stroke;
  stroke: rgb(255 240 210 / 0.35);
  stroke-width: 1.5;
}
</style>
