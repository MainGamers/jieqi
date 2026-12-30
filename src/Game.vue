<template>
  <PlayStageFrame slug="jieqi" :exit-guard="exitGuard">
    <template #info>
      <section class="jq-info-block">
        <h3 class="jq-info-title">{{ $t('jieqi.sections.modes') }}</h3>
        <p class="jq-info-text">{{ activeModeRule }}</p>
      </section>
      <section class="jq-info-block">
        <h3 class="jq-info-title">{{ $t('jieqi.sections.rules') }}</h3>
        <ol class="pg-rules-list list-decimal">
          <li v-for="rule in baseRules" :key="rule">{{ rule }}</li>
        </ol>
        <a v-if="soundCreditsUrl" :href="soundCreditsUrl" target="_blank" rel="noopener noreferrer"
          class="jq-credit">{{ $t('jieqi.soundCredit') }}</a>
      </section>
    </template>

        <PlayGameMultiplayerLobby ref="lobbyRef" variant="overlay" play-game-slug="jieqi" :max-players="2"
          :min-players="2" :match-started="matchStarted" @start="onHostStartGame" @room-ready="onRoomReady"
          @leave="onLobbyLeave" @state-change="onLobbyStateChange">
          <template #settings>
            <PlayGameModePicker :label="$t('jieqi.sections.modes')" :options="gameModePickerOptions"
              :model-value="gameMode" :disabled="!canChangeGameMode" :hint="selectedModeHint"
              @update:model-value="setGameMode" />
            <PlayGameModePicker class="mt-3" :label="$t('playGames.firstMove.label')" :options="firstMoveOptions"
              :model-value="firstMove" :disabled="!canChangeGameMode" :hint="firstMoveHint"
              @update:model-value="selectFirstMove" />
          </template>
        </PlayGameMultiplayerLobby>

        <PlayGameStatusBar :online="lobbyState.isInRoom && matchStarted">
          <PlayGameStatusChip>
            {{ activeModeLabel }}
          </PlayGameStatusChip>
          <PlayGameStatusChip v-if="matchStarted && turnStatusLabel"
            :variant="isMyTurn && !winner ? 'accent' : 'default'"
            :class="!(isMyTurn && !winner) ? currentSideClass : undefined">
            {{ turnStatusLabel }}
          </PlayGameStatusChip>
          <PlayGameStatusChip v-if="matchStarted" variant="muted" :title="$t('jieqi.revealedCountTitle')">
            {{ $t('jieqi.revealedCount', { revealed: revealedHiddenCount, total: hiddenPieceTotal }) }}
          </PlayGameStatusChip>
          <PlayGameStatusChip v-if="undoNotice" variant="accent" role="status">
            {{ undoNotice }}
          </PlayGameStatusChip>
          <template #online>
            <PlayGameOnlineBadge @leave="handleLeaveAction" />
          </template>
        </PlayGameStatusBar>

        <p v-if="sessionNotice"
          class="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-100"
          role="status">
          {{ sessionNotice }}
        </p>

        <div class="jq-table" :style="tableStyle">
          <div class="jq-table__layout">
            <JieqiPlayerPlate v-bind="topPlate" class="jq-table__top" />

            <div class="jq-table__board">
              <div class="jq-board" :class="{ 'is-ended': winner }">
                <div ref="surfaceRef" class="jq-board__surface"
                  :class="{ 'is-interactive': canInteract, 'is-dragging': drag.active }"
                  :style="{ cursor: boardCursor }" :aria-label="$t('jieqi.boardAriaLabel')"
                  :aria-hidden="Boolean(winner)" @pointerdown="onBoardPointerDown" @pointermove="onBoardPointerMove"
                  @pointerup="onBoardPointerUp" @pointercancel="resetDrag" @pointerleave="onBoardPointerLeave">
                  <JieqiBoardLines :river-left="riverGlyphs[0]" :river-right="riverGlyphs[1]" />

                  <svg class="jq-board__marks" viewBox="0 0 900 1000" preserveAspectRatio="none" aria-hidden="true"
                    focusable="false">
                    <g v-if="lastMoveMarks" :key="lastMoveKey" class="jq-mark-last">
                      <circle class="jq-mark-last__from" :cx="lastMoveMarks.from.cx" :cy="lastMoveMarks.from.cy"
                        r="17"></circle>
                      <path :d="bracketPath(lastMoveMarks.to, 49, 15)"></path>
                    </g>
                    <template v-for="hint in moveHints" :key="hint.key">
                      <path v-if="hint.capture" class="jq-hint-capture" :d="bracketPath(hint, 50, 17)"></path>
                      <circle v-else class="jq-hint-dot" :cx="hint.cx" :cy="hint.cy" r="12"></circle>
                    </template>
                  </svg>

                  <TransitionGroup tag="div" name="jq-piece" class="jq-board__pieces">
                    <div v-for="view in pieceViews" :key="view.id" class="jq-piece" :class="view.classes"
                      :style="view.style" :title="view.title" role="img" :aria-label="view.title">
                      <div class="jq-piece__body">
                        <div class="jq-piece__flip" :class="{ 'is-face-down': !view.revealed }">
                          <div class="jq-piece__face jq-piece__face--front">
                            <span class="jq-piece__glyph">{{ view.glyph }}</span>
                          </div>
                          <div class="jq-piece__face jq-piece__face--back">
                            <span class="jq-piece__emblem"></span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TransitionGroup>

                  <Transition name="jq-banner">
                    <div v-if="checkBannerVisible" class="jq-banner" role="status">
                      <span>{{ $t('jieqi.effects.check') }}</span>
                    </div>
                  </Transition>
                </div>

                <PlayGameEndOverlay v-if="winner" title-id="jieqi-winner-title" :title="endTitle"
                  :subtitle="endSubtitle" :title-class="endTitleClass">
                  <PlayGameModePicker :label="$t('jieqi.sections.modes')" :options="gameModePickerOptions"
                    :model-value="gameMode" :disabled="!canChangeGameMode" :hint="selectedModeHint"
                    @update:model-value="setGameMode" />
                  <PlayGameModePicker :label="$t('playGames.firstMove.label')" :options="firstMoveOptions"
                    :model-value="firstMove" :disabled="!canChangeGameMode" :hint="firstMoveHint"
                    @update:model-value="selectFirstMove" />
                  <button v-if="isHost" type="button" class="pg-end-replay mt-0.5" @click="handlePlayAgain">
                    {{ $t('jieqi.playAgain') }}
                  </button>
                  <p v-else class="text-xs text-[rgb(var(--mgs-text-muted))]">{{ $t('jieqi.hostRematchHint') }}</p>
                </PlayGameEndOverlay>
              </div>
            </div>

            <JieqiPlayerPlate v-bind="bottomPlate" class="jq-table__bottom" />

            <div class="jq-toolbar jq-table__tools">
              <button type="button" class="jq-toolbar__btn" :aria-pressed="soundEnabled ? 'true' : 'false'"
                :title="soundEnabled ? $t('jieqi.sound.disable') : $t('jieqi.sound.enable')" @click="toggleSound">
                <SpeakerWaveIcon v-if="soundEnabled" class="h-4 w-4" aria-hidden="true" />
                <SpeakerXMarkIcon v-else class="h-4 w-4" aria-hidden="true" />
                <span>{{ $t('jieqi.sound.label') }}</span>
              </button>
              <button v-if="canSurrender" type="button" class="jq-toolbar__btn" :class="{ 'is-blocked': undoBlocked }"
                :disabled="!undoReady" :aria-disabled="undoBlocked ? 'true' : undefined" :title="undoTitle"
                @click="handleUndo">
                <ArrowUturnLeftIcon class="h-4 w-4" aria-hidden="true"></ArrowUturnLeftIcon>
                <span>{{ $t('playGames.undo.label') }}</span>
              </button>
              <PlayGameSurrenderButton v-if="canSurrender" :label="$t('jieqi.surrender')" @click="handleSurrender" />
            </div>
          </div>
        </div>
    <template #record>
      <TransitionGroup tag="ol" name="jq-record" class="jq-record">
            <li v-for="entry in moveLog" :key="entry.id" class="jq-record__item">
              <div v-if="entry.move" class="jq-notation" :aria-label="moveRecordLabel(entry)">
                <span class="jq-memory" :class="pieceMemoryClass(entry.move.mover, 'cover')"
                  :title="pieceMemoryTitle(entry.move.mover)">
                  <span class="jq-memory__main">{{ memoryGlyph(entry.move.mover, 'cover') }}</span>
                </span>
                <span v-if="entry.move.mover.hidden" class="jq-notation__reveal">
                  <span class="jq-notation__note">{{ $t('jieqi.capture.revealAs') }}</span>
                  <span class="jq-memory" :class="pieceMemoryClass(entry.move.mover, 'actual')"
                    :title="pieceActualTitle(entry.move.mover)">
                    <span class="jq-memory__main">{{ memoryGlyph(entry.move.mover, 'actual') }}</span>
                  </span>
                </span>
                <span class="jq-notation__path">
                  <span :title="formatPosition(entry.move.from)">{{ formatCoord(entry.move.from) }}</span>
                  <span aria-hidden="true">→</span>
                  <span :title="formatPosition(entry.move.to)">{{ formatCoord(entry.move.to) }}</span>
                </span>
                <template v-if="entry.capture">
                  <span class="jq-notation__action">{{ $t('jieqi.capture.action') }}</span>
                  <span class="jq-memory" :class="pieceMemoryClass(entry.capture.victim, 'cover')"
                    :title="pieceMemoryTitle(entry.capture.victim)">
                    <span class="jq-memory__main">{{ memoryGlyph(entry.capture.victim, 'cover') }}</span>
                  </span>
                  <span v-if="entry.capture.victim.hidden" class="jq-notation__reveal">
                    <span class="jq-notation__note">{{ $t('jieqi.capture.actuallyIs') }}</span>
                    <span class="jq-memory" :class="pieceMemoryClass(entry.capture.victim, 'actual')"
                      :title="pieceActualTitle(entry.capture.victim)">
                      <span class="jq-memory__main">{{ memoryGlyph(entry.capture.victim, 'actual') }}</span>
                    </span>
                  </span>
                </template>
              </div>
              <p v-else class="jq-record__text">{{ entry.text }}</p>
            </li>
      </TransitionGroup>
    </template>
  </PlayStageFrame>
