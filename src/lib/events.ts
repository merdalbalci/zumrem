import "server-only";
import { EventEmitter } from "events";

// Tek sunucu süreci içinde gerçek zamanlı olay yayını (sohbet mesajları).
// Birden fazla sunucuya ölçeklerken Redis pub/sub ile değiştirilmeli.
const g = globalThis as unknown as { civilBus?: EventEmitter };
export const bus = g.civilBus ?? new EventEmitter();
bus.setMaxListeners(0);
g.civilBus = bus;
