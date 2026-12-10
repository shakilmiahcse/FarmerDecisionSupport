import React, { createContext, useContext } from 'react';

interface CurrencyContextValue {
  code: string;
  perBdt: number;
}

const CurrencyContext = createContext<CurrencyContextValue>({ code: 'BDT', perBdt: 1 });

export const CurrencyProvider: React.FC<{
  code: string;
  perBdt: number;
  children: React.ReactNode;
}> = ({ code, perBdt, children }) => (
  <CurrencyContext.Provider value={{ code, perBdt }}>
    {children}
  </CurrencyContext.Provider>
);

export function useCurrency(): CurrencyContextValue {
  return useContext(CurrencyContext);
}