</template>

<script setup lang="ts">
import { useI18n, useConfirm, useRuntimeConfig } from "#imports";
import { ArrowUturnLeftIcon, SpeakerWaveIcon, SpeakerXMarkIcon } from "~/lib/game/outline";
import PlayStageFrame from "~/components/play-games/PlayStageFrame.vue";
import PlayGameStatusBar from "~/components/play-games/PlayGameStatusBar.vue";
import PlayGameStatusChip from "~/components/play-games/PlayGameStatusChip.vue";
import PlayGameEndOverlay from "~/components/play-games/PlayGameEndOverlay.vue";
import PlayGameSurrenderButton from "~/components/play-games/PlayGameSurrenderButton.vue";
import PlayGameMultiplayerLobby from "~/components/play-games/PlayGameMultiplayerLobby.vue";
import PlayGameOnlineBadge from "~/components/play-games/PlayGameOnlineBadge.vue";
import PlayGameModePicker from "~/components/play-games/PlayGameModePicker.vue";
import JieqiBoardLines from "./components/JieqiBoardLines.vue";
import JieqiPlayerPlate from "./components/JieqiPlayerPlate.vue";
import type { PlayGameLobbyStartContext } from "~/composables/usePlayGameLobby";
import { useJieqiSound } from "~/composables/useJieqiSound";
import { usePlayGameUndo } from "~/composables/usePlayGameUndo";
import { usePlayGameFirstMove } from "~/composables/usePlayGameFirstMove";
import { usePlayGamePlayCount } from "~/composables/usePlayGamePlayCount";
import { findPlayGameFirstPlayerId, sortPlayGamePlayerIds } from "~/utils/play-game-first-move";
import {
  buildJieqiPlayerSides,
  type JieqiLastMove,
  type JieqiOnlineAction,
  type JieqiOnlineState,
} from "./utils/jieqi-online";
import {
  buildJieqiAssetUrls,
  getJieqiGlyph,
  getJieqiGrainOffset,
  getJieqiRiverGlyphs,
  loadJieqiGlyphFont,
  type JieqiCapturedChip,
} from "./utils/jieqi-assets";
import { recordPlayGamePlay } from "~/utils/record-play-game-play";
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "~/lib/game/vue";



const { t, tm, locale } = useI18n();
const confirm = useConfirm();
const runtimeConfig = useRuntimeConfig();



type Side = "red" | "black";
type PieceKind = "general" | "advisor" | "elephant" | "horse" | "rook" | "cannon" | "soldier";
type GameMode = "classic" | "chaos";

interface BoardPiece {
  id: string;
  side: Side;
  type: PieceKind;
  coverSide: Side;
  coverType: PieceKind;
  revealed: boolean;
}

interface CapturePieceView {
  hidden: boolean;
  coverSide: Side;
  coverLabel: string;
  actualSide: Side;
  actualLabel: string;
  coverType?: PieceKind;
  actualType?: PieceKind;
}

interface CaptureRecord {
  captureId: number;
  attacker: CapturePieceView;
  victim: CapturePieceView;
}

interface Position {
  row: number;
  col: number;
}

interface SetupPiece {
  row: number;
  col: number;
  side: Side;
  type: PieceKind;
}

interface MoveStep {
  from: Position;
  to: Position;
  mover: CapturePieceView;
}

interface MoveLogEntry {
  id: number;
  /** 开局、终局、认输；走子不再写句子 */
  text?: string;
  move?: MoveStep;
  capture?: CaptureRecord;
}

const assetUrls = buildJieqiAssetUrls(runtimeConfig.public.r2Domain as string | undefined);
const {
  enabled: soundEnabled,
  play: playSound,
  haptic,
  toggle: toggleSound,
  unlock: unlockSound,
} = useJieqiSound(assetUrls?.soundBase ?? null);

const tableStyle: Record<string, string> = assetUrls
  ? {
    "--jq-wood": `url("${assetUrls.boardWood}")`,
    "--jq-rosewood": `url("${assetUrls.frameWood}")`,
  }
  : {};
const soundCreditsUrl = assetUrls ? `${assetUrls.soundBase}/CREDITS.txt` : null;

const riverGlyphs = computed(() => getJieqiRiverGlyphs(locale.value));

const gameModes = computed<Array<{ value: GameMode; label: string; description: string }>>(() => [
  {
    value: "classic",
    label: t("jieqi.modes.classic.label"),
    description: t("jieqi.modes.classic.description"),
  },
  {
    value: "chaos",
    label: t("jieqi.modes.chaos.label"),
    description: t("jieqi.modes.chaos.description"),
  },
]);

const gameModePickerOptions = computed(() =>
  gameModes.value.map((mode) => ({
    value: mode.value,
    label: mode.label,
  })),
);

const baseRules = computed(() => {
  const rules = tm("jieqi.rules.base") as string[];
  return Array.isArray(rules) ? rules : [];
});

function getSideName(side: Side) {
  return t(`jieqi.side.${side}`);
}

function oppositeSide(side: Side): Side {
  return side === "red" ? "black" : "red";
}

const redSetup: SetupPiece[] = [
  { row: 9, col: 0, side: "red", type: "rook" },
  { row: 9, col: 1, side: "red", type: "horse" },
  { row: 9, col: 2, side: "red", type: "elephant" },
  { row: 9, col: 3, side: "red", type: "advisor" },
  { row: 9, col: 4, side: "red", type: "general" },
  { row: 9, col: 5, side: "red", type: "advisor" },
  { row: 9, col: 6, side: "red", type: "elephant" },
  { row: 9, col: 7, side: "red", type: "horse" },
  { row: 9, col: 8, side: "red", type: "rook" },
  { row: 7, col: 1, side: "red", type: "cannon" },
  { row: 7, col: 7, side: "red", type: "cannon" },
  { row: 6, col: 0, side: "red", type: "soldier" },
  { row: 6, col: 2, side: "red", type: "soldier" },
  { row: 6, col: 4, side: "red", type: "soldier" },
  { row: 6, col: 6, side: "red", type: "soldier" },
  { row: 6, col: 8, side: "red", type: "soldier" },
];

const blackSetup: SetupPiece[] = [
  { row: 0, col: 0, side: "black", type: "rook" },
  { row: 0, col: 1, side: "black", type: "horse" },
  { row: 0, col: 2, side: "black", type: "elephant" },
  { row: 0, col: 3, side: "black", type: "advisor" },
  { row: 0, col: 4, side: "black", type: "general" },
  { row: 0, col: 5, side: "black", type: "advisor" },
  { row: 0, col: 6, side: "black", type: "elephant" },
  { row: 0, col: 7, side: "black", type: "horse" },
  { row: 0, col: 8, side: "black", type: "rook" },
  { row: 2, col: 1, side: "black", type: "cannon" },
  { row: 2, col: 7, side: "black", type: "cannon" },
  { row: 3, col: 0, side: "black", type: "soldier" },
  { row: 3, col: 2, side: "black", type: "soldier" },
  { row: 3, col: 4, side: "black", type: "soldier" },
  { row: 3, col: 6, side: "black", type: "soldier" },
  { row: 3, col: 8, side: "black", type: "soldier" },
];

const allSetup = [...blackSetup, ...redSetup];
/** 开局可揭开的暗子总数（双方各 16，不含帅、将） */
const hiddenPieceTotal = 30;
const gameMode = ref<GameMode>("classic");
const matchStarted = ref(false);
const lobbyRef = ref<InstanceType<typeof PlayGameMultiplayerLobby> | null>(null);
const lobbyState = ref({
  isInRoom: false,
  isHost: false,
  playerCount: 0,
  maxPlayers: 2,
  canStart: false,
  waitingForPlayers: false,
});
const lobbyContext = ref<PlayGameLobbyStartContext | null>(null);
const sessionNotice = ref<string | null>(null);
const multiplayerHandlersReady = ref(false);
const mySide = ref<Side | null>(null);
const playerSidesMap = ref<Record<string, Side>>({});
const {
  firstMove,
  pickerOptions: firstMoveOptions,
  hint: firstMoveHint,
  select: selectFirstMove,
  attach: attachFirstMove,
  drawPlayerOrder: drawFirstMoveOrder,
  presetSwap: presetFirstMoveSwap,
  reset: resetFirstMove,
} = usePlayGameFirstMove({ firstSideName: () => getSideName("red") });
const board = ref(createInitialBoard(gameMode.value));
const currentSide = ref<Side>("red");
const selected = ref<Position | null>(null);
const winner = ref<Side | null>(null);
const capturedBy = reactive<Record<Side, CaptureRecord[]>>({
  red: [],
  black: [],
});
const moveLog = ref<MoveLogEntry[]>([]);
const moveIndex = ref(1);
const captureIndex = ref(0);
/** 累计已揭开身份的暗子数（走动或吃掉时揭开，含已离盘的被吃暗子） */
const revealedHiddenCount = ref(0);
const lastMove = ref<JieqiLastMove | null>(null);
/** 恢复已有局面时置位，跳过落子 / 开局 / 胜负音效 */
let suppressEffects = false;

const undo = usePlayGameUndo<JieqiOnlineState>();
const undoNotice = undo.notice;
/** 悔棋后滑回原位的那颗；置位期间上一手（对方那步）不重播跳动 */
const recalledPieceId = ref<string | null>(null);

moveLog.value = [{ id: 1, text: t("jieqi.log.opening") }];

const currentSideLabel = computed(() => getSideName(currentSide.value));
const isHost = computed(() => lobbyState.value.isHost);
const canChangeGameMode = computed(() => {
  if (!isHost.value) {
    return false;
  }
  return !matchStarted.value || Boolean(winner.value);
});
const isMyTurn = computed(
  () => !matchStarted.value || (mySide.value !== null && currentSide.value === mySide.value),
);

const turnStatusLabel = computed(() => {
  if (!matchStarted.value || winner.value) return "";
  if (isMyTurn.value) return t("jieqi.status.myTurn");
  return t("jieqi.status.theirTurn", { side: currentSideLabel.value });
});

