"use client";

import React, { useState, useEffect } from "react";
import { VideoPlayer } from "./VideoPlayer";
import { Button } from "./ui/Button";
import { useMediaStream } from "../hooks/useMediaStream";
import { useWebRTC } from "../hooks/useWebRTC";

interface RoomProps {
  roomId: string;
  username: string;
  onLeave: () => void;
}

export const Room: React.FC<RoomProps> = ({ roomId, username, onLeave }) => {
  const { localStream, getMedia, stopMedia } = useMediaStream();
  const { participants, isConnected, leaveRoom } = useWebRTC({
    roomId,
    username,
    localStream,
  });

  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    console.log(
      `[DEBUG] Room component mounted for room: ${roomId}, user: ${username}`
    );

    const initialize = async () => {
      try {
        console.log("[DEBUG] Getting user media...");
        await getMedia();
        console.log("[DEBUG] Media obtained successfully");
        setIsInitialized(true);
      } catch (error) {
        console.error("[ERROR] Failed to initialize room:", error);
      }
    };

    initialize();

    return () => {
      console.log("[DEBUG] Room component unmounting, cleaning up...");
      stopMedia();
      leaveRoom();
    };
  }, [roomId, username, getMedia, stopMedia, leaveRoom]);

  const handleLeave = () => {
    leaveRoom();
    onLeave();
  };

  // Calculate grid layout based on number of participants
  const totalParticipants = participants.length + 1; // +1 for local stream
  let gridClass = "";

  if (totalParticipants === 1) {
    gridClass = "grid-cols-1";
  } else if (totalParticipants === 2) {
    gridClass = "grid-cols-2";
  } else if (totalParticipants === 3) {
    gridClass = "grid-cols-2";
  } else {
    gridClass = "grid-cols-2 md:grid-cols-3";
  }

  return (
    <div className="flex flex-col h-full p-6 bg-gray-100 rounded-lg">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">
            Room: {roomId}
          </h2>
          <p className="text-sm text-gray-600">Username: {username}</p>
          <p className="text-sm text-gray-600">
            Participants: {totalParticipants}{" "}
            {!isConnected && "(Connecting...)"}
          </p>
        </div>
        <Button onClick={handleLeave} variant="danger" size="sm">
          Leave Call
        </Button>
      </div>

      <div className={`grid ${gridClass} gap-4 mb-6 flex-grow`}>
        {/* Local video */}
        <div className="relative bg-black rounded-lg overflow-hidden">
          <VideoPlayer
            stream={localStream}
            isLocal={true}
            className="h-64 w-full"
          />
          <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
            You ({username})
          </div>
          {!localStream && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
              <p className="text-white">No video</p>
            </div>
          )}
        </div>

        {/* Remote participants */}
        {participants.map((participant) => (
          <div
            key={participant.socketId}
            className="relative bg-black rounded-lg overflow-hidden"
          >
            <VideoPlayer
              stream={participant.stream || null}
              isLocal={false}
              className="h-64 w-full"
            />
            <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
              {participant.username}
            </div>
            {!participant.stream && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                <p className="text-white">
                  Connecting {participant.username}...
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <div className="text-center">
          <h3 className="font-medium text-gray-800 mb-2">Call Information</h3>
          <div className="text-sm text-gray-600 space-y-1">
            <p>Status: {isConnected ? "Connected" : "Connecting..."}</p>
            <p>Participants: {totalParticipants}</p>
            <p>{localStream ? "✓ Your media ready" : "✗ No media access"}</p>
            <p>Remote streams: {participants.filter((p) => p.stream).length}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
