import { createContext, useContext, useState } from 'react';
import { tStatic } from '../i18n/index.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);
const tog = (a, id) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]);

export function StoreProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [wish, setWish] = useState([]);
  const [cmp, setCmp] = useState([]);
  const [toast, setToast] = useState('');
  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 2500); };

  const value = {
    cart,
    wish,
    cmp,
    addCart: (p) => {
      if (cart.includes(p.id)) return say(tStatic('common.toast.alreadyInCart'));
      setCart((c) => [...c, p.id]);
      say(tStatic('common.toast.addedToCart', { name: p.name }));
    },
    removeCart: (id) => setCart((c) => c.filter((x) => x !== id)),
    toggleWish: (p) => {
      setWish((w) => tog(w, p.id));
      say(wish.includes(p.id) ? tStatic('common.toast.removedWishlist') : tStatic('common.toast.savedWishlist'));
    },
    toggleCmp: (p) => {
      if (!cmp.includes(p.id) && cmp.length >= 4) return say(tStatic('common.toast.compareLimit'));
      setCmp((c) => tog(c, p.id));
    },
  };
  return <Ctx.Provider value={value}>{children}<div className="toast" role="status" aria-live="polite">{toast}</div></Ctx.Provider>;
}
