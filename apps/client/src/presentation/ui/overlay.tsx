import { Input } from "@dotm4x/ui";
import "@dotm4x/ui/styles.css";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import type { SendMessage } from "../../application/types/chat.js";
import type { FreePlayer } from "../../application/types/player.js";
import type { RenamePlayer } from "../../application/types/profile.js";
import { statusView } from "../views/status.js";
import { Keyboard } from "./keyboard.js";
import { ProfileButton } from "./profile.js";
import { useOverlay } from "./store.js";
import "./overlay.css";

type Props = {
  readonly canvas: HTMLCanvasElement;
  readonly sendMessage: SendMessage;
  readonly rename: RenamePlayer;
  readonly free: FreePlayer;
  readonly onError: (error: unknown) => void;
};

const Chat = ({ canvas, sendMessage, onError }: Omit<Props, "rename" | "free">) => {
  const { lines } = useOverlay();
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = log.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [lines]);

  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      if (event.code !== "Enter" && event.code !== "NumpadEnter") return;
      if (event.isComposing) return;
      if (event.target instanceof HTMLInputElement) return;
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", focus);
    return () => window.removeEventListener("keydown", focus);
  }, []);

  const submit = (field: HTMLInputElement) => {
    const text = field.value.trim();
    field.value = "";
    canvas.focus();
    if (text === "") return;
    sendMessage(text).catch((error: unknown) => {
      if (field.value === "") field.value = text;
      onError(error);
    });
  };

  return (
    <section className="chat plate" aria-label="Chat">
      <div className="lines" ref={log} role="log">
        {lines.map((line) => (
          <p key={line.key} className="line">
            <span className="line-author">{line.author}</span>
            {line.text}
          </p>
        ))}
      </div>
      <Input
        ref={input}
        className="chat-input"
        maxLength={200}
        autoComplete="off"
        placeholder="Press Enter to chat"
        aria-label="Message"
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape") {
            event.currentTarget.blur();
            canvas.focus();
          }
          if (event.key !== "Enter") return;
          submit(event.currentTarget);
        }}
      />
    </section>
  );
};

const Overlay = ({ rename, free, ...props }: Props) => {
  const { connected } = useOverlay();
  return (
    <>
      <p className="status plate" role="status">
        <span className={connected ? "dot is-live" : "dot"} aria-hidden="true" />
        {statusView({ connected })}
      </p>
      <Keyboard canvas={props.canvas} free={free} />
      <div className="corner">
        <ProfileButton canvas={props.canvas} rename={rename} onError={props.onError} />
        <Chat {...props} />
      </div>
    </>
  );
};

export const mountOverlay = (
  container: HTMLElement,
  canvas: HTMLCanvasElement,
  sendMessage: SendMessage,
  rename: RenamePlayer,
  free: FreePlayer,
  onError: (error: unknown) => void,
): void => {
  document.documentElement.dataset.mode = "dark";
  createRoot(container).render(
    <Overlay
      canvas={canvas}
      sendMessage={sendMessage}
      rename={rename}
      free={free}
      onError={onError}
    />,
  );
};
