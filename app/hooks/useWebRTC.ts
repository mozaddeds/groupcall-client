"use client"

import { useState, useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

interface Participant {
  socketId: string;
  username: string;
  stream?: MediaStream | null;
}

interface UseWebRTCProps {
  roomId: string;
  username: string;
  localStream: MediaStream | null;
}

export const useWebRTC = ({ roomId, username, localStream }: UseWebRTCProps) => {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  
  const peerConnections = useRef<Map<string, RTCPeerConnection>>(new Map());
  const socketRef = useRef<Socket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingCandidates = useRef<Map<string, RTCIceCandidate[]>>(new Map());
  const isNegotiating = useRef<Map<string, boolean>>(new Map());

  // Update local stream ref when it changes
  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  // Initialize socket connection
  useEffect(() => {
    const newSocket = io('http://localhost:8000', {
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      console.log('Connected to signaling server');
      setIsConnected(true);
      
      // Join room
      newSocket.emit('join-room', { roomId, username });
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from signaling server');
      setIsConnected(false);
    });

    newSocket.on('current-participants', (participants: Participant[]) => {
      console.log('Current participants:', participants);
      setParticipants(prev => [
        ...prev,
        ...participants.filter(p => !prev.some(prevP => prevP.socketId === p.socketId))
      ]);

      // Create peer connections for existing participants
      participants.forEach(participant => {
        createPeerConnection(participant.socketId);
      });
    });

    newSocket.on('user-joined', (participant: Participant) => {
      console.log('User joined:', participant);
      setParticipants(prev => [...prev, participant]);
      createPeerConnection(participant.socketId);
    });

    newSocket.on('user-left', (participant: Participant) => {
      console.log('User left:', participant);
      setParticipants(prev => prev.filter(p => p.socketId !== participant.socketId));
      
      // Clean up peer connection
      const pc = peerConnections.current.get(participant.socketId);
      if (pc) {
        pc.close();
        peerConnections.current.delete(participant.socketId);
      }
      pendingCandidates.current.delete(participant.socketId);
      isNegotiating.current.delete(participant.socketId);
    });

    newSocket.on('webrtc-offer', async (data: { from: string; offer: any }) => {
      console.log('Received WebRTC offer from:', data.from);
      const pc = peerConnections.current.get(data.from) || createPeerConnection(data.from);
      
      try {
        // Check if we can set remote description
        if (pc.signalingState === 'stable' || pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
          
          // Add any pending ICE candidates
          const candidates = pendingCandidates.current.get(data.from) || [];
          for (const candidate of candidates) {
            await pc.addIceCandidate(candidate);
          }
          pendingCandidates.current.delete(data.from);
          
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          
          newSocket.emit('webrtc-answer', {
            to: data.from,
            answer: answer,
          });
        } else {
          console.warn(`Cannot handle offer in signaling state: ${pc.signalingState}`);
        }
      } catch (error) {
        console.error('Error handling offer:', error);
      }
    });

    newSocket.on('webrtc-answer', async (data: { from: string; answer: any }) => {
      console.log('Received WebRTC answer from:', data.from);
      const pc = peerConnections.current.get(data.from);
      
      if (pc) {
        try {
          // Only set remote description if we're in the right state
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
            
            // Add any pending ICE candidates
            const candidates = pendingCandidates.current.get(data.from) || [];
            for (const candidate of candidates) {
              await pc.addIceCandidate(candidate);
            }
            pendingCandidates.current.delete(data.from);
            
            // Mark negotiation as complete
            isNegotiating.current.set(data.from, false);
          } else {
            console.warn(`Cannot set remote answer in signaling state: ${pc.signalingState}`);
          }
        } catch (error) {
          console.error('Error setting remote description:', error);
          isNegotiating.current.set(data.from, false);
        }
      }
    });

    newSocket.on('ice-candidate', async (data: { from: string; candidate: any }) => {
      console.log('Received ICE candidate from:', data.from);
      const pc = peerConnections.current.get(data.from);
      
      if (pc && data.candidate) {
        try {
          const iceCandidate = new RTCIceCandidate(data.candidate);
          
          // Try to add the candidate immediately
          if (pc.remoteDescription) {
            await pc.addIceCandidate(iceCandidate);
          } else {
            // Store candidate for later if remote description isn't set yet
            if (!pendingCandidates.current.has(data.from)) {
              pendingCandidates.current.set(data.from, []);
            }
            pendingCandidates.current.get(data.from)!.push(iceCandidate);
            console.log('Storing ICE candidate for later');
          }
        } catch (error) {
          console.error('Error adding ICE candidate:', error);
        }
      }
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [roomId, username]);

  // Create peer connection with proper track handling
  const createPeerConnection = useCallback((socketId: string): RTCPeerConnection => {
    const configuration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    };

    const pc = new RTCPeerConnection(configuration);

    // Add local tracks to the connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        console.log('Adding local track:', track.kind);
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    // Handle incoming remote tracks
    pc.ontrack = (event) => {
      console.log('Received remote tracks from:', socketId);
      const remoteStream = event.streams[0];
      
      if (remoteStream) {
        console.log('Remote stream received with tracks:', remoteStream.getTracks().length);
        
        setParticipants(prev => prev.map(p =>
          p.socketId === socketId ? { ...p, stream: remoteStream } : p
        ));
      }
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit('ice-candidate', {
          to: socketId,
          candidate: event.candidate,
        });
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log(`Connection state with ${socketId}: ${pc.connectionState}`);
    };

    // Handle ICE connection state changes
    pc.oniceconnectionstatechange = () => {
      console.log(`ICE connection state with ${socketId}: ${pc.iceConnectionState}`);
      
      // Clean up if connection fails
      if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'disconnected') {
        console.log(`ICE connection failed with ${socketId}, restarting ICE`);
        pc.restartIce();
      }
    };

    // Handle signaling state changes
    pc.onsignalingstatechange = () => {
      console.log(`Signaling state with ${socketId}: ${pc.signalingState}`);
    };

    // Handle negotiation needed event
    pc.onnegotiationneeded = async () => {
      console.log(`Negotiation needed with ${socketId}`);
      if (socketRef.current && !isNegotiating.current.get(socketId)) {
        isNegotiating.current.set(socketId, true);
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          
          socketRef.current.emit('webrtc-offer', {
            to: socketId,
            offer: offer,
          });
        } catch (error) {
          console.error('Error creating negotiation offer:', error);
          isNegotiating.current.set(socketId, false);
        }
      }
    };

    peerConnections.current.set(socketId, pc);
    return pc;
  }, []);

  // Send offers to all participants when local stream is available
  useEffect(() => {
    if (localStream && socketRef.current && participants.length > 0) {
      participants.forEach(async (participant) => {
        const pc = peerConnections.current.get(participant.socketId) || createPeerConnection(participant.socketId);
        
        try {
          // Only create offer if we're in a stable state and not already negotiating
          if (pc.signalingState === 'stable' && !isNegotiating.current.get(participant.socketId)) {
            isNegotiating.current.set(participant.socketId, true);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            
            socketRef.current?.emit('webrtc-offer', {
              to: participant.socketId,
              offer: offer,
            });
          }
        } catch (error) {
          console.error('Error creating offer:', error);
          isNegotiating.current.set(participant.socketId, false);
        }
      });
    }
  }, [localStream, participants, createPeerConnection]);

  // Update peer connections when local stream changes
  useEffect(() => {
    if (localStream) {
      peerConnections.current.forEach((pc, socketId) => {
        // Remove existing tracks
        const senders = pc.getSenders();
        senders.forEach(sender => {
          if (sender.track) {
            pc.removeTrack(sender);
          }
        });
        
        // Add new tracks
        localStream.getTracks().forEach(track => {
          pc.addTrack(track, localStream);
        });
      });
    }
  }, [localStream]);

  const leaveRoom = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit('leave-room', roomId);
      socketRef.current.disconnect();
    }
    
    // Clean up all peer connections
    peerConnections.current.forEach(pc => pc.close());
    peerConnections.current.clear();
    pendingCandidates.current.clear();
    isNegotiating.current.clear();
    
    setParticipants([]);
  }, [roomId]);

  return {
    participants,
    isConnected,
    leaveRoom,
  };
};