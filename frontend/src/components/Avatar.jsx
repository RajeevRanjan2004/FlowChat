export default function Avatar({ src, name, size = 48 }) {
  const initials = name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (src) {
    return (
      <img
        className="avatar"
        src={src}
        alt={name}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div className="avatar avatar-placeholder" style={{ width: size, height: size, fontSize: size * 0.35 }}>
      {initials || '?'}
    </div>
  );
}
