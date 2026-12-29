import { Button, Input } from "@dotm4x/ui";
import { PLAYER_LIMITS } from "@rabbithxle/shared/domain/constants/player";
import { useState } from "react";
import type { RenamePlayer } from "../../application/types/profile.js";
import { setName, useOverlay } from "./store.js";

type Props = {
  readonly canvas: HTMLCanvasElement;
  readonly rename: RenamePlayer;
  readonly onError: (error: unknown) => void;
};

const Figure = () => (
  <svg className="profile-figure" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="5" r="2.75" />
    <path d="M2.75 14c.4-3 2.4-4.5 5.25-4.5s4.85 1.5 5.25 4.5" />
  </svg>
);

export const ProfileButton = ({ canvas, rename, onError }: Props) => {
  const { connected, name } = useOverlay();
  const [isOpen, setOpen] = useState(false);

  const close = () => {
    setOpen(false);
    canvas.focus();
  };

  const save = (given: string) => {
    const next = given.trim();
    close();
    if (next === name) return;
    rename(next).then(() => setName(next), onError);
  };

  if (!isOpen) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="small"
        className="profile plate"
        disabled={!connected}
        aria-label={name === "" ? "Profile: set a nickname" : `Profile: ${name}`}
        onClick={() => setOpen(true)}
      >
        <Figure />
        {name === "" ? "Profile" : name}
      </Button>
    );
  }

  return (
    <div className="profile is-open plate">
      <Figure />
      <Input
        autoFocus
        className="profile-input"
        defaultValue={name}
        maxLength={PLAYER_LIMITS.name}
        autoComplete="off"
        spellCheck={false}
        placeholder="Your nickname, then Enter"
        aria-label="Nickname"
        onFocus={(event) => event.currentTarget.select()}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          event.stopPropagation();
          if (event.key === "Escape") close();
          if (event.key === "Enter") save(event.currentTarget.value);
        }}
      />
    </div>
  );
};
