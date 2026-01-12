from fastapi import WebSocket
from typing import List, Dict
import json
import asyncio

class ConnectionManager:
    """
    Manages WebSocket connections and broadcasts messages.
    """
    def __init__(self):
        # Map unit_id to list of active websockets
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, unit_id: int):
        await websocket.accept()
        if unit_id not in self.active_connections:
            self.active_connections[unit_id] = []
        self.active_connections[unit_id].append(websocket)

    def disconnect(self, websocket: WebSocket, unit_id: int):
        if unit_id in self.active_connections:
            if websocket in self.active_connections[unit_id]:
                self.active_connections[unit_id].remove(websocket)
            if not self.active_connections[unit_id]:
                del self.active_connections[unit_id]

    async def broadcast(self, message: dict, unit_id: int):
        if unit_id in self.active_connections:
            # Create a copy of the list to iterate safely
            connections = self.active_connections[unit_id][:]
            for connection in connections:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    print(f"Error sending to {unit_id}: {e}")
                    # Cleanup dead connections could happen here or rely on disconnect
