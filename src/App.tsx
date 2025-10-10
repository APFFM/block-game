import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import GameCanvas from "./components/GameCanvas";
import Hud from "./components/Hud";
import Controls from "./components/Controls";
import Modal from "./components/Modal";
import { useGameEngine } from "./hooks/useGameEngine";
import { useGameLoop } from "./hooks/useGameLoop";
import { useInput } from "./hooks/useInput";
import { THEMES, themeById } from "./logic/themes";

const App = () => {
  const [embedMode, setEmbedMode] = useState(false);
  const [touchSupported, setTouchSupported] = useState(false);
  const {
    phase,
    snapshot,
    tick,
    running,
    startGame,
    pauseGame,
    resumeGame,
    restartGame,
    handleInput,
    dismissTutorial,
    toggleSetting,
    updateVolume,
    cycleTheme,
    markFocus,
    summary,
    focusLost,
    goToTitle
  } = useGameEngine();

  useGameLoop(tick, running);

  const input = useInput(
    {
      left: () => handleInput("left"),
      right: () => handleInput("right"),
      "soft-drop": () => handleInput("soft-drop"),
      "hard-drop": () => handleInput("hard-drop"),
      "rotate-cw": () => handleInput("rotate-cw"),
      "rotate-ccw": () => handleInput("rotate-ccw"),
      hold: () => handleInput("hold"),
      pause: () => {
        if (phase === "playing") {
          pauseGame();
        } else if (phase === "paused") {
          resumeGame();
        }
      },
      restart: () => restartGame()
    },
    phase === "playing"
  );

  const theme = useMemo(() => themeById(snapshot.activeTheme), [snapshot.activeTheme]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const embedParam = params.get("embed");
    let inIframe = false;
    try {
      inIframe = window.self !== window.top;
    } catch {
      inIframe = true;
    }
    const shouldEmbed = embedParam
      ? !["0", "false"].includes(embedParam.toLowerCase())
      : inIframe;

    setEmbedMode(shouldEmbed);

    if (shouldEmbed) {
      const previousBackground = document.body.style.background;
      document.body.dataset.previousBg = previousBackground;
      document.body.style.background = "transparent";
      return () => {
        document.body.style.background = document.body.dataset.previousBg ?? "";
        delete document.body.dataset.previousBg;
      };
    }

    return undefined;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const coarseMatch = typeof window.matchMedia === "function"
      ? window.matchMedia("(pointer: coarse)").matches
      : false;
    const hasTouch = coarseMatch || "ontouchstart" in window || navigator.maxTouchPoints > 0;
    setTouchSupported(hasTouch);
  }, []);

  const containerClass = clsx(
    "relative bg-slate-950/95 text-slate-100",
    embedMode ? "min-h-full" : "min-h-screen"
  );

  const mainClass = clsx(
    "relative z-10 mx-auto flex max-w-6xl flex-col gap-8 px-4 py-6 sm:flex-row",
    embedMode ? "min-h-full" : "min-h-screen"
  );

  return (
    <div className={containerClass}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.16),_rgba(15,23,42,0.96))]" />
      <main className={mainClass}>
        <section className="flex flex-1 flex-col items-center gap-4">
          <div
            className="relative flex aspect-[10/20] max-h-[80vh] w-full max-w-[420px] items-center justify-center rounded-[32px] border border-slate-800/80 bg-gradient-to-b from-slate-900/90 to-slate-950/80 p-4 shadow-[0_0_60px_rgba(56,189,248,0.25)]"
            tabIndex={-1}
            aria-label="Tetris board"
          >
            <GameCanvas
              board={snapshot.board}
              active={snapshot.active}
              ghost={snapshot.settings.ghostPiece ? snapshot.ghost : null}
              theme={theme}
              clearingLines={snapshot.clearingLines}
              reducedMotion={snapshot.settings.reducedMotion}
              trailEnabled={snapshot.settings.showShadowTrail}
              className="h-full w-full"
              onAction={input.onAction}
              onActionRepeat={input.onActionRepeat}
              onClearRepeats={input.clearRepeats}
              touchEnabled={phase === "playing" && touchSupported}
            />
            <div className="pointer-events-none absolute inset-x-6 top-4 flex items-center justify-between text-xs uppercase tracking-[0.3em] text-slate-400">
              <span>{snapshot.mode === "daily" ? "Daily Challenge" : snapshot.mode === "zen" ? "Zen" : "Marathon"}</span>
              <span>Level {snapshot.level}</span>
            </div>
            {focusLost ? (
              <button
                type="button"
                className="absolute inset-0 z-20 flex items-center justify-center rounded-[28px] bg-slate-950/90 text-sm font-semibold uppercase tracking-wide text-cyan-200"
                onClick={() => markFocus(true)}
              >
                Click to focus • controls active
              </button>
            ) : null}
          </div>
          <Controls
            onAction={input.onAction}
            onActionRepeat={input.onActionRepeat}
            onClearRepeats={input.clearRepeats}
            visible={phase === "playing" && touchSupported}
          />
        </section>
        <Hud
          score={snapshot.score}
          level={snapshot.level}
          lines={snapshot.lines}
          combo={snapshot.combo}
          backToBack={snapshot.backToBack}
          hold={snapshot.hold}
          nextQueue={snapshot.queue}
          achievements={snapshot.achievementsUnlocked}
          highScore={snapshot.highScore}
          stats={{
            gamesPlayed: snapshot.stats.gamesPlayed,
            bestLines: snapshot.stats.bestLines
          }}
          theme={theme}
          onSoundChange={updateVolume}
          soundVolume={snapshot.settings.sound}
          ghostEnabled={snapshot.settings.ghostPiece}
          onToggleGhost={() => toggleSetting("ghostPiece")}
          shadowEnabled={snapshot.settings.showShadowTrail}
          onToggleShadow={() => toggleSetting("showShadowTrail")}
          onThemeCycle={cycleTheme}
          dailySeed={snapshot.dailySeed}
          zenMode={snapshot.mode === "zen"}
        />
      </main>

      <Modal
        open={phase === "title"}
        title="Block Game"
        description="Choose a mode and stack your way to legendary combos."
        actions={[
          { label: "Daily challenge", onClick: () => startGame("daily"), variant: "primary" },
          { label: "Classic", onClick: () => startGame("classic"), variant: "secondary" },
          { label: "Zen", onClick: () => startGame("zen"), variant: "secondary" }
        ]}
      >
        <ul className="list-disc space-y-2 pl-4 text-left text-sm text-slate-200">
          <li>Perks included: Combos, T-Spins, Achievements, Theme unlocks</li>
          <li>Controls: ← → move • ↓ soft drop • Space hard drop • Z/X rotate • C hold</li>
          <li>Daily challenge seeds reset every midnight (UTC)</li>
          <li>Zen mode: slower gravity, no game over, ambient vibes</li>
        </ul>
      </Modal>

      <Modal
        open={phase === "paused"}
        title="Paused"
        description="Take a breather—gravity is halted."
        actions={[
          { label: "Resume", onClick: resumeGame, variant: "primary" },
          { label: "Restart", onClick: restartGame, variant: "secondary" }
        ]}
      >
        <div className="text-sm text-slate-300">
          Tip: Enable the shadow trail or swap themes from the HUD anytime.
        </div>
      </Modal>

      <Modal
        open={phase === "gameover" && !!summary}
        title="Game Over"
        description={summary ? `Score ${summary.score.toLocaleString()} • Lines ${summary.lines}` : undefined}
        actions={[
          { label: "Play again", onClick: () => startGame(summary?.mode ?? "classic"), variant: "primary" },
          { label: "Title", onClick: goToTitle, variant: "secondary" }
        ]}
      >
        {summary ? (
          <div className="space-y-2">
            <p className="text-sm text-slate-200">Level reached: {summary.level}</p>
            <p className="text-sm text-slate-200">Time played: {summary.timeSeconds}s</p>
            {summary.achievements.length ? (
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Achievements</p>
                <ul className="mt-1 flex flex-wrap gap-2 text-xs text-emerald-300">
                  {summary.achievements.map((item) => (
                    <li key={item} className="rounded-full border border-emerald-400/40 px-3 py-1">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={!snapshot.tutorialSeen}
        title="Quick Tips"
        description="First time here? Here's the essentials."
        actions={[{ label: "Let's play", onClick: dismissTutorial, variant: "primary" }]}
      >
        <ul className="list-disc space-y-2 pl-4 text-left text-sm text-slate-200">
          <li>Hold (C) lets you save a piece once per drop.</li>
          <li>Back-to-back Tetrises give a 50% bonus—chain them for big scores.</li>
          <li>Daily Challenge uses a fixed seed so you can compete with friends.</li>
          <li>Unlock new themes by clearing lines, finishing dailies, and chasing tetrises.</li>
        </ul>
      </Modal>

      {!embedMode ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-2 z-0 mx-auto hidden max-w-xl justify-center gap-3 text-[10px] uppercase tracking-[0.4em] text-slate-500 sm:flex">
          {THEMES.map((item) => (
            <span key={item.id}>{item.name}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default App;
