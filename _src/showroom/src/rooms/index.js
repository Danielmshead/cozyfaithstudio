// Room registry. To add a room: create rooms/<name>.js exporting meta, createRoom(viewer)
// (returning slots, views, defaults, bounds, update) and register it here. Open it with ?room=<id>.
import * as christmasLivingRoom from './christmasLivingRoom.js';

export const rooms = {
  [christmasLivingRoom.meta.id]: christmasLivingRoom,
};
export const defaultRoom = christmasLivingRoom.meta.id;
