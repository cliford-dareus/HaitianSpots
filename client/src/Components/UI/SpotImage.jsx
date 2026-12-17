import React, { useState } from "react";
import { UtensilsCrossed } from "lucide-react";

const SpotImage = ({ src, alt, className = "", fallbackTitle }) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-neutral-100 via-neutral-200/70 to-neutral-100 text-neutral-500 p-6 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackTitle || "Spot image"}
      >
        <UtensilsCrossed className="w-7 h-7 mb-2 text-neutral-400" strokeWidth={1.5} />
        {fallbackTitle && (
          <span className="font-display text-sm font-medium text-neutral-700 line-clamp-2">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};

export default SpotImage;