const currentSideClass = computed(() =>
  currentSide.value === "red"
    ? "border-red-200 bg-red-50 text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300"
    : "border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-500 dark:bg-slate-700 dark:text-white"
);

const endTitle = computed(() => {
  if (!winner.value) return "";
  if (mySide.value) {
    return winner.value === mySide.value ? t("jieqi.result.win") : t("jieqi.result.lose");
  }
  return t("jieqi.winner", { side: getSideName(winner.value) });
});

const endSubtitle = computed(() => {
  if (!winner.value) return "";
  if (mySide.value) {
    return `${t("jieqi.winner", { side: getSideName(winner.value) })} · ${t("jieqi.gameOver")}`;
  }
  return t("jieqi.gameOver");
});

const endTitleClass = computed(() => {
  if (mySide.value) {
    return winner.value === mySide.value ? "jq-end-title jq-end-title--win" : "jq-end-title jq-end-title--lose";
  }
  return winner.value === "red" ? "text-red-700 dark:text-red-400" : "text-slate-900 dark:text-slate-50";
});

const canSurrender = computed(
  () => matchStarted.value && Boolean(mySide.value) && !winner.value,
);

const undoReady = computed(
  () =>
    canSurrender.value
    && currentSide.value !== mySide.value
    && undo.isAvailable(moveIndex.value),
);

/** 翻开过暗子（走动暗子或吃掉暗子）的一步不能悔，否则可以先走一步看底牌再撤回 */
const undoBlocked = computed(() => undoReady.value && Boolean(lastMove.value?.revealed));

const undoTitle = computed(() => {
  if (undoBlocked.value) return t("playGames.undo.revealBlocked");
  return undoReady.value ? t("playGames.undo.title") : t("playGames.undo.unavailable");
});

const activeModeRule = computed(() =>
  gameMode.value === "chaos"
    ? t("jieqi.modeRules.chaos")
    : t("jieqi.modeRules.classic")
);

const activeModeLabel = computed(() => {
  const match = gameModes.value.find((mode) => mode.value === gameMode.value);
  return match?.label ?? t("jieqi.modes.classic.label");
});

const selectedModeHint = computed(() => {
  const match = gameModes.value.find((mode) => mode.value === gameMode.value);
  return match?.description ?? "";
});

const selectedPiece = computed(() => {
  if (!selected.value) {
    return null;
  }

  return board.value[selected.value.row]?.[selected.value.col] ?? null;
});

const legalMoves = computed(() => {
  if (!selected.value || !selectedPiece.value || !canSelectPiece(selectedPiece.value) || winner.value) {
    return [];
  }

  return getLegalMoves(selected.value.row, selected.value.col);
});

function registerHiddenReveal(piece: BoardPiece) {
  if (piece.type === "general") {
    return;
  }

  revealedHiddenCount.value += 1;
}

function createInitialBoard(mode: GameMode): (BoardPiece | null)[][] {
  const nextBoard = Array.from({ length: 10 }, () => Array<BoardPiece | null>(9).fill(null));

  if (mode === "classic") {
    placeClassicSide(nextBoard, redSetup);
    placeClassicSide(nextBoard, blackSetup);
    return nextBoard;
  }

  placeChaosPieces(nextBoard);
  return nextBoard;
}

function placeClassicSide(nextBoard: (BoardPiece | null)[][], setup: SetupPiece[]) {
  const hiddenTypes = shuffle(setup.filter((piece) => piece.type !== "general").map((piece) => piece.type));
  let hiddenIndex = 0;

  setup.forEach((setupPiece) => {
    const isGeneral = setupPiece.type === "general";
    const type = isGeneral ? "general" : hiddenTypes[hiddenIndex++];

    nextBoard[setupPiece.row]![setupPiece.col] = {
      id: `${setupPiece.side}-${setupPiece.row}-${setupPiece.col}-${type}`,
      side: setupPiece.side,
      type: type!,
      coverSide: setupPiece.side,
      coverType: setupPiece.type,
      revealed: isGeneral,
    };
  });
}

function placeChaosPieces(nextBoard: (BoardPiece | null)[][]) {
  const hiddenPositions = allSetup.filter((piece) => piece.type !== "general");
  const hiddenPieces = shuffle(
    allSetup
      .filter((piece) => piece.type !== "general")
      .map((piece) => ({ side: piece.side, type: piece.type }))
  );
  let hiddenIndex = 0;

  allSetup.forEach((setupPiece) => {
    if (setupPiece.type === "general") {
      nextBoard[setupPiece.row]![setupPiece.col] = {
        id: `${setupPiece.side}-general`,
        side: setupPiece.side,
        type: "general",
        coverSide: setupPiece.side,
        coverType: "general",
        revealed: true,
      };
    }
  });

  hiddenPositions.forEach((position) => {
    const piece = hiddenPieces[hiddenIndex++];
    if (!piece) return;
    nextBoard[position.row]![position.col] = {
      id: `${position.side}-${position.row}-${position.col}-${piece.side}-${piece.type}`,
      side: piece.side,
      type: piece.type,
      coverSide: position.side,
      coverType: position.type,
      revealed: false,
    };
  });
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index]!, result[randomIndex]!] = [result[randomIndex]!, result[index]!];
  }
  return result;
}

function setGameMode(mode: string) {
  const next = mode as GameMode;
  if (gameMode.value === next || !canChangeGameMode.value) {
    return;
  }

  gameMode.value = next;
  if (!winner.value) {
    resetGame();
  }
}

function serializeOnlineState(): JieqiOnlineState {
  return {
    phase: "playing",
    gameMode: gameMode.value,
    board: JSON.parse(JSON.stringify(board.value)),
    currentSide: currentSide.value,
    winner: winner.value,
    capturedBy: JSON.parse(JSON.stringify(capturedBy)),
    moveLog: [...moveLog.value],
    moveIndex: moveIndex.value,
    captureIndex: captureIndex.value,
    revealedHiddenCount: revealedHiddenCount.value,
    playerSides: { ...playerSidesMap.value },
    lastMove: lastMove.value ? JSON.parse(JSON.stringify(lastMove.value)) : null,
  };
}

function applyOnlineState(state: JieqiOnlineState) {
  gameMode.value = state.gameMode;
  board.value = state.board;
  currentSide.value = state.currentSide;
  winner.value = state.winner;
  capturedBy.red = state.capturedBy.red ?? [];
  capturedBy.black = state.capturedBy.black ?? [];
  moveLog.value = state.moveLog;
  moveIndex.value = state.moveIndex;
  captureIndex.value = state.captureIndex;
  revealedHiddenCount.value = state.revealedHiddenCount;
  playerSidesMap.value = state.playerSides ?? {};
  lastMove.value = state.lastMove ?? null;
  selected.value = null;
  recalledPieceId.value = null;
  resetDrag();
  const selfId = lobbyContext.value?.playerId;
  if (selfId && playerSidesMap.value[selfId]) {
    mySide.value = playerSidesMap.value[selfId];
  }
}

function broadcastOnlineState(kind: Exclude<JieqiOnlineAction["kind"], "undo">) {
  if (!lobbyContext.value?.mp) return;
  lobbyContext.value.mp.sendAction({ kind, state: serializeOnlineState() });
}

function applyPlayingState(state: JieqiOnlineState) {
  applyOnlineState(state);
  matchStarted.value = true;
  sessionNotice.value = null;
}

/** orderedIds 为 [先手, 后手]；缺省按加入顺序，仅用于开局前的占位 */
function bindPlayerSides(
  ctx: PlayGameLobbyStartContext,
  orderedIds: string[] = sortPlayGamePlayerIds(ctx.players),
) {
  playerSidesMap.value = buildJieqiPlayerSides(orderedIds);
  mySide.value = playerSidesMap.value[ctx.playerId] ?? null;
}

function applyExistingRoomState(ctx: PlayGameLobbyStartContext) {
  const existing = ctx.mp.roomState.value as JieqiOnlineState | null;
  if (existing?.phase === "playing") {
    // 断线重连 / 中途进入时直接恢复局面，不重放落子音效
    suppressEffects = true;
    applyPlayingState(existing);
    void nextTick(() => {
      suppressEffects = false;
    });
  }
}

function ensureMultiplayerHandlers(ctx: PlayGameLobbyStartContext) {
  lobbyContext.value = ctx;
  attachFirstMove(ctx.mp);
  bindPlayerSides(ctx);
  applyExistingRoomState(ctx);

  if (multiplayerHandlersReady.value) {
    return;
  }
  multiplayerHandlersReady.value = true;

  ctx.mp.onState((raw: unknown) => {
    const state = raw as JieqiOnlineState;
    if (state?.phase === "playing") {
      undo.clear();
      applyPlayingState(state);
    }
  });

  ctx.mp.onAction((payload: unknown) => {
    const action = payload as JieqiOnlineAction;
    if (action?.kind === "undo") {
      applyRemoteUndo(action);
      return;
    }
    if (action?.kind === "move" || action?.kind === "surrender" || action?.kind === "rematch") {
      const undoRejected = undo.clear() && action.kind === "move" && currentSide.value === mySide.value;
      applyOnlineState(action.state);
      matchStarted.value = true;
      sessionNotice.value = null;
      if (undoRejected) undo.flash(t("playGames.undo.rejected"));
    }
  });

  ctx.mp.onPlayersChange((players: any[]) => {
    if (!lobbyContext.value) return;

    if (players.length === 0) {
      if (ctx.mp.connectionState.value === "reconnecting") return;
      handleSessionEnded(t("jieqi.multiplayer.connectionLost"));
      return;
    }

    // 对局中阵营以局面里的 playerSides 为准，按加入顺序重绑会冲掉交换后的先后手
    if (!matchStarted.value) {
      bindPlayerSides({ ...lobbyContext.value, players });
      return;
    }

    const others = players.filter((player: any) => player.id !== lobbyContext.value?.playerId);
    if (others.length === 0) {
      handleSessionEnded(t("jieqi.multiplayer.opponentLeft"));
    }
  });

  watch(
    () => ctx.mp.connectionState.value,
    (state) => {
      if (!matchStarted.value) return;
      if (state === "reconnecting") {
        sessionNotice.value = t("jieqi.multiplayer.reconnecting");
        return;
      }
      if (state === "connected") {
        if (sessionNotice.value === t("jieqi.multiplayer.reconnecting")) {
          sessionNotice.value = null;
        }
        return;
      }
      if (state === "disconnected") {
        handleSessionEnded(t("jieqi.multiplayer.connectionLost"));
      }
    },
  );
}

