import { useState } from "react";
import "./Avatar.css";
import { getInitials } from "../../utils/format";

function Avatar({ src, name, size = 40, className = "" }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(src) && !imageFailed;

  return (
    <span
      className={`avatar ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.32) }}
    >
      {showImage ? (
        <img
          src={src}
          alt={`${name}'s profile photo`}
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </span>
  );
}

export default Avatar;
