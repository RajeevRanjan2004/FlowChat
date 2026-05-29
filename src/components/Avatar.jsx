import { useEffect, useState } from 'react';

export default function Avatar({ src, name, size = 48 }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const initials = name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (src && !imgError) {
    return (
      <img
        key={src}
        className="avatar"
        src={src}
        alt={name}
        style={{ width: size, height: size }}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <div className="avatar avatar-placeholder" style={{ width: size, height: size, fontSize: size * 0.35 }}>
      {initials || '?'}
    </div>
  );
}