function handleSessionEnded(message: string) {
  sessionNotice.value = message;
  matchStarted.value = false;
  winner.value = null;
  selected.value = null;
  resetFirstMove();
  resetGame();
}

function onRoomReady(ctx: PlayGameLobbyStartContext) {
  ensureMultiplayerHandlers(ctx);
}

function onHostStartGame(ctx: PlayGameLobbyStartContext) {
  if (!ctx.isHost) return;

  ensureMultiplayerHandlers(ctx);
  resetGame();
  bindPlayerSides(ctx, drawFirstMoveOrder());
  ctx.mp.syncState(serializeOnlineState());
  matchStarted.value = true;
  sessionNotice.value = null;
  void recordPlayGamePlay("jieqi");
}

function onLobbyStateChange(state: typeof lobbyState.value) {
  lobbyState.value = state;
}

function onLobbyLeave() {
  matchStarted.value = false;
  lobbyContext.value = null;
  sessionNotice.value = null;
  mySide.value = null;
  playerSidesMap.value = {};
  resetFirstMove();
  resetGame();
}

function handleLeaveAction() {
  if (matchStarted.value) {
    leaveMatch();
    return;
  }
  lobbyRef.value?.leave();
}

function leaveMatch() {
  lobbyContext.value?.mp.leaveRoom();
  onLobbyLeave();
}

async function exitGuard() {
  if (matchStarted.value && !winner.value) {
    const confirmed = await confirm.show({
      title: t("playGames.stage.exitConfirmTitle"),
      message: t("playGames.stage.exitConfirmMessage"),
      confirmText: t("playGames.stage.exit"),
      cancelText: t("common.cancel"),
      type: "danger",
    });
    if (!confirmed) return false;
  }
  if (matchStarted.value) {
    leaveMatch();
  } else if (lobbyState.value.isInRoom) {
    lobbyRef.value?.leave();
  }
  return true;
}

async function handleSurrender() {
  if (!canSurrender.value || !mySide.value) return;

  const confirmed = await confirm.show({
    title: t("jieqi.surrenderConfirmTitle"),
    message: t("jieqi.surrenderConfirmMessage"),
    confirmText: t("jieqi.surrender"),
    cancelText: t("common.cancel"),
    type: "danger",
  });
  if (!confirmed) return;

  undo.clear();
  const loser = mySide.value;
  const winnerSide: Side = loser === "red" ? "black" : "red";
  winner.value = winnerSide;
  selected.value = null;
  moveIndex.value += 1;
  moveLog.value = [
    {
      id: moveIndex.value,
      text: t("jieqi.log.surrender", {
        side: getSideName(loser),
        winner: getSideName(winnerSide),
      }),
    },
    ...moveLog.value,
  ].slice(0, 8);
  broadcastOnlineState("surrender");
}

/** 棋子 id 不变，套回快照后 CSS 过渡会让它沿原路滑回，被吃的子由 TransitionGroup 重新入场 */
function restoreUndoneState(state: JieqiOnlineState) {
  const to = lastMove.value?.to;
  const movedPieceId = to ? board.value[to.row]?.[to.col]?.id ?? null : null;
  suppressEffects = true;
  applyOnlineState(state);
  recalledPieceId.value = movedPieceId;
  void nextTick(() => {
    suppressEffects = false;
  });
  playSound("move", { variation: 0.05 });
  haptic(8);
}

function handleUndo() {
  unlockSound();
  if (undoBlocked.value) {
    playSound("invalid");
    undo.flash(t("playGames.undo.revealBlocked"));
    return;
  }
  if (!undoReady.value) return;
  const taken = undo.take();
  if (!taken) return;

  restoreUndoneState(taken.state);
  lobbyContext.value?.mp.sendAction({
    kind: "undo",
    undoOf: taken.undoOf,
    state: serializeOnlineState(),
  } satisfies JieqiOnlineAction);
  undo.flash(t("playGames.undo.selfNotice"));
}

function applyRemoteUndo(action: Extract<JieqiOnlineAction, { kind: "undo" }>) {
  if (!undo.accepts(action, moveIndex.value, Boolean(winner.value))) return;
  undo.clear();
  restoreUndoneState(action.state);
  undo.flash(t("playGames.undo.opponentNotice"));
}

function handlePlayAgain() {
  if (!isHost.value || !lobbyContext.value) return;
  resetGame();
  bindPlayerSides(lobbyContext.value, drawFirstMoveOrder());
  lobbyContext.value.mp.syncState(serializeOnlineState());
  void recordPlayGamePlay("jieqi");
}

function resetGame() {
  board.value = createInitialBoard(gameMode.value);
  currentSide.value = "red";
  selected.value = null;
  winner.value = null;
  capturedBy.red = [];
  capturedBy.black = [];
  moveIndex.value = 1;
  captureIndex.value = 0;
  revealedHiddenCount.value = 0;
  lastMove.value = null;
  recalledPieceId.value = null;
  undo.clear();
  resetDrag();
  moveLog.value = [{ id: 1, text: t("jieqi.log.opening") }];
}

/** 行棋/吃子判定：明子看真实阵营，暗子看阵位所属阵营 */
function piecePlaySide(piece: BoardPiece): Side {
  return piece.revealed ? piece.side : piece.coverSide;
}

function canSelectPiece(piece: BoardPiece) {
  if (matchStarted.value && mySide.value && currentSide.value !== mySide.value) {
    return false;
  }
  return piecePlaySide(piece) === currentSide.value;
}

function moveSelectedPiece(row: number, col: number) {
  if (!selected.value) {
    return;
  }

  const from = selected.value;
  const nextBoard = board.value.map((line) => [...line]);
  const piece = nextBoard[from.row]?.[from.col];
  const captured = nextBoard[row]?.[col];

  if (!piece) {
    return;
  }

  // 下面会直接改棋子对象的 revealed，快照必须在此之前深拷贝
  const before = serializeOnlineState();
  recalledPieceId.value = null;

  const movedAs = piece.revealed ? piece.type : piece.coverType;
  const wasHidden = !piece.revealed;
  const capturedWasHidden = Boolean(captured && !captured.revealed);

  if (wasHidden) {
    registerHiddenReveal(piece);
  }

  if (captured && capturedWasHidden) {
    registerHiddenReveal(captured);
  }

  const moverView = formatCapturePieceView(piece, wasHidden, movedAs);
  let captureRecord: CaptureRecord | null = null;
  if (captured) {
    captureIndex.value += 1;
    captureRecord = {
      captureId: captureIndex.value,
      attacker: moverView,
      victim: formatCapturePieceView(captured),
    };
  }

  nextBoard[from.row]![from.col] = null;
  nextBoard[row]![col] = piece;
  piece.revealed = true;
  if (captured) {
    captured.revealed = true;
  }
  board.value = nextBoard;

  if (captureRecord) {
    addCaptureRecord(currentSide.value, captureRecord);
  }

  moveIndex.value += 1;
  moveLog.value = [
    {
      id: moveIndex.value,
      move: {
        from: { row: from.row, col: from.col },
        to: { row, col },
        mover: moverView,
      },
      capture: captureRecord ?? undefined,
    },
    ...moveLog.value,
  ].slice(0, 8);
  lastMove.value = {
    seq: moveIndex.value,
    from: { row: from.row, col: from.col },
    to: { row, col },
    captured: Boolean(captured),
    revealed: wasHidden || capturedWasHidden,
  };

  if (captured?.type === "general") {
    undo.clear();
    winner.value = currentSide.value;
    selected.value = null;
    moveIndex.value += 1;
    moveLog.value = [
      {
        id: moveIndex.value,
        text: t("jieqi.log.gameEnd", { side: getSideName(winner.value!) }),
      },
      ...moveLog.value,
    ].slice(0, 8);
    broadcastOnlineState("move");
    return;
  }

  undo.record(before, moveIndex.value);
  currentSide.value = currentSide.value === "red" ? "black" : "red";
  selected.value = null;
  broadcastOnlineState("move");
}

function addCaptureRecord(side: Side, record: CaptureRecord) {
  capturedBy[side].unshift(record);
}

function formatCapturePieceView(piece: BoardPiece, wasHidden = !piece.revealed, movedAs = piece.coverType): CapturePieceView {
  return {
    hidden: wasHidden,
    coverSide: piece.coverSide,
    coverLabel: getKindLabel(piece.coverSide, movedAs),
    actualSide: piece.side,
    actualLabel: getPieceLabel(piece),
    coverType: movedAs,
    actualType: piece.type,
  };
}

function pieceMemoryClass(piece: CapturePieceView, variant: "cover" | "actual") {
  const side = variant === "actual" || !piece.hidden ? piece.actualSide : piece.coverSide;
  const hidden = variant === "cover" && piece.hidden;

  return {
    "jq-memory--hidden": hidden,
    "jq-memory--hidden-red": hidden && side === "red",
    "jq-memory--hidden-black": hidden && side === "black",
    "jq-memory--red": !hidden && side === "red",
    "jq-memory--black": !hidden && side === "black",
  };
}

/** 暗子记谱用阵位棋子（暗马就是一枚暗色的马），明子用揭开后的真身 */
function memoryGlyph(piece: CapturePieceView, variant: "cover" | "actual") {
  if (variant === "cover" && piece.hidden) {
    return piece.coverType
      ? getJieqiGlyph(piece.coverSide, piece.coverType, locale.value)
      : piece.coverLabel;
  }

  return piece.actualType
    ? getJieqiGlyph(piece.actualSide, piece.actualType, locale.value)
    : piece.actualLabel;
}

function formatCoord(position: Position) {
  return `${position.col + 1}·${position.row + 1}`;
}

