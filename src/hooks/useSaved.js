import { useState, useEffect } from 'react';

const store = (key, defaultValue) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? defaultValue;
  } catch {
    return defaultValue;
  }
};

export default function useSaved(key, initial) {
  const [value, setValue] = useState(() => store(key, initial));
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue];
}
