import { createContext, useContext, useState } from 'react';
import { STORAGE } from '@/config/storageKeys.js';
import { load, save } from '@/shared/lib/storage.js';

const ShowTimeContext = createContext({ showTime: true, toggleTime: () => {} });

/** Holds whether times are shown on the screen: the length of the drive, and when you leave and arrive. Remembered for the next visit. */
export function ShowTimeProvider({ children }) {
  const [showTime, setShowTime] = useState(() => load(STORAGE.showTime, true) !== false);

  function toggleTime() {
    setShowTime(!showTime);
    save(STORAGE.showTime, !showTime);
  }

  return <ShowTimeContext.Provider value={{ showTime, toggleTime }}>{children}</ShowTimeContext.Provider>;
}

/** { showTime, toggleTime } for any component. The plan and "Compare" always show times. */
export const useShowTime = () => useContext(ShowTimeContext);
