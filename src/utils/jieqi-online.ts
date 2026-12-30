export type JieqiSide = "red" | "black";
export type JieqiPieceKind = "general" | "advisor" | "elephant" | "horse" | "rook" | "cannon" | "soldier";
export type JieqiGameMode = "classic" | "chaos";

export interface JieqiBoardPiece {
  id: string;
  side: JieqiSide;
  type: JieqiPieceKind;
  coverSide: JieqiSide;
  coverType: JieqiPieceKind;
  revealed: boolean;
}

export interface JieqiCapturePieceView {
  hidden: boolean;
  coverSide: JieqiSide;
  coverLabel: string;
  actualSide: JieqiSide;
  actualLabel: string;
  /** 旧对局状态里没有，渲染时回退到 label */
  coverType?: JieqiPieceKind;
  actualType?: JieqiPieceKind;
}

export interface JieqiCaptureRecord {
  captureId: number;
  attacker: JieqiCapturePieceView;
  victim: JieqiCapturePieceView;
}

/** 一步棋的棋子记谱：暗子用阵位外观，揭开后的真身另记 */
export interface JieqiMoveView {
  from: JieqiPosition;
  to: JieqiPosition;
  mover: JieqiCapturePieceView;
}

export interface JieqiMoveLogEntry {
  id: number;
  /** 开局、终局、认输等没有棋子的记录 */
  text?: string;
  move?: JieqiMoveView;
  capture?: JieqiCaptureRecord;
}

export interface JieqiPosition {
  row: number;
  col: number;
}

/** 最近一步，用于双方同步落子标记与音效 */
export interface JieqiLastMove {
  seq: number;
  from: JieqiPosition;
  to: JieqiPosition;
  captured: boolean;
  revealed: boolean;
}

export interface JieqiOnlineState {
  phase: "playing";
  gameMode: JieqiGameMode;
  board: (JieqiBoardPiece | null)[][];
  currentSide: JieqiSide;
  winner: JieqiSide | null;
  capturedBy: Record<JieqiSide, JieqiCaptureRecord[]>;
  moveLog: JieqiMoveLogEntry[];
  moveIndex: number;
  captureIndex: number;
  revealedHiddenCount: number;
  playerSides: Record<string, JieqiSide>;
  lastMove?: JieqiLastMove | null;
}

export type JieqiOnlineAction =
  | { kind: "move"; state: JieqiOnlineState }
  | { kind: "surrender"; state: JieqiOnlineState }
  | { kind: "rematch"; state: JieqiOnlineState }
  | { kind: "undo"; undoOf: number; state: JieqiOnlineState };

export function buildJieqiPlayerSides(playerIds: string[]): Record<string, JieqiSide> {
  const sorted = [...playerIds];
  const sides: Record<string, JieqiSide> = {};
  if (sorted[0]) sides[sorted[0]] = "red";
  if (sorted[1]) sides[sorted[1]] = "black";
  return sides;
}
