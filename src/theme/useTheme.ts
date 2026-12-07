import { useContext } from 'react';
import { Context } from './context';
export const useTheme = () => useContext(Context);
