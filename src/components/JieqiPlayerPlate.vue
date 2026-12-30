<script setup lang="ts">
import type { JieqiCapturedChip } from "../utils/jieqi-assets";
import type { JieqiSide } from "../utils/jieqi-online";

defineProps<{
  side: JieqiSide;
  sideName: string;
  sealGlyph: string;
  isMe: boolean;
  active: boolean;
  youLabel: string;
  toMoveLabel: string;
  capturedLabel: string;
  captured: JieqiCapturedChip[];
}>();
</script>

<template>
  <div class="jq-plate" :class="[`jq-plate--${side}`, { 'is-active': active }]">
    <span class="jq-plate__seal" aria-hidden="true">{{ sealGlyph }}</span>
    <div class="jq-plate__info">
      <p class="jq-plate__name">
        <span>{{ sideName }}</span>
        <span v-if="isMe" class="jq-plate__you">{{ youLabel }}</span>
      </p>
      <p class="jq-plate__status" :class="{ 'is-visible': active }" :aria-hidden="!active">
        <span class="jq-plate__pulse" aria-hidden="true"></span>
        {{ toMoveLabel }}
      </p>
    </div>
    <ul class="jq-plate__captured" :aria-label="capturedLabel">
      <TransitionGroup name="jq-chip">
        <li v-for="chip in captured" :key="chip.key" class="jq-plate__chip" :class="`jq-plate__chip--${chip.side}`">
          {{ chip.glyph }}
        </li>
      </TransitionGroup>
    </ul>
  </div>
</template>

<style scoped>
.jq-plate {
  position: relative;
  display: flex;
  min-height: 2.9rem;
  align-items: center;
  gap: 0.6rem;
  border: 1px solid rgb(var(--mgs-border));
  border-radius: 0.85rem;
  background: rgb(var(--mgs-bg-elevated));
  padding: 0.4rem 0.65rem 0.4rem 0.45rem;
  transition:
    border-color 220ms ease,
    box-shadow 220ms ease,
    background-color 220ms ease;
}

.jq-plate.is-active {
  border-color: rgb(217 119 6 / 0.65);
  box-shadow:
    0 0 0 3px rgb(245 158 11 / 0.16),
    0 8px 22px -14px rgb(180 83 9 / 0.7);
}

.jq-plate__seal {
  display: grid;
  width: 2.1rem;
  height: 2.1rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background:
    radial-gradient(circle at 32% 26%, rgb(255 250 235 / 0.75), rgb(255 250 235 / 0) 46%),
    linear-gradient(160deg, #f4d9a6, #d9a862);
  box-shadow:
    inset 0 0 0 2px rgb(255 255 255 / 0.25),
    inset 0 0 0 3.5px currentColor,
    0 2px 5px rgb(60 25 5 / 0.35);
  font-family: var(--jq-glyph-font);
  font-size: 1.12rem;
  font-weight: 700;
  line-height: 1;
}

.jq-plate--red .jq-plate__seal {
  color: #b42318;
}

.jq-plate--black .jq-plate__seal {
  color: #1f1a17;
}

.jq-plate__info {
  display: grid;
  min-width: 0;
  gap: 0.05rem;
}

.jq-plate__name {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  color: rgb(var(--mgs-text-primary));
  font-size: 0.9rem;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
}

.jq-plate__you {
  border-radius: 999px;
  background: rgb(217 119 6 / 0.14);
  padding: 0.05rem 0.45rem;
  color: rgb(180 83 9);
  font-size: 0.7rem;
  font-weight: 700;
}

html.dark .jq-plate__you {
  color: rgb(252 211 77);
}

.jq-plate__status {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin: 0;
  color: rgb(180 83 9);
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1.2;
  opacity: 0;
  transform: translateY(2px);
  transition:
    opacity 200ms ease,
    transform 200ms ease;
}

html.dark .jq-plate__status {
  color: rgb(252 211 77);
}

.jq-plate__status.is-visible {
  opacity: 1;
  transform: none;
}

.jq-plate__pulse {
  position: relative;
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background: currentColor;
}

.jq-plate__pulse::after {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: currentColor;
  animation: jq-plate-pulse 1.4s ease-out infinite;
  content: "";
}

.jq-plate__captured {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-wrap: wrap-reverse;
  justify-content: flex-end;
  gap: 0.18rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.jq-plate__chip {
  display: grid;
  width: 1.45rem;
  height: 1.45rem;
  place-items: center;
  border-radius: 50%;
  background:
    radial-gradient(circle at 32% 26%, rgb(255 250 235 / 0.7), rgb(255 250 235 / 0) 46%),
    linear-gradient(160deg, #f1d5a0, #d4a25c);
  box-shadow:
    inset 0 0 0 1.5px rgb(120 62 16 / 0.35),
    0 1px 2px rgb(60 25 5 / 0.35);
  font-family: var(--jq-glyph-font);
  font-size: 0.82rem;
  font-weight: 700;
  line-height: 1;
}

.jq-plate__chip--red {
  color: #b42318;
}

.jq-plate__chip--black {
  color: #1f1a17;
}

.jq-chip-enter-active {
  transition:
    opacity 260ms ease,
    transform 360ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.jq-chip-enter-from {
  opacity: 0;
  transform: scale(0.3);
}

@keyframes jq-plate-pulse {
  0% {
    opacity: 0.7;
    transform: scale(1);
  }

  100% {
    opacity: 0;
    transform: scale(2.6);
  }
}

@media (prefers-reduced-motion: reduce) {
  .jq-plate__pulse::after {
    animation: none;
  }
}
</style>