function moveRecordLabel(entry: MoveLogEntry) {
  if (!entry.move) {
    return entry.text ?? "";
  }

  const parts = [
    pieceMemoryTitle(entry.move.mover),
    formatPosition(entry.move.from),
    formatPosition(entry.move.to),
  ];
  if (entry.capture) {
    parts.push(t("jieqi.capture.action"), pieceMemoryTitle(entry.capture.victim));
  }
  return parts.join(" ");
}

function pieceMemoryTitle(piece: CapturePieceView) {
  if (piece.hidden) {
    return t("jieqi.log.memoryTitleHidden", {
      cover: piece.coverLabel,
      side: getSideName(piece.actualSide),
      piece: piece.actualLabel,
    });
  }

  return t("jieqi.log.memoryTitleRevealed", {
    side: getSideName(piece.actualSide),
    piece: piece.actualLabel,
  });
}

function pieceActualTitle(piece: CapturePieceView) {
  return t("jieqi.log.memoryTitleRevealed", {
    side: getSideName(piece.actualSide),
    piece: piece.actualLabel,
  });
}

function formatPosition(position: Position) {
  return t("jieqi.log.position", {
    row: position.row + 1,
    col: position.col + 1,
  });
}

function getLegalMoves(row: number, col: number) {
  const piece = board.value[row]?.[col];
  if (!piece) {
    return [];
  }

  const moves: Position[] = [];
  for (let targetRow = 0; targetRow < 10; targetRow += 1) {
    for (let targetCol = 0; targetCol < 9; targetCol += 1) {
      if (targetRow === row && targetCol === col) {
        continue;
      }

      const target = board.value[targetRow]?.[targetCol];
      if (target && !canCaptureTarget(piece, target)) {
        continue;
      }

      if (isLegalMove(piece, { row, col }, { row: targetRow, col: targetCol }, target ?? null)) {
        moves.push({ row: targetRow, col: targetCol });
      }
    }
  }
  return moves;
}

function canCaptureTarget(mover: BoardPiece, target: BoardPiece) {
  return piecePlaySide(target) !== piecePlaySide(mover);
}

function isLegalMove(piece: BoardPiece, from: Position, to: Position, target: BoardPiece | null) {
  const type = piece.revealed ? piece.type : piece.coverType;
  const movementSide = piece.revealed ? piece.side : piece.coverSide;
  const rowDiff = to.row - from.row;
  const colDiff = to.col - from.col;
  const absRow = Math.abs(rowDiff);
  const absCol = Math.abs(colDiff);

  if (!isInsideBoard(to.row, to.col)) {
    return false;
  }

  switch (type) {
    case "rook":
      return isStraight(rowDiff, colDiff) && countPiecesBetween(from, to) === 0;
    case "cannon":
      return isStraight(rowDiff, colDiff) && countPiecesBetween(from, to) === (target ? 1 : 0);
    case "horse":
      return isHorseMove(from, rowDiff, colDiff);
    case "elephant":
      return absRow === 2 && absCol === 2 && isElephantEyeClear(from, rowDiff, colDiff);
    case "advisor":
      return absRow === 1 && absCol === 1;
    case "general":
      return isGeneralMove(movementSide, from, to, target, rowDiff, colDiff);
    case "soldier":
      return isSoldierMove(movementSide, from, rowDiff, colDiff);
    default:
      return false;
  }
}

function isStraight(rowDiff: number, colDiff: number) {
  return (rowDiff === 0 && colDiff !== 0) || (colDiff === 0 && rowDiff !== 0);
}

function countPiecesBetween(from: Position, to: Position) {
  const rowStep = Math.sign(to.row - from.row);
  const colStep = Math.sign(to.col - from.col);
  let row = from.row + rowStep;
  let col = from.col + colStep;
  let count = 0;

  while (row !== to.row || col !== to.col) {
    if (board.value[row]?.[col]) {
      count += 1;
    }
    row += rowStep;
    col += colStep;
  }

  return count;
}

function isHorseMove(from: Position, rowDiff: number, colDiff: number) {
  const absRow = Math.abs(rowDiff);
  const absCol = Math.abs(colDiff);

  if (!((absRow === 2 && absCol === 1) || (absRow === 1 && absCol === 2))) {
    return false;
  }

  const legRow = absRow === 2 ? from.row + rowDiff / 2 : from.row;
  const legCol = absCol === 2 ? from.col + colDiff / 2 : from.col;
  return !board.value[legRow]?.[legCol];
}

function isElephantEyeClear(from: Position, rowDiff: number, colDiff: number) {
  return !board.value[from.row + rowDiff / 2]?.[from.col + colDiff / 2];
}

function isInPalace(side: Side, row: number, col: number) {
  const inColumn = col >= 3 && col <= 5;
  const inRow = side === "red" ? row >= 7 && row <= 9 : row >= 0 && row <= 2;
  return inColumn && inRow;
}

function isGeneralMove(
  side: Side,
  from: Position,
  to: Position,
  target: BoardPiece | null,
  rowDiff: number,
  colDiff: number
) {
  const normalStep = Math.abs(rowDiff) + Math.abs(colDiff) === 1 && isInPalace(side, to.row, to.col);
  const flyingGeneral = colDiff === 0 && target?.type === "general" && countPiecesBetween(from, to) === 0;
  return normalStep || flyingGeneral;
}

function isSoldierMove(side: Side, from: Position, rowDiff: number, colDiff: number) {
  const forward = side === "red" ? -1 : 1;
  const crossedRiver = side === "red" ? from.row <= 4 : from.row >= 5;
  const forwardMove = rowDiff === forward && colDiff === 0;
  const sideMove = crossedRiver && rowDiff === 0 && Math.abs(colDiff) === 1;
  return forwardMove || sideMove;
}

function isInsideBoard(row: number, col: number) {
  return row >= 0 && row < 10 && col >= 0 && col < 9;
}

function isLegalTarget(row: number, col: number) {
  return legalMoves.value.some((move) => move.row === row && move.col === col);
}

function pieceTitle(piece: BoardPiece) {
  return piece.revealed
    ? t("jieqi.piece.revealedTitle", {
      side: getSideName(piece.side),
      piece: getPieceLabel(piece),
    })
    : t("jieqi.piece.hiddenTitle", {
      side: getSideName(piece.coverSide),
      cover: coverPieceLabel(piece),
    });
}

function coverPieceLabel(piece: BoardPiece) {
  return getKindLabel(piece.coverSide, piece.coverType);
}

function getPieceLabel(piece: Pick<BoardPiece, "side" | "type">) {
  return getKindLabel(piece.side, piece.type);
}

function getKindLabel(side: Side, type: PieceKind) {
  return t(`jieqi.pieces.${side}.${type}`);
}

// ── 表现层：视角、棋子层、标记、拖拽、音效 ─────────────────────────────────

/** 执黑方看到的棋盘旋转 180°，己方永远在下 */
const viewSide = computed<Side>(() => mySide.value ?? "red");
const flipped = computed(() => viewSide.value === "black");

function toDisplay(row: number, col: number) {
  return flipped.value ? { x: 8 - col, y: 9 - row } : { x: col, y: row };
}

function fromDisplay(x: number, y: number): Position {
  return flipped.value ? { row: 9 - y, col: 8 - x } : { row: y, col: x };
}

function samePosition(a: Position | null | undefined, row: number, col: number) {
  return Boolean(a) && a!.row === row && a!.col === col;
}

function findGeneral(side: Side): Position | null {
  for (let row = 0; row < 10; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      const piece = board.value[row]?.[col];
      if (piece?.type === "general" && piece.side === side) return { row, col };
    }
  }
  return null;
}

/** 仅提示用：对方任意棋子按现行走法能吃到己方帅/将 */
function isGeneralThreatened(side: Side) {
  const generalPosition = findGeneral(side);
  if (!generalPosition) return false;
  const general = board.value[generalPosition.row]![generalPosition.col]!;
  for (let row = 0; row < 10; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      const piece = board.value[row]?.[col];
      if (!piece || piecePlaySide(piece) === side) continue;
      if (isLegalMove(piece, { row, col }, generalPosition, general)) return true;
    }
  }
  return false;
}

const checkedSide = computed<Side | null>(() => {
  if (!matchStarted.value || winner.value) return null;
  return isGeneralThreatened(currentSide.value) ? currentSide.value : null;
});

const canInteract = computed(() => matchStarted.value && !winner.value && isMyTurn.value);

const surfaceRef = ref<HTMLElement | null>(null);
const hoverCell = ref<Position | null>(null);
const drag = reactive({
  pointerId: -1,
  from: null as Position | null,
  startX: 0,
  startY: 0,
  dx: 0,
  dy: 0,
  active: false,
  deselectOnRelease: false,
});

const pieceViews = computed(() => {
  const views: Array<{
    id: string;
    revealed: boolean;
    glyph: string;
    title: string;
    classes: Record<string, boolean>;
    style: Record<string, string | number>;
  }> = [];
  let index = 0;
  board.value.forEach((line, row) => {
    line.forEach((piece, col) => {
      if (!piece) return;
      const { x, y } = toDisplay(row, col);
      const grain = getJieqiGrainOffset(piece.id);
      const isSelected = samePosition(selected.value, row, col);
      const isDragging = drag.active && samePosition(drag.from, row, col);
      const playSide = piecePlaySide(piece);
      const style: Record<string, string | number> = {
        "--x": x,
        "--y": y,
        "--i": index,
        "--gx": grain.x,
        "--gy": grain.y,
      };
      if (isDragging) {
        style["--dx"] = `${drag.dx}px`;
        style["--dy"] = `${drag.dy}px`;
      }
      views.push({
        id: piece.id,
        revealed: piece.revealed,
        glyph: piece.revealed ? getJieqiGlyph(piece.side, piece.type, locale.value) : "",
        title: pieceTitle(piece),
        style,
        classes: {
          "jq-piece--red": piece.revealed && piece.side === "red",
          "jq-piece--black": piece.revealed && piece.side === "black",
          "jq-piece--cover-red": !piece.revealed && playSide === "red",
          "jq-piece--cover-black": !piece.revealed && playSide === "black",
          "is-selected": isSelected,
          "is-dragging": isDragging,
          "is-hover": !isSelected && canInteract.value && samePosition(hoverCell.value, row, col) && canSelectPiece(piece),
          "is-capturable": isLegalTarget(row, col),
          "is-checked": piece.type === "general" && piece.side === checkedSide.value,
          "is-last-moved": !recalledPieceId.value && samePosition(lastMove.value?.to, row, col),
          "is-recalled": piece.id === recalledPieceId.value,
        },
      });
      index += 1;
    });
  });
  // DOM 顺序必须固定：按棋盘扫描顺序渲染时，走子会让 Vue 挪动节点，被挪动的节点不触发 CSS 过渡
  return views.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
});

