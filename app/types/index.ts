export interface Participant {
  id: string;
  username: string;
  producers: string[];
  consumers: string[];
}

export interface Room {
  id: string;
  routerId: string;
  participants: Participant[];
}

export interface Transport {
  id: string;
  iceParameters: any;
  iceCandidates: any;
  dtlsParameters: any;
}

export interface Producer {
  id: string;
  kind: 'audio' | 'video';
  rtpParameters: any;
}

export interface Consumer {
  id: string;
  producerId: string;
  kind: 'audio' | 'video';
  rtpParameters: any;
}