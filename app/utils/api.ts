import { Consumer, Producer, Transport } from "../types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const api = {
  // Room endpoints
  createRoom: async (roomId: string): Promise<{ roomId: string; routerId: string }> => {
    const response = await fetch(`${API_BASE_URL}/room`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId }),
    });
    return response.json();
  },

  getRoomStatus: async (roomId: string): Promise<{ roomId: string; exists: boolean }> => {
    const response = await fetch(`${API_BASE_URL}/room/${roomId}/status`, {
      method: 'POST',
    });
    return response.json();
  },

  deleteRoom: async (roomId: string): Promise<{ success: boolean }> => {
    const response = await fetch(`${API_BASE_URL}/room/${roomId}`, {
      method: 'DELETE',
    });
    return response.json();
  },

  // Transport endpoints
  createTransport: async (roomId: string, direction: 'send' | 'recv'): Promise<Transport> => {
    const response = await fetch(`${API_BASE_URL}/transport`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, direction }),
    });
    return response.json();
  },

  // Producer endpoints
  connectTransport: async (roomId: string, transportId: string, dtlsParameters: any): Promise<{ connected: boolean }> => {
    const response = await fetch(`${API_BASE_URL}/producer/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, transportId, dtlsParameters }),
    });
    return response.json();
  },

  produce: async (roomId: string, transportId: string, kind: 'audio' | 'video', rtpParameters: any): Promise<Producer> => {
    const response = await fetch(`${API_BASE_URL}/produce`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, transportId, kind, rtpParameters }),
    });
    return response.json();
  },

  // Consumer endpoints
  consume: async (roomId: string, transportId: string, producerId: string, rtpCapabilities: any): Promise<Consumer> => {
    const response = await fetch(`${API_BASE_URL}/consume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, transportId, producerId, rtpCapabilities }),
    });
    return response.json();
  },
};