function toSvgPoint(position: Position) {
  const { x, y } = toDisplay(position.row, position.col);
  return { cx: 50 + x * 100, cy: 50 + y * 100 };
}

const moveHints = computed(() =>
  legalMoves.value.map((move) => ({
    key: `${move.row}-${move.col}`,
    capture: Boolean(board.value[move.row]?.[move.col]),
    ...toSvgPoint(move),
  })),
);

const lastMoveKey = computed(() => {
  const move = lastMove.value;
  return move ? `${move.seq}:${move.from.row}${move.from.col}:${move.to.row}${move.to.col}` : "";
});

const lastMoveMarks = computed(() =>
  lastMove.value ? { from: toSvgPoint(lastMove.value.from), to: toSvgPoint(lastMove.value.to) } : null,
);

function bracketPath(point: { cx: number; cy: number }, half: number, length: number) {
  return [-1, 1]
    .flatMap((dx) => [-1, 1].map((dy) => [dx, dy] as const))
    .map(([dx, dy]) => {
      const x = point.cx + dx * half;
      const y = point.cy + dy * half;
      return `M${x} ${y - dy * length}L${x} ${y}L${x - dx * length} ${y}`;
    })
    .join("");
}

function capturedChips(side: Side): JieqiCapturedChip[] {
  return [...capturedBy[side]].reverse().map((record) => ({
    key: `capture-${record.captureId}`,
    glyph: record.victim.actualType
      ? getJieqiGlyph(record.victim.actualSide, record.victim.actualType, locale.value)
      : record.victim.actualLabel.slice(0, 1),
    side: record.victim.actualSide,
  }));
}

function plateProps(side: Side) {
  return {
    side,
    sideName: getSideName(side),
    sealGlyph: getJieqiGlyph(side, "general", locale.value),
    isMe: mySide.value === side,
    active: matchStarted.value && !winner.value && currentSide.value === side,
    youLabel: t("jieqi.player.you"),
    toMoveLabel: t("jieqi.player.toMove"),
    capturedLabel: t("jieqi.capture.capturesBy", { side: getSideName(side) }),
    captured: capturedChips(side),
  };
}

const topPlate = computed(() => plateProps(oppositeSide(viewSide.value)));
const bottomPlate = computed(() => plateProps(viewSide.value));

const boardCursor = computed(() => {
  if (!canInteract.value) return "default";
  if (drag.active) return "grabbing";
  const cell = hoverCell.value;
  if (!cell) return "default";
  if (selected.value && isLegalTarget(cell.row, cell.col)) return "pointer";
  const piece = board.value[cell.row]?.[cell.col];
  return piece && canSelectPiece(piece) ? "grab" : "default";
});

function cellFromPointer(event: PointerEvent): Position | null {
  const surface = surfaceRef.value;
  if (!surface) return null;
  const rect = surface.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * 9);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * 10);
  if (x < 0 || x > 8 || y < 0 || y > 9) return null;
  return fromDisplay(x, y);
}

function resetDrag() {
  drag.pointerId = -1;
  drag.from = null;
  drag.dx = 0;
  drag.dy = 0;
  drag.active = false;
  drag.deselectOnRelease = false;
}

function onBoardPointerDown(event: PointerEvent) {
  unlockSound();
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (!canInteract.value) return;
  const cell = cellFromPointer(event);
  if (!cell) return;

  if (selected.value && isLegalTarget(cell.row, cell.col)) {
    moveSelectedPiece(cell.row, cell.col);
    return;
  }

  const piece = board.value[cell.row]?.[cell.col];
  if (piece && canSelectPiece(piece)) {
    const alreadySelected = samePosition(selected.value, cell.row, cell.col);
    if (!alreadySelected) {
      selected.value = cell;
      playSound("select", { variation: 0.06 });
    }
    drag.pointerId = event.pointerId;
    drag.from = cell;
    drag.startX = event.clientX;
    drag.startY = event.clientY;
    drag.dx = 0;
    drag.dy = 0;
    drag.active = false;
    drag.deselectOnRelease = alreadySelected;
    surfaceRef.value?.setPointerCapture?.(event.pointerId);
    return;
  }

  if (selected.value) {
    playSound("invalid");
  }
  selected.value = null;
}

function onBoardPointerMove(event: PointerEvent) {
  if (drag.from && event.pointerId === drag.pointerId) {
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.active && Math.hypot(dx, dy) > 6) {
      drag.active = true;
    }
    if (drag.active) {
      drag.dx = dx;
      drag.dy = dy;
      hoverCell.value = cellFromPointer(event);
    }
    return;
  }
  if (event.pointerType === "mouse") {
    hoverCell.value = cellFromPointer(event);
  }
}

function onBoardPointerUp(event: PointerEvent) {
  if (!drag.from || event.pointerId !== drag.pointerId) return;
  const from = drag.from;
  const wasDragging = drag.active;
  const deselect = drag.deselectOnRelease;
  const target = wasDragging ? cellFromPointer(event) : null;
  resetDrag();

  if (wasDragging) {
    if (target && selected.value && isLegalTarget(target.row, target.col)) {
      moveSelectedPiece(target.row, target.col);
    } else if (target && !samePosition(from, target.row, target.col)) {
      playSound("invalid");
    }
    return;
  }
  if (deselect) {
    selected.value = null;
  }
}

function onBoardPointerLeave(event: PointerEvent) {
  if (event.pointerType === "mouse" && !drag.active) {
    hoverCell.value = null;
  }
}

const checkBannerVisible = ref(false);
let checkBannerTimer: ReturnType<typeof setTimeout> | null = null;

function showCheckBanner() {
  if (checkBannerTimer) clearTimeout(checkBannerTimer);
  checkBannerVisible.value = true;
  checkBannerTimer = setTimeout(() => {
    checkBannerVisible.value = false;
    checkBannerTimer = null;
  }, 1400);
}

watch(lastMoveKey, (key) => {
  const move = lastMove.value;
  if (!key || !move || suppressEffects) return;
  const checking = Boolean(checkedSide.value);
  // 将军音效本身就是落子重拍，同一步只放一个，将军优先
  const sound = checking ? "check" : move.captured ? "capture" : "move";
  playSound(sound, { variation: sound === "move" ? 0.05 : 0.02 });
  if (move.captured) haptic(16);
  if (checking) {
    showCheckBanner();
    haptic([24, 60, 24]);
  }
});

/** 每局开局（含再来一局、对手端收到新局）时的鼓锣声 */
const openingKey = computed(() => {
  if (!matchStarted.value || winner.value || moveIndex.value !== 1) return "";
  return board.value.map((line) => line.map((piece) => piece?.id ?? "").join(",")).join("|");
});

watch(openingKey, (key) => {
  if (key && !suppressEffects) playSound("start", { volume: 0.85 });
});

const recordRoomId = computed(() => lobbyContext.value?.roomId ?? "");
const recordEnded = computed(() => Boolean(winner.value));
usePlayGamePlayCount({
  slug: "jieqi",
  active: matchStarted,
  ended: recordEnded,
  roomId: recordRoomId,
});

watch(winner, (next, previous) => {
  if (next && !previous) presetFirstMoveSwap(findPlayGameFirstPlayerId(playerSidesMap.value, "red"));
  if (!next || previous || suppressEffects || !mySide.value) return;
  const won = next === mySide.value;
  playSound(won ? "win" : "lose", { delay: 0.45 });
  haptic(won ? [30, 50, 30, 50, 60] : 40);
});

onMounted(() => {
  void loadJieqiGlyphFont(assetUrls?.glyphFont);
});

onBeforeUnmount(() => {
  if (checkBannerTimer) clearTimeout(checkBannerTimer);
});
</script>

<style scoped>
.jq-table,
.jq-record {
  --jq-glyph-font: "MGs Jieqi Glyph", "STKaiti", "KaiTi", "Kaiti SC", "Kaiti TC", "BiauKai", "DFKai-SB", serif;
}

.jq-table {
  --jq-move-ms: 280ms;
  width: min(100%, 620px);
  margin-inline: auto;
}

.jq-table__layout {
  display: grid;
  gap: 0.5rem;
}

/*
 * 舞台：整桌吃满棋盘区剩余高度并作为尺寸容器，棋盘在自己的格子里按「contain」缩放，
 * 面板换行变高时棋盘自动让位，不会被顶条或侧栏裁切。
 * 竖屏：面板、棋盘、面板、工具条上下排列；横屏：面板和工具条移到棋盘右侧，棋盘高度吃满。
 */
.play-stage .jq-table {
  flex: 1 1 0;
  width: 100%;
  max-width: none;
  min-height: 0;
  container: jq-table / size;
}

.play-stage .jq-table__layout {
  /* 竖屏为两块面板（吃子多时会换行变高）+ 工具条 + 间距预留的高度 */
  --jq-stack: 10.5rem;
  width: min(100%, calc((100cqh - var(--jq-stack)) / 1.106));
  height: 100%;
  align-content: center;
  gap: 0.45rem;
  margin-inline: auto;
}

.play-stage .jq-table__board {
  display: grid;
  min-height: 0;
  place-items: center;
  container-type: inline-size;
}

/*
 * 外框高 = 宽 × (0.052 + 0.948 × 10/9) ≈ 1.105；内边距用绝对值，避免百分比跟着格子宽度变。
 * 竖屏：cqw 取棋盘格子宽，cqh 取整桌高（格子只做 inline-size 容器）。
 */
