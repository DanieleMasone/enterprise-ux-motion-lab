import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { motionTokens } from "../../motion/motion.tokens";
import { getTransition } from "../../motion/transitions";
import { Button, EmptyState } from "../../ui";
import { filterCommandActions, type CommandAction } from "./command-palette";

export interface CommandPaletteProps {
  actions: CommandAction[];
  open: boolean;
  reduceMotion: boolean;
  onClose: () => void;
}

/** Keyboard-first command palette for operational actions and view controls. */
export function CommandPalette({ open, ...props }: CommandPaletteProps) {
  return <AnimatePresence>{open && <PaletteDialog {...props} />}</AnimatePresence>;
}

function PaletteDialog({ actions, reduceMotion, onClose }: Omit<CommandPaletteProps, "open">) {
  const [query, setQuery] = useState("");
  const isPresent = useIsPresent();
  const searchRef = useRef<HTMLInputElement>(null);
  const filteredActions = filterCommandActions(actions, query);

  useLayoutEffect(() => {
    if (isPresent) {
      setQuery("");
      searchRef.current?.focus();
    }
  }, [isPresent]);

  const runAction = (action: CommandAction) => {
    action.perform();
    onClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "Tab") {
      const controls = event.currentTarget.querySelectorAll<HTMLElement>("button, input");
      const first = controls[0];
      const last = controls[controls.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="command-palette"
      exit={{ opacity: 0 }}
      inert={!isPresent}
      initial={{ opacity: 0 }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      transition={getTransition("overlay", reduceMotion)}
    >
      <motion.section
        aria-labelledby="command-palette-title"
        aria-modal="true"
        className="command-palette__dialog"
        initial={{ opacity: 0, y: reduceMotion ? 0 : motionTokens.distance.overlay }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reduceMotion ? 0 : motionTokens.distance.subtle }}
        onKeyDown={handleKeyDown}
        role="dialog"
        transition={getTransition("overlay", reduceMotion)}
      >
        <header className="command-palette__header">
          <div>
            <h2 id="command-palette-title">Command palette</h2>
            <p>Run view, filter, and data-state actions.</p>
          </div>
          <Button aria-label="Close command palette" onClick={onClose} variant="ghost">Close</Button>
        </header>
        <input
          aria-label="Command search"
          className="command-palette__search"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing && filteredActions[0]) {
              event.preventDefault();
              runAction(filteredActions[0]);
            }
          }}
          placeholder="Search commands"
          ref={searchRef}
          type="search"
          value={query}
        />
        <p className="visually-hidden" role="status">
          {filteredActions.length === 0 ? "No matching commands." : ""}
        </p>
        <div className="command-palette__results">
          {filteredActions.length > 0 ? (
            <ul>
              {filteredActions.map((action) => (
                <li key={action.id}>
                  <button className="command-palette__action" onClick={() => runAction(action)} type="button">
                    <span>{action.label}</span>
                    <small>{action.description}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No matching commands" message="Try theme, density, loading, degraded, or filters." />
          )}
        </div>
      </motion.section>
    </motion.div>
  );
}
