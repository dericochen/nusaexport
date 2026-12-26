import React from 'react';

/** Single light-roast coffee bean logo, tilted slightly to the top-left (no frame needed) */
export default function CoffeeBeanLogo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g transform="rotate(-32 32 32)">
        {/* Outer light-roast coffee bean body */}
        <ellipse cx="32" cy="32" rx="19" ry="25" fill="#A96E41" stroke="#3A1E0E" strokeWidth="2.2" />
        {/* Warm caramel contour */}
        <ellipse cx="29" cy="29" rx="13.5" ry="19.5" fill="#C98C57" />
        {/* Subtle cream highlight sheen */}
        <path
          d="M20 22C21 16 25 13 29 13"
          stroke="#F3D5A5"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Characteristic curved center crease */}
        <path
          d="M32 9C26 20 38 30 33 42C31.2 46.5 31 50.5 32 55"
          stroke="#3A1E0E"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M33.5 10C28 20.5 39.5 30.5 34.5 42"
          stroke="#E5B682"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.65"
        />
      </g>
    </svg>
  );
}
