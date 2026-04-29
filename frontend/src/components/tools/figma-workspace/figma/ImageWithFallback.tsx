import Image, { type ImageLoaderProps } from "next/image";
import React, { useState } from "react";

const ERROR_IMG_SRC =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODgiIGhlaWdodD0iODgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgc3Ryb2tlPSIjMDAwIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBvcGFjaXR5PSIuMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIzLjciPjxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjU2IiBoZWlnaHQ9IjU2IiByeD0iNiIvPjxwYXRoIGQ9Im0xNiA1OCAxNi0xOCAzMiAzMiIvPjxjaXJjbGUgY3g9IjUzIiBjeT0iMzUiIHI9IjciLz48L3N2Zz4KCg==";

function passthroughLoader({ src }: ImageLoaderProps) {
  return src;
}

export function ImageWithFallback(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  const [didError, setDidError] = useState(false);

  const handleError = () => {
    setDidError(true);
  };

  const { src, alt, style, className, width, height, ...rest } = props;
  const imageSrc = typeof src === "string" ? src : "";
  const imageWidth = typeof width === "number" ? width : Number(width) || 88;
  const imageHeight = typeof height === "number" ? height : Number(height) || 88;

  return didError ? (
    <div
      className={`inline-block bg-gray-100 text-center align-middle ${className ?? ""}`}
      style={style}
    >
      <div className="flex items-center justify-center w-full h-full">
        <Image
          loader={passthroughLoader}
          unoptimized
          src={ERROR_IMG_SRC}
          alt="Error loading image"
          width={imageWidth}
          height={imageHeight}
          {...rest}
          data-original-url={imageSrc}
        />
      </div>
    </div>
  ) : (
    <Image
      loader={passthroughLoader}
      unoptimized
      src={imageSrc}
      alt={alt ?? ""}
      width={imageWidth}
      height={imageHeight}
      className={className}
      style={style}
      {...rest}
      onError={handleError}
    />
  );
}