.play-stage .jq-board {
  --jq-fit: min(100cqw, calc((100cqh - var(--jq-stack)) / 1.106));
  width: var(--jq-fit);
  padding: calc(var(--jq-fit) * 0.026);
}

@container jq-table (min-aspect-ratio: 6 / 5) {
  .play-stage .jq-table__layout {
    width: min(100%, calc(100cqh / 1.106 + 16rem));
    grid-template-columns: minmax(0, 1fr) 15rem;
    grid-template-rows: auto minmax(0, 1fr) auto auto;
    grid-template-areas:
      "board top"
      "board ."
      "board tools"
      "board bottom";
    column-gap: 1rem;
  }

  .play-stage .jq-table__board {
    grid-area: board;
    container-type: size;
  }

  .play-stage .jq-board {
    --jq-fit: min(100cqw, calc(100cqh / 1.106));
  }

  .jq-table__top {
    grid-area: top;
  }

  .jq-table__bottom {
    grid-area: bottom;
  }

  .jq-toolbar.jq-table__tools {
    grid-area: tools;
    flex-direction: column;
    align-items: stretch;
  }

  .jq-table__tools :deep(.pg-surrender-btn) {
    width: 100%;
  }
}

/* —— 棋盘：红木外框 + 黄木盘面 —— */
.jq-board {
  position: relative;
  border-radius: 1rem;
  padding: 2.6%;
  background:
    linear-gradient(145deg, rgb(255 255 255 / 0.12), rgb(0 0 0 / 0.2)),
    var(--jq-rosewood, none) center / cover,
    #6b2a14;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.22),
    inset 0 -2px 0 rgb(0 0 0 / 0.35),
    inset 0 0 0 1px rgb(0 0 0 / 0.35),
    0 22px 44px -18px rgb(50 18 4 / 0.7),
    0 4px 10px -4px rgb(50 18 4 / 0.4);
}

