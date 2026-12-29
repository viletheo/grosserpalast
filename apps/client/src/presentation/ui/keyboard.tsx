import { Button, Dialog } from "@dotm4x/ui";
import { useEffect, useState, type CSSProperties } from "react";
import type { FreePlayer } from "../../application/types/player.js";
import { KEYS } from "../constants/first-person.js";

const ROW_UNITS = 15;
const FREE_KEY = "KeyR";

type Cell =
  | { readonly kind: "key"; readonly code: string; readonly label: string; readonly units: number }
  | { readonly kind: "ghost"; readonly label?: string; readonly units: number };

const key = (code: string, label: string, units = 1): Cell => ({ kind: "key", code, label, units });
const ghost = (units = 1, label?: string): Cell => ({ kind: "ghost", label, units });

const row = (...cells: readonly Cell[]): readonly Cell[] => {
  const used = cells.reduce((sum, cell) => sum + cell.units, 0);
  return used < ROW_UNITS ? [...cells, ghost(ROW_UNITS - used)] : cells;
};

const ROWS: readonly (readonly Cell[])[] = [
  row(key("Escape", "Esc")),
  row(ghost(1.5, "Tab"), ghost(1, "Q"), key(KEYS.ahead, "W")),
  row(ghost(1.75, "Caps"), key(KEYS.left, "A"), key(KEYS.back, "S"), key(KEYS.right, "D"), ghost(8), key("Enter", "Enter", 2.25)),
  row(key(KEYS.run, "Shift", 2.25)),
  row(ghost(1.25, "Ctrl"), ghost(1.25, "Win"), ghost(1.25, "Alt"), key(KEYS.jump, "Space", 6.25)),
];

const BINDINGS: readonly { readonly label: string; readonly action: string }[] = [
  { label: "W", action: "Avanzar" },
  { label: "A", action: "Izquierda" },
  { label: "S", action: "Retroceder" },
  { label: "D", action: "Derecha" },
  { label: "Shift", action: "Correr" },
  { label: "Space", action: "Saltar" },
  { label: "R", action: "Salir de donde te hayas atascado" },
  { label: "Enter", action: "Abrir el chat" },
  { label: "Esc", action: "Soltar el cursor" },
];

const dispatch = (type: "keydown" | "keyup", code: string, target: EventTarget) => {
  target.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
};

type Props = {
  readonly canvas: HTMLCanvasElement;
  readonly free: FreePlayer;
};

export const Keyboard = ({ canvas, free }: Props) => {
  const [held, setHeld] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    const down = (event: KeyboardEvent) =>
      setHeld((prev) => (prev.has(event.code) ? prev : new Set(prev).add(event.code)));
    const up = (event: KeyboardEvent) =>
      setHeld((prev) => {
        const next = new Set(prev);
        next.delete(event.code);
        return next;
      });
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    const rescue = (event: KeyboardEvent) => {
      if (event.code !== FREE_KEY || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement) return;
      free();
    };
    window.addEventListener("keydown", rescue);
    return () => window.removeEventListener("keydown", rescue);
  }, [free]);

  const press = (code: string) => {
    setHeld((prev) => new Set(prev).add(code));
    dispatch("keydown", code, canvas);
  };
  const release = (code: string) => {
    setHeld((prev) => {
      const next = new Set(prev);
      next.delete(code);
      return next;
    });
    dispatch("keyup", code, window);
  };

  return (
    <div className="keyboard" role="group" aria-label="Keyboard">
      <Dialog>
        <Dialog.Trigger>
          <Button variant="ghost" size="icon-small" aria-label="Configuración de controles" className="keyboard-info plate">
            i
          </Button>
        </Dialog.Trigger>
        <Dialog.Content size="medium">
          <Dialog.Header>
            <Dialog.Title>Controles</Dialog.Title>
            <Dialog.Description>Lo que hace cada tecla. Solo lectura por ahora.</Dialog.Description>
          </Dialog.Header>
          <dl className="bindings">
            {BINDINGS.map(({ label, action }) => (
              <div className="binding" key={label}>
                <dt>
                  <kbd>{label}</kbd>
                </dt>
                <dd>{action}</dd>
              </div>
            ))}
          </dl>
        </Dialog.Content>
      </Dialog>

      <Button
        type="button"
        variant="ghost"
        size="small"
        className="keyboard-free plate"
        aria-label="Unstuck: go back to the nearest safe place"
        data-down={held.has(FREE_KEY) || undefined}
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => {
          free();
          canvas.focus();
        }}
      >
        Unstuck
        <span className="keyboard-hint">R</span>
      </Button>

      {ROWS.map((cells, index) => (
        <div className="keyboard-row" key={index}>
          {cells.map((cell, position) => {
            const style = { flex: `${cell.units} 0 0` } as CSSProperties;
            if (cell.kind === "ghost") {
              return (
                <span className="key-ghost" style={style} key={position} aria-hidden="true">
                  {cell.label}
                </span>
              );
            }
            const down = held.has(cell.code);
            return (
              <Button
                key={cell.code}
                type="button"
                variant="outline"
                size="small"
                aria-label={cell.label}
                aria-pressed={down}
                data-down={down || undefined}
                className="key plate"
                style={style}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  press(cell.code);
                }}
                onPointerUp={() => release(cell.code)}
                onPointerCancel={() => release(cell.code)}
                onLostPointerCapture={() => release(cell.code)}
              >
                {cell.label}
              </Button>
            );
          })}
        </div>
      ))}
    </div>
  );
};
