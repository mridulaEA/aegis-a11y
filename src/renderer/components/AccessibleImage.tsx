import React from "react";
import type { A2UIComponent } from "../../types";

interface Props {
  component: A2UIComponent;
}

/**
 * Accessible image/avatar with:
 * - alt text enforcement
 * - decorative image handling (aria-hidden)
 * - Avatar fallback with initials
 */
export const AccessibleImage: React.FC<Props> = ({ component }) => {
  const isDecorative = component.decorative === true;
  const isAvatar = component.component === "Avatar";

  if (isDecorative) {
    return (
      <img
        id={component.id}
        src={component.src as string}
        alt=""
        aria-hidden="true"
        role="presentation"
        className="aegis-image aegis-image--decorative"
      />
    );
  }

  if (isAvatar) {
    const name = (component.name as string) || component.alt || "";
    const initials = name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    return (
      <div
        id={component.id}
        role="img"
        aria-label={component["aria-label"] || `Avatar for ${name}`}
        className="aegis-avatar"
      >
        {component.src ? (
          <img
            src={component.src as string}
            alt={component.alt || `Avatar for ${name}`}
            className="aegis-avatar__image"
          />
        ) : (
          <span className="aegis-avatar__initials" aria-hidden="true">
            {initials}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      id={component.id}
      src={component.src as string}
      alt={component.alt || component["aria-label"] || "Image"}
      aria-describedby={component["aria-describedby"]}
      className="aegis-image"
    />
  );
};
