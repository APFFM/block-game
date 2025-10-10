import { Fragment, memo } from "react";
import { PieceType, getPieceMatrix } from "../logic/pieces";
import { ThemeDefinition } from "../logic/themes";

interface PiecePreviewProps {
  piece: PieceType | null;
  theme: ThemeDefinition;
  label: string;
}

const CELL = 18;

const PiecePreview = ({ piece, theme, label }: PiecePreviewProps) => {
  if (!piece) {
    return (
      <div className="flex flex-col gap-1">
        <span className="text-xs text-slate-400 uppercase tracking-wide">{label}</span>
        <div className="h-[72px] w-[72px] rounded-lg border border-slate-700/60 bg-slate-900/40" />
      </div>
    );
  }

  const matrix = getPieceMatrix(piece, 0);

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-slate-400 uppercase tracking-wide">{label}</span>
      <div className="flex h-[72px] w-[72px] items-center justify-center rounded-lg border border-slate-700/60 bg-slate-900/40">
        <svg width={CELL * 4} height={CELL * 4} viewBox="0 0 72 72">
          {matrix.map((row, y) =>
            row.map((value, x) => {
              if (!value) {
                return <Fragment key={`${x}-${y}`} />;
              }
              return (
                <rect
                  key={`${x}-${y}`}
                  x={x * CELL}
                  y={y * CELL}
                  width={CELL - 3}
                  height={CELL - 3}
                  rx={4}
                  ry={4}
                  fill={theme.palette[piece]}
                  opacity={0.95}
                />
              );
            })
          )}
        </svg>
      </div>
    </div>
  );
};

export interface HudProps {
  score: number;
  level: number;
  lines: number;
  combo: number;
  backToBack: boolean;
  hold: PieceType | null;
  nextQueue: PieceType[];
  achievements: string[];
  highScore: number;
  stats: {
    gamesPlayed: number;
    bestLines: number;
  };
  theme: ThemeDefinition;
  onSoundChange: (value: number) => void;
  soundVolume: number;
  ghostEnabled: boolean;
  onToggleGhost: () => void;
  onToggleShadow: () => void;
  shadowEnabled: boolean;
  onThemeCycle: () => void;
  dailySeed: string | null;
  zenMode: boolean;
}

const formatNumber = (value: number) => value.toLocaleString();

const Hud = memo(
  ({
    score,
    level,
    lines,
    combo,
    backToBack,
    hold,
    nextQueue,
    achievements,
    highScore,
    stats,
    theme,
    onSoundChange,
    soundVolume,
    ghostEnabled,
    onToggleGhost,
    shadowEnabled,
    onToggleShadow,
    onThemeCycle,
    dailySeed,
    zenMode
  }: HudProps) => {
    return (
      <aside className="flex w-full flex-col gap-6 text-slate-100 sm:w-64">
        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 shadow-glow">
          <header className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="text-sm uppercase tracking-[0.3em] text-slate-400">Status</h2>
              <p className="text-3xl font-bold text-slate-50">{formatNumber(score)}</p>
            </div>
            <div className="rounded-xl bg-slate-800/70 px-3 py-1 text-xs font-semibold text-cyan-300">
              Lv {level}
            </div>
          </header>
          <dl className="grid grid-cols-2 gap-3 text-sm text-slate-400">
            <div>
              <dt className="uppercase tracking-wide">Lines</dt>
              <dd className="text-lg font-semibold text-slate-100">{lines}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide">Best</dt>
              <dd className="text-lg font-semibold text-slate-100">{stats.bestLines}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide">Combo</dt>
              <dd className="text-lg font-semibold text-slate-100">
                {combo > 0 ? `${combo}x${backToBack ? " 🔥" : ""}` : "—"}
              </dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide">High Score</dt>
              <dd className="text-lg font-semibold text-slate-100">{formatNumber(highScore)}</dd>
            </div>
          </dl>
          {zenMode ? (
            <p className="mt-3 text-xs text-emerald-300">Zen mode: relax, no game over.</p>
          ) : null}
        </section>

        <section className="flex flex-wrap gap-4">
          <PiecePreview piece={hold} theme={theme} label="Hold" />
          <div className="flex flex-1 flex-col gap-2">
            <span className="text-xs uppercase tracking-wide text-slate-400">Next</span>
            <div className="grid grid-cols-3 gap-2">
              {nextQueue.slice(0, 3).map((piece, index) => (
                <div
                  key={`${piece}-${index}`}
                  className="flex h-[58px] items-center justify-center rounded-xl border border-slate-800/60 bg-slate-900/40"
                >
                  <PieceGlyph piece={piece} theme={theme} />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4">
          <header className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">
              Options
            </h3>
            <button
              type="button"
              onClick={onThemeCycle}
              className="rounded-lg border border-slate-700/60 bg-slate-800/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Theme • {theme.name}
            </button>
          </header>
          <div className="flex flex-col gap-4 text-sm">
            <label className="flex items-center gap-3">
              <span className="flex-1 text-slate-300">Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={soundVolume}
                onChange={(event) => onSoundChange(Number(event.target.value))}
                aria-label="Adjust sound volume"
                className="h-2 w-32 cursor-pointer appearance-none rounded-full bg-slate-700 accent-cyan-400"
              />
            </label>
            <label className="flex items-center justify-between text-slate-300">
              Ghost piece
              <input
                type="checkbox"
                checked={ghostEnabled}
                onChange={onToggleGhost}
                className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-cyan-400 focus:ring-cyan-300"
              />
            </label>
            <label className="flex items-center justify-between text-slate-300">
              Shadow trail
              <input
                type="checkbox"
                checked={shadowEnabled}
                onChange={onToggleShadow}
                className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-cyan-400 focus:ring-cyan-300"
              />
            </label>
            <div className="rounded-lg bg-slate-800/60 px-3 py-2 text-xs text-cyan-200">
              {dailySeed ? (
                <p>Daily badge unlocked • Seed {dailySeed}</p>
              ) : (
                <p>Play the Daily Challenge to earn unique themes.</p>
              )}
            </div>
          </div>
        </section>

        {achievements.length ? (
          <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4">
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">
              Achievements
            </h3>
            <ul className="flex flex-wrap gap-2 text-xs text-emerald-300">
              {achievements.map((unlock) => (
                <li
                  key={unlock}
                  className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1"
                >
                  {unlock}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </aside>
    );
  }
);

Hud.displayName = "Hud";

export default Hud;

const PieceGlyph = ({ piece, theme }: { piece: PieceType; theme: ThemeDefinition }) => {
  const matrix = getPieceMatrix(piece, 0);
  return (
    <svg width={CELL * 3} height={CELL * 3} viewBox="0 0 54 54" className="drop-shadow">
      {matrix.map((row, y) =>
        row.map((value, x) => {
          if (!value) {
            return <Fragment key={`${x}-${y}`} />;
          }
          return (
            <rect
              key={`${x}-${y}`}
              x={x * CELL + 4}
              y={y * CELL + 4}
              width={CELL - 6}
              height={CELL - 6}
              rx={4}
              ry={4}
              fill={theme.palette[piece]}
            />
          );
        })
      )}
    </svg>
  );
};