.jq-board__surface {
  position: relative;
  aspect-ratio: 9 / 10;
  container-type: inline-size;
  border-radius: 0.4rem;
  background:
    radial-gradient(ellipse at 50% 45%, rgb(255 236 200 / 0.26), transparent 72%),
    var(--jq-wood, none) center / cover,
    linear-gradient(160deg, #ecc88d, #d6a560);
  box-shadow:
    inset 0 0 0 1px rgb(70 30 8 / 0.45),
    inset 0 2px 12px rgb(80 35 8 / 0.35);
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.jq-board__surface.is-interactive {
  touch-action: none;
}

.jq-board.is-ended .jq-board__surface {
  filter: saturate(0.85);
}

/* —— 标记层：上一步（蓝）、可走点（绿）、可吃（红） —— */
.jq-board__marks {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.jq-mark-last path,
.jq-mark-last circle {
  fill: none;
  stroke: rgb(29 78 216 / 0.8);
  stroke-width: 5;
  stroke-linecap: round;
  stroke-linejoin: round;
  animation: jq-fade-in 260ms ease-out both;
  animation-delay: calc(var(--jq-move-ms) * 0.6);
}

.jq-mark-last .jq-mark-last__from {
  fill: rgb(29 78 216 / 0.12);
  stroke: rgb(29 78 216 / 0.5);
  stroke-width: 4;
}

.jq-hint-dot {
  fill: rgb(21 128 61 / 0.85);
  stroke: rgb(240 253 244 / 0.75);
  stroke-width: 3;
  transform-box: fill-box;
  transform-origin: center;
  animation: jq-hint-in 200ms ease-out both;
}

.jq-hint-capture {
  fill: none;
  stroke: rgb(220 38 38 / 0.92);
  stroke-width: 6;
  stroke-linecap: round;
  stroke-linejoin: round;
  transform-box: fill-box;
  transform-origin: center;
  animation: jq-capture-pulse 1.1s ease-in-out infinite;
}

/* —— 棋子层：1em = 一格宽 —— */
.jq-board__pieces {
  position: absolute;
  inset: 0;
  font-size: clamp(30px, 6.4vw, 64px);
  font-size: calc(100cqw / 9);
}

.jq-piece {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
  display: grid;
  width: calc(100% / 9);
  height: calc(100% / 10);
  place-items: center;
  transform: translate(calc(var(--x) * 100% + var(--dx, 0px)), calc(var(--y) * 100% + var(--dy, 0px)));
  transition: transform var(--jq-move-ms) cubic-bezier(0.22, 0.9, 0.3, 1);
}

.jq-piece.is-last-moved,
.jq-piece.is-recalled {
  z-index: 4;
}

.jq-piece.is-selected {
  z-index: 5;
}

.jq-piece.is-dragging {
  z-index: 10;
  transition: none;
}

/* 禁用 TransitionGroup 的 FLIP：它写的内联 transform 会覆盖定位用的 transform，棋子会从棋盘左上角飞过来 */
.jq-piece.jq-piece-move {
  transition: none;
}

.jq-piece__body {
  position: relative;
  width: 88%;
  height: 88%;
  border-radius: 50%;
  perspective: 6em;
  box-shadow:
    0 0.04em 0.05em rgb(40 15 0 / 0.45),
    0 0.1em 0.18em -0.02em rgb(40 15 0 / 0.35);
  transition:
    transform 160ms ease,
    box-shadow 160ms ease;
}

.jq-piece.is-hover .jq-piece__body {
  transform: translateY(-0.03em);
  box-shadow:
    0 0.06em 0.06em rgb(40 15 0 / 0.4),
    0 0.16em 0.24em -0.02em rgb(40 15 0 / 0.35);
}

.jq-piece.is-selected .jq-piece__body {
  transform: translateY(-0.07em) scale(1.06);
  box-shadow:
    0 0 0 0.035em #fde68a,
    0 0 0.2em 0.05em rgb(250 204 21 / 0.7),
    0 0.2em 0.26em -0.02em rgb(40 15 0 / 0.45);
  animation: jq-selected-glow 1.6s ease-in-out infinite;
}

.jq-piece.is-dragging .jq-piece__body {
  transform: scale(1.16);
  box-shadow:
    0 0 0 0.035em #fde68a,
    0 0.32em 0.42em -0.04em rgb(40 15 0 / 0.5);
  animation: none;
}

.jq-piece.is-capturable .jq-piece__body {
  box-shadow:
    0 0 0 0.03em rgb(254 202 202 / 0.9),
    0 0 0.16em 0.04em rgb(220 38 38 / 0.55),
    0 0.04em 0.05em rgb(40 15 0 / 0.45);
}

.jq-piece.is-checked .jq-piece__body::after {
  position: absolute;
  inset: -0.06em;
  border-radius: 50%;
  box-shadow:
    0 0 0 0.04em rgb(239 68 68 / 0.95),
    0 0 0.3em 0.08em rgb(239 68 68 / 0.75);
  animation: jq-check-pulse 0.9s ease-in-out infinite;
  content: "";
  pointer-events: none;
}

.jq-piece.is-last-moved:not(.is-selected) .jq-piece__body,
.jq-piece.is-recalled .jq-piece__body {
  animation: jq-hop var(--jq-move-ms) cubic-bezier(0.3, 0.7, 0.4, 1);
}

/* —— 3D 翻面：揭开时滑到位后翻正 —— */
.jq-piece__flip {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  transform-style: preserve-3d;
  transition: transform 460ms cubic-bezier(0.3, 0.7, 0.3, 1) calc(var(--jq-move-ms) * 0.75);
}

.jq-piece__flip.is-face-down {
  transform: rotateY(180deg);
}

.jq-piece__face {
  position: absolute;
  inset: 0;
  display: grid;
  overflow: hidden;
  place-items: center;
  border-radius: 50%;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.jq-piece__face--front {
  background:
    radial-gradient(circle at 32% 26%, rgb(255 250 235 / 0.7), rgb(255 250 235 / 0) 44%),
    radial-gradient(circle, rgb(0 0 0 / 0) 60%, rgb(110 55 10 / 0.26) 100%),
    var(--jq-wood, none) calc(var(--gx) * 1%) calc(var(--gy) * 1%) / 520% auto,
    #e8c48a;
  box-shadow:
    inset 0 0 0 0.025em rgb(120 62 16 / 0.55),
    inset 0 -0.05em 0.05em rgb(96 45 8 / 0.42),
    inset 0 0.04em 0.04em rgb(255 255 255 / 0.6);
}

.jq-piece__face--front::before {
  position: absolute;
  inset: 9%;
  border: 0.022em solid currentColor;
  border-radius: 50%;
  box-shadow:
    0 0.012em 0 rgb(255 255 255 / 0.5),
    inset 0 0.012em 0 rgb(255 255 255 / 0.4);
  content: "";
  opacity: 0.78;
}

.jq-piece--red .jq-piece__face--front {
  color: #b42318;
}

.jq-piece--black .jq-piece__face--front {
  color: #1f1a17;
}

.jq-piece__glyph {
  position: relative;
  font-family: var(--jq-glyph-font);
  font-size: 0.5em;
  font-weight: 700;
  line-height: 1;
  text-shadow:
    0 0.025em 0 rgb(255 255 255 / 0.55),
    0 -0.015em 0 rgb(0 0 0 / 0.22);
  transform: translateY(-0.02em);
}

/* 暗子背面：红漆 / 乌木底 + 金色铜钱纹，底色区分阵位 */
.jq-piece__face--back {
  --jq-back-tint: rgb(0 0 0 / 0);
  background:
    radial-gradient(circle at 32% 26%, rgb(255 225 190 / 0.32), rgb(255 225 190 / 0) 46%),
    linear-gradient(var(--jq-back-tint), var(--jq-back-tint)),
    var(--jq-rosewood, none) calc(var(--gx) * 1%) calc(var(--gy) * 1%) / 420% auto,
    #6d2e15;
  box-shadow:
    inset 0 0 0 0.03em rgb(0 0 0 / 0.35),
    inset 0 -0.05em 0.06em rgb(0 0 0 / 0.45),
    inset 0 0.04em 0.04em rgb(255 255 255 / 0.22);
  transform: rotateY(180deg);
}

.jq-piece--cover-red .jq-piece__face--back {
  --jq-back-tint: rgb(190 30 22 / 0.34);
}

.jq-piece--cover-black .jq-piece__face--back {
  --jq-back-tint: rgb(14 10 8 / 0.64);
}

.jq-piece__face--back::before {
  position: absolute;
  inset: 10%;
  border: 0.022em solid rgb(234 179 8 / 0.75);
  border-radius: 50%;
  box-shadow: inset 0 0 0 0.04em rgb(0 0 0 / 0.18);
  content: "";
}

.jq-piece__emblem {
  position: relative;
  width: 34%;
  height: 34%;
  border: 0.022em solid rgb(234 179 8 / 0.8);
  border-radius: 50%;
}

.jq-piece__emblem::after {
  position: absolute;
  inset: 26%;
  border: 0.022em solid rgb(234 179 8 / 0.85);
  content: "";
  transform: rotate(45deg);
}

/* —— 开局摆子 / 被吃离场 —— */
.jq-piece-enter-active {
  animation: jq-fade-in 380ms ease-out both;
  animation-delay: calc(var(--i) * 12ms);
}

.jq-piece-enter-active .jq-piece__body {
  animation: jq-deal 380ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
  animation-delay: calc(var(--i) * 12ms);
}

.jq-piece-leave-active {
  z-index: 1;
  animation: jq-fade-out 320ms ease-in both;
  animation-delay: calc(var(--jq-move-ms) * 0.5);
}

.jq-piece-leave-active .jq-piece__body {
  animation: jq-captured 320ms ease-in both;
  animation-delay: calc(var(--jq-move-ms) * 0.5);
}

/* —— 将军印章 —— */
.jq-banner {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  pointer-events: none;
}

.jq-banner span {
  border: 0.06em solid currentColor;
  border-radius: 0.16em;
  background: rgb(255 247 230 / 0.9);
  padding: 0.08em 0.42em;
  color: #b91c1c;
  font-family: var(--jq-glyph-font);
  font-size: 15cqw;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.15;
  white-space: nowrap;
  box-shadow:
    inset 0 0 0 0.03em rgb(255 255 255 / 0.8),
    0 0.12em 0.32em rgb(80 20 5 / 0.35);
  text-shadow: 0 1px 0 #fff;
  transform: rotate(-6deg);
}

.jq-banner-enter-active {
  animation: jq-stamp 420ms cubic-bezier(0.2, 1.4, 0.4, 1) both;
}

.jq-banner-leave-active {
  transition: opacity 280ms ease;
}

.jq-banner-leave-to {
  opacity: 0;
}

/* —— 结算卡 —— */
.jq-board :deep(.pg-end-overlay) {
  animation: jq-fade-in 320ms ease-out both;
}

/* 实色底跟随站点主题：半透明卡片叠在深色木纹上，亮色模式下文字对比度不够 */
.jq-board :deep(.pg-end-card) {
  border-color: rgb(var(--mgs-border));
  background: rgb(var(--mgs-bg-elevated) / 0.97);
  color: rgb(var(--mgs-text-primary));
  backdrop-filter: none;
  animation: jq-card-in 460ms cubic-bezier(0.2, 1.25, 0.4, 1) 120ms both;
}

.jq-board :deep(.pg-end-subtitle) {
  color: rgb(var(--mgs-text-secondary));
}

.jq-board :deep(.jq-end-title) {
  font-family: var(--jq-glyph-font);
  font-size: 2rem;
  letter-spacing: 0.06em;
}

.jq-board :deep(.jq-end-title--win) {
  color: #b91c1c;
}

.jq-board :deep(.jq-end-title--lose) {
  color: #44403c;
}

html.dark .jq-board :deep(.jq-end-title--win) {
  color: #f87171;
}

html.dark .jq-board :deep(.jq-end-title--lose) {
  color: #e7e5e4;
}

/* —— 棋盘下方工具条 —— */
.jq-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
}

.jq-toolbar :deep(.pg-surrender-btn) {
  min-width: 6.5rem;
}

.jq-toolbar > :deep(div) {
  padding-top: 0;
}

.jq-toolbar__btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border: 1px solid rgb(var(--mgs-border));
  border-radius: 0.5rem;
  background: rgb(var(--mgs-bg-elevated));
  padding: 0.5rem 0.85rem;
  color: rgb(var(--mgs-text-secondary));
  font-size: 0.875rem;
  font-weight: 600;
  transition:
    border-color 160ms ease,
    color 160ms ease;
}

.jq-toolbar__btn:hover {
  border-color: #fcd34d;
}

.jq-toolbar__btn:disabled,
.jq-toolbar__btn.is-blocked {
  cursor: default;
  opacity: 0.5;
}

.jq-toolbar__btn:disabled:hover,
.jq-toolbar__btn.is-blocked:hover {
  border-color: rgb(var(--mgs-border));
}

.jq-toolbar__btn[aria-pressed="false"] {
  color: rgb(var(--mgs-text-muted));
}

.jq-info-block + .jq-info-block {
  margin-top: 1rem;
}

.jq-info-title {
  margin: 0 0 0.4rem;
  color: rgb(var(--mgs-text-primary));
  font-size: 0.875rem;
  font-weight: 700;
}

.jq-info-text {
  margin: 0;
  color: rgb(var(--mgs-text-secondary));
  font-size: 0.875rem;
  line-height: 1.6;
}

.jq-credit {
  display: block;
  margin-top: 0.75rem;
  color: rgb(var(--mgs-text-muted));
  font-size: 0.72rem;
  line-height: 1.5;
}

.jq-credit:hover {
  color: rgb(var(--mgs-text-secondary));
  text-decoration: underline;
}

/* —— 对局记录 —— */
.jq-record {
  position: relative;
  display: grid;
  gap: 0.65rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.jq-record__item {
  border-bottom: 1px solid rgb(var(--mgs-border));
  padding-bottom: 0.65rem;
}

.jq-record__item:first-child .jq-record__text {
  color: rgb(var(--mgs-text-primary));
  font-weight: 600;
}

.jq-record__text {
  color: rgb(var(--mgs-text-secondary));
  font-size: 0.875rem;
  line-height: 1.5;
}

.jq-record-enter-active {
  transition:
    opacity 260ms ease,
    transform 260ms ease;
}

.jq-record-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}

.jq-notation {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  border-radius: 0.5rem;
  background: rgb(var(--mgs-bg-sunken));
  padding: 0.35rem 0.45rem;
  line-height: 1.25;
}

.jq-notation__reveal {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
}

.jq-notation__note,
.jq-notation__action {
  color: rgb(var(--mgs-text-muted));
  font-size: 0.72rem;
  font-weight: 800;
}

.jq-notation__path {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  color: rgb(var(--mgs-text-secondary));
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}

.jq-memory {
  position: relative;
  display: grid;
  width: 2.35rem;
  height: 2.35rem;
  place-items: center;
  border-radius: 50%;
  background:
    radial-gradient(circle at 32% 26%, rgb(255 250 235 / 0.7), rgb(255 250 235 / 0) 46%),
    linear-gradient(160deg, #f1d5a0, #d4a25c);
  box-shadow:
    inset 0 0 0 1.5px rgb(120 62 16 / 0.4),
    inset 0 0 0 4px rgb(255 255 255 / 0.12),
    0 2px 5px rgb(60 25 5 / 0.3);
  font-family: var(--jq-glyph-font);
  font-weight: 700;
  line-height: 1;
}

.jq-memory__main {
  font-size: 1.05rem;
}

.jq-memory--red {
  color: #b42318;
}

.jq-memory--black {
  color: #1f1a17;
}

.jq-memory--hidden {
  background:
    radial-gradient(circle at 32% 26%, rgb(255 225 190 / 0.3), rgb(255 225 190 / 0) 46%),
    linear-gradient(160deg, #7c3519, #4a1d0b);
  box-shadow:
    inset 0 0 0 2px rgb(234 179 8 / 0.55),
    0 2px 5px rgb(60 25 5 / 0.3);
  color: #fde68a;
}

.jq-memory--hidden-black {
  background:
    radial-gradient(circle at 32% 26%, rgb(255 225 190 / 0.22), rgb(255 225 190 / 0) 46%),
    linear-gradient(160deg, #3b2a22, #17110d);
}

/* —— 动效关键帧 —— */
@keyframes jq-fade-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes jq-fade-out {
  from {
    opacity: 1;
  }

  to {
    opacity: 0;
  }
}

@keyframes jq-deal {
  from {
    transform: translateY(-0.35em) scale(1.25);
  }

  to {
    transform: none;
  }
}

@keyframes jq-captured {
  from {
    transform: none;
  }

  to {
    transform: scale(0.55) rotate(-18deg);
  }
}

@keyframes jq-hop {
  0% {
    transform: scale(1.06) translateY(-0.04em);
  }

  55% {
    transform: scale(1.1) translateY(-0.08em);
    box-shadow:
      0 0.26em 0.3em -0.04em rgb(40 15 0 / 0.4),
      0 0.04em 0.05em rgb(40 15 0 / 0.3);
  }

  100% {
    transform: none;
  }
}

@keyframes jq-selected-glow {

  0%,
  100% {
    filter: brightness(1);
  }

  50% {
    filter: brightness(1.06);
  }
}

@keyframes jq-check-pulse {

  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.35;
  }
}

@keyframes jq-hint-in {
  from {
    opacity: 0;
    transform: scale(0.2);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes jq-capture-pulse {

  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }

  50% {
    opacity: 0.6;
    transform: scale(1.05);
  }
}

@keyframes jq-stamp {
  0% {
    opacity: 0;
    transform: scale(2.2);
  }

  60% {
    opacity: 1;
    transform: scale(0.94);
  }

  100% {
    transform: scale(1);
  }
}

@keyframes jq-card-in {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.92);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .jq-table {
    --jq-move-ms: 0ms;
  }

  .jq-piece__flip {
    transition-duration: 0ms;
  }

  .jq-piece.is-selected .jq-piece__body,
  .jq-piece.is-checked .jq-piece__body::after,
  .jq-hint-capture,
  .jq-piece-enter-active,
  .jq-piece-enter-active .jq-piece__body {
    animation: none;
  }
}
</style>
