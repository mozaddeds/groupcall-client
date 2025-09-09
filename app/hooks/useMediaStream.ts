"use client";

import { useState, useEffect, useCallback, useRef } from "react";

export const useMediaStream = () => {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Use ref to prevent unnecessary re-renders
  const streamRef = useRef<MediaStream | null>(null);

  const getMedia = useCallback(
    async (
      constraints: MediaStreamConstraints = { video: true, audio: true }
    ) => {
      try {
        console.log(
          "[DEBUG] Requesting user media with constraints:",
          constraints
        );
        const stream = await navigator.mediaDevices.getUserMedia(constraints);

        // Update both state and ref
        streamRef.current = stream;
        setLocalStream(stream);
        setError(null);

        console.log("[DEBUG] User media obtained successfully");
        return stream;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unknown error occurred";
        setError(message);
        console.error("[ERROR] Failed to get user media:", err);
        throw err;
      }
    },
    []
  );

  const stopMedia = useCallback(() => {
    console.log("[DEBUG] Stopping media streams");
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        console.log(`[DEBUG] Stopping track: ${track.kind}`);
        track.stop();
      });
      streamRef.current = null;
      setLocalStream(null);
    }
  }, []);

  useEffect(() => {
    return () => {
      console.log("[DEBUG] useMediaStream cleanup");
      stopMedia();
    };
  }, [stopMedia]);

  return { localStream, error, getMedia, stopMedia };
};
