import { Injectable } from '@angular/core';
import { Room } from 'livekit-client';
@Injectable({providedIn:'root'})
export class LiveKitService {
  private room?: Room;
  async connect(url: string, backendIssuedToken: string): Promise<Room> { await this.disconnect(); const room = new Room(); this.room = room; try { await room.connect(url,backendIssuedToken); return room; } catch(error) { await room.disconnect(); if(this.room === room) this.room = undefined; throw error; } }
  async disconnect(): Promise<void> { const room = this.room; this.room = undefined; if(room) await room.disconnect(); }
}
