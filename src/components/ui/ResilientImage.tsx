"use client";

import NextImage, { type ImageProps, type StaticImageData } from "next/image";
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactEventHandler,
} from "react";
import {
  getOptimizationFallbackServerSnapshot,
  getOptimizationFallbackSnapshot,
  isNextImageProxyUrl,
  normalizeImageSrc,
  probeAndTripOnQuotaExceeded,
  shouldBypassImageOptimization,
  subscribeOptimizationFallback,
  syncCircuitBreakerFromStorage,
} from "@/lib/imageFallback";
import { toBrandedMediaPath } from "@/lib/productShared";

interface ResilientImageProps extends ImageProps {
  /** Optional secondary image URL if both /_next/image AND direct origin src fail. */
  fallbackSrc?: string;
}

function extractStaticImageData(
  src: ImageProps["src"]
): StaticImageData | null {
  if (!src || typeof src !== "object") {
    return null;
  }
  if ("default" in src && src.default && typeof src.default === "object") {
    return src.default;
  }
  if ("src" in src && typeof src.src === "string") {
    return src;
  }
  return null;
}

export const ResilientImage = forwardRef<HTMLImageElement, ResilientImageProps>(
  function ResilientImage(
    {
      src,
      alt,
      fallbackSrc,
      unoptimized,
      onError,
      width,
      height,
      fill,
      placeholder,
      blurDataURL,
      ...rest
    },
    forwardedRef
  ) {
    const circuitOpen = useSyncExternalStore(
      subscribeOptimizationFallback,
      getOptimizationFallbackSnapshot,
      getOptimizationFallbackServerSnapshot
    );

    useEffect(() => {
      syncCircuitBreakerFromStorage();
    }, []);

    const [failedProxySrc, setFailedProxySrc] = useState<string | null>(null);
    const [failedOriginSrc, setFailedOriginSrc] = useState<string | null>(null);
    const imgRef = useRef<HTMLImageElement | null>(null);

    const normalizedSrc = normalizeImageSrc(src);
    const bypassByType = shouldBypassImageOptimization(src);
    const isUsingOriginFallback = Boolean(
      unoptimized ||
      bypassByType ||
      circuitOpen ||
      (normalizedSrc && failedProxySrc === normalizedSrc)
    );
    const isUsingSecondaryFallback = Boolean(
      fallbackSrc &&
      failedOriginSrc !== null &&
      failedOriginSrc === normalizedSrc
    );

    const originFallbackSrc =
      typeof src === "string" ? toBrandedMediaPath(src) : src;
    const effectiveSrc =
      isUsingSecondaryFallback && fallbackSrc
        ? fallbackSrc
        : isUsingOriginFallback
          ? originFallbackSrc
          : src;
    const effectiveUnoptimized =
      isUsingOriginFallback || isUsingSecondaryFallback;

    const staticData = extractStaticImageData(src);
    const effectiveWidth =
      isUsingSecondaryFallback && !fill && width === undefined
        ? staticData?.width
        : width;
    const effectiveHeight =
      isUsingSecondaryFallback && !fill && height === undefined
        ? staticData?.height
        : height;
    const effectivePlaceholder =
      isUsingSecondaryFallback && placeholder === "blur" && !blurDataURL
        ? undefined
        : placeholder;

    useEffect(() => {
      if (effectiveUnoptimized || !normalizedSrc) {
        return;
      }
      const img = imgRef.current;
      if (
        !img ||
        !img.complete ||
        img.naturalWidth !== 0 ||
        typeof img.decode !== "function"
      ) {
        return;
      }
      const currentUrl = img.currentSrc || img.getAttribute("src");
      if (!isNextImageProxyUrl(currentUrl)) {
        return;
      }
      let cancelled = false;
      img.decode().catch(() => {
        if (cancelled) {
          return;
        }
        setFailedProxySrc(normalizedSrc);
        if (currentUrl) {
          void probeAndTripOnQuotaExceeded(currentUrl);
        }
      });
      return () => {
        cancelled = true;
      };
    }, [effectiveUnoptimized, normalizedSrc]);

    const setMergedRef = (node: HTMLImageElement | null) => {
      imgRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    };

    const handleError: ReactEventHandler<HTMLImageElement> = (event) => {
      if (!isUsingOriginFallback) {
        setFailedProxySrc(normalizedSrc);
        const loadedUrl =
          event.currentTarget.currentSrc ||
          event.currentTarget.getAttribute("src");
        if (isNextImageProxyUrl(loadedUrl)) {
          void probeAndTripOnQuotaExceeded(loadedUrl as string);
        }
        return;
      }

      if (fallbackSrc && !isUsingSecondaryFallback) {
        setFailedOriginSrc(normalizedSrc);
        return;
      }

      onError?.(event);
    };

    return (
      <NextImage
        {...rest}
        key={effectiveUnoptimized ? "direct" : "optimized"}
        ref={setMergedRef}
        src={effectiveSrc}
        alt={alt}
        width={effectiveWidth}
        height={effectiveHeight}
        fill={fill}
        placeholder={effectivePlaceholder}
        blurDataURL={blurDataURL}
        unoptimized={effectiveUnoptimized}
        onError={handleError}
      />
    );
  }
);
