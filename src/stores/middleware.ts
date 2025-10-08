import { StateCreator } from 'zustand';

// type Logger = <  // Commented out unused type
//   T,
//   Mps extends [StoreMutatorIdentifier, unknown][] = [],
//   Mcs extends [StoreMutatorIdentifier, unknown][] = [],
// >(
//   f: StateCreator<T, Mps, Mcs>,
//   name?: string
// ) => StateCreator<T, Mps, Mcs>;

type LoggerImpl = <T>(
  f: StateCreator<T, [], []>,
  name?: string
) => StateCreator<T, [], []>;

export const loggerMiddleware: LoggerImpl = (f, name) => (set, get, store) => {
  const loggedSet = (partial: any, replace?: any) => {  // Very simplified typing
    const previous = get();
    if (replace === true) {
      (set as any)(partial, true);
    } else {
      (set as any)(partial);
    }
    const next = get();
    console.group(name ? `${name} Store` : 'Store Update');
    console.log('Prev:', previous);
    console.log('Next:', next);
    console.groupEnd();
  };

  return f(loggedSet, get, store);
};

export const devtools = <T extends object>(
  store: StateCreator<T>,
  name?: string
): StateCreator<T> => {
  return (set, get, api) =>
    store(
      (args) => {
        set(args);
        if (import.meta.env.DEV) {
          const newState = get();
          console.log(`[${name || 'Store'}] New State:`, newState);
        }
      },
      get,
      api
    );
};