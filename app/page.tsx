"use client"

import { useState } from 'react';
import { Room } from './components/Room';
import { Button } from './components/ui/Button';
import { Input } from './components/ui/Input';

export default function Home() {
  const [roomId, setRoomId] = useState('');
  const [username, setUsername] = useState('');
  const [joinedRoom, setJoinedRoom] = useState('');

  const handleJoinRoom = () => {
    if (roomId.trim() && username.trim()) {
      setJoinedRoom(roomId.trim());
    }
  };

  const handleLeaveRoom = () => {
    setJoinedRoom('');
    setRoomId('');
    setUsername('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Mediasoup Test Client</h1>
          <p className="text-gray-600">Test your Mediasoup WebRTC server</p>
        </header>

        {!joinedRoom ? (
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-md mx-auto">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">Join a Room</h2>
            
            <div className="space-y-4">
              <Input
                label="Username"
                placeholder="Enter your name"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyUp={(e) => e.key === 'Enter' && handleJoinRoom()}
              />
              
              <Input
                label="Room ID"
                placeholder="Enter room ID"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                onKeyUp={(e) => e.key === 'Enter' && handleJoinRoom()}
              />
              
              <Button
                onClick={handleJoinRoom}
                disabled={!roomId.trim() || !username.trim()}
                className="w-full"
                size="lg"
              >
                Join Room
              </Button>
            </div>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h3 className="font-medium text-blue-800 mb-2">Testing Tips:</h3>
              <ul className="text-sm text-blue-600 space-y-1">
                <li>• Open multiple tabs to test multiple participants</li>
                <li>• Check browser console for WebRTC debugging info</li>
                <li>• Use simple room IDs like "test-room-1"</li>
              </ul>
            </div>
          </div>
        ) : (
          <Room roomId={joinedRoom} username={username} onLeave={handleLeaveRoom} />
        )}
      </div>
    </div>
  );
}