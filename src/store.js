// Yerel kayıt: tarayıcı izin vermezse oyun kayıtsız devam eder
const KEY = 'yusufverse-1';
const blank = () => ({ favs: [], badges: {}, secrets: {}, tried: { h: [], g: [], b: [], c: [] }, count: {}, rolls: 0, votes: {}, sound: true, last: null });
export let blocked = false;
export const db = (() => { try { const b = blank(), s = JSON.parse(localStorage.getItem(KEY) || '{}'); return { ...b, ...s, tried: { ...b.tried, ...s.tried } }; } catch { return blank(); } })();
export function wipe() { const sound = db.sound; Object.assign(db, blank(), { sound }); return save(); }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { blocked = true; return false; } }
