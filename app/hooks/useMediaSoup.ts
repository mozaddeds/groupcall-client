"use client"

import { useState, useCallback, useRef } from 'react';
import { api } from '../utils/api';
import { Transport, Producer, Consumer } from '../types';

export const useMediasoup = () => {
  const [roomId, setRoomId] = useState<string>('');
  const [transports, setTransports] = useState<Transport[]>([]);
  const [producers, setProducers] = useState<Producer[]>([]);
  const [consumers, setConsumers] = useState<Consumer[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const transportsRef = useRef<Transport[]>([]);
  const producersRef = useRef<Producer[]>([]);
  const consumersRef = useRef<Consumer[]>([]);

  const createRoom = useCallback(async (id: string) => {
    try {
      console.log(`[DEBUG] Creating room: ${id}`);
      const room = await api.createRoom(id);
      setRoomId(id);
      setError(null);
      console.log(`[DEBUG] Room created successfully: ${id}`);
      return room;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create room';
      setError(message);
      console.error('[ERROR] Failed to create room:', err);
      throw err;
    }
  }, []);

  const createTransport = useCallback(async (direction: 'send' | 'recv', roomId: string) => {
    if (!roomId) {
      console.error('[ERROR] No room selected when creating transport');
      throw new Error('No room selected');
    }
    
    try {
      console.log(`[DEBUG] Creating ${direction} transport for room: ${roomId}`);
      const transport = await api.createTransport(roomId, direction);
      
      const newTransports = [...transportsRef.current, transport];
      transportsRef.current = newTransports;
      setTransports(newTransports);
      
      setError(null);
      console.log(`[DEBUG] ${direction} transport created successfully: ${transport.id}`);
      return transport;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create transport';
      setError(message);
      console.error('[ERROR] Failed to create transport:', err);
      throw err;
    }
  }, []); // Removed roomId dependency since we pass it as parameter

  const cleanup = useCallback(() => {
    console.log('[DEBUG] Cleaning up mediasoup resources');
    if (roomId) {
      api.deleteRoom(roomId)
        .then(() => console.log(`[DEBUG] Room ${roomId} deleted successfully`))
        .catch(err => console.error('[ERROR] Failed to delete room:', err));
    }
    
    setRoomId('');
    setTransports([]);
    setProducers([]);
    setConsumers([]);
    transportsRef.current = [];
    producersRef.current = [];
    consumersRef.current = [];
  }, [roomId]);

  return {
    roomId,
    transports,
    producers,
    consumers,
    error,
    createRoom,
    createTransport,
    cleanup,
  };
};