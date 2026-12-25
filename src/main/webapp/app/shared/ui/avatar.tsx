import React from 'react';

const initials = (name: string) => {
  const words = name.trim().split(/\s+/);
  const letters =
    words.length > 1 ? [words[0], words[words.length - 1]].map(word => Array.from(word)[0]) : Array.from(words[0]).slice(0, 2);
  return letters.join('').toUpperCase();
};

/** Initials on a tint. The name always appears next to it, so screen readers skip it. */
export const Avatar = ({ id = 0, name, size }: { id?: number; name: string; size?: string }) => (
  <span className={`avatar tint-${id % 5}`} style={size ? ({ '--size': size } as React.CSSProperties) : undefined} aria-hidden="true">
    {initials(name || '?')}
  </span>
);

export default Avatar;
