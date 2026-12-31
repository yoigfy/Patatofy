interface LogoProps {
  compact?: boolean;
}

export default function Logo({ compact = false }: LogoProps) {
  return (
    <span className="logo">
      <svg className="logo-mark" viewBox="0 0 48 48" role="img" aria-label="Gumsign">
        <rect x="2" y="2" width="44" height="44" rx="14" fill="#F5F5F4" />
        <path
          d="M35.5 18.5C33.1 15.2 29.5 13.5 25.3 13.5C18 13.5 12.5 18.8 12.5 25C12.5 31.2 18 36.5 25.3 36.5C29.1 36.5 32.5 35 34.8 32.5V24H24.5V28.4H29.7V30.4C28.5 31.3 27 31.8 25.4 31.8C21.4 31.8 18.2 29 18.2 25C18.2 21 21.4 18.2 25.4 18.2C27.4 18.2 29.2 19 30.5 20.4L35.5 18.5Z"
          fill="#0A0A0B"
        />
        <circle cx="38" cy="11" r="4" fill="#FF7AA8" />
      </svg>
      {!compact && (
        <span className="logo-type">
          <span className="logo-word">
            gumsign<span className="logo-dot">.</span>
          </span>
          <span className="logo-caption">certificate toolkit</span>
        </span>
      )}
    </span>
  );
}
