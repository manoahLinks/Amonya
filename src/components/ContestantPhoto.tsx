/* eslint-disable @next/next/no-img-element -- photos are served (and cached) by our own API route */
export function photoUrl(id: string, version: number) {
  return `/api/photos/${id}?v=${version}`;
}

export function ContestantPhoto({
  id,
  name,
  hasPhoto,
  version,
  className = "",
  priority = false,
}: {
  id: string;
  name: string;
  hasPhoto: boolean;
  version: Date | number;
  className?: string;
  priority?: boolean;
}) {
  if (!hasPhoto) {
    const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
    return (
      <div aria-hidden className={`flex items-center justify-center bg-mist font-display text-5xl text-brand/40 ${className}`}>
        {initials}
      </div>
    );
  }
  return (
    <img
      src={photoUrl(id, typeof version === "number" ? version : version.getTime())}
      alt={`Photo of ${name}`}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={`bg-mist object-cover ${className}`}
    />
  );
}
