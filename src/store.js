// Yerel kayıt: tarayıcı izin vermezse oyun kayıtsız devam eder
const KEY = 'yusufverse-1';
const blank = () => ({ favs: [], badges: {}, secrets: {}, tried: { h: [], c: [] }, rolls: 0, votes: {}, sound: true, last: null });
export let blocked = false;
export const db = (() => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return blank(); } })();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { blocked = true; return false; } }
