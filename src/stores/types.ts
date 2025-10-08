// Tipo base para acciones de store
export type StoreAction<T> = {
  type: string;
  payload?: T;
};

// Interface base para states que necesiten tracking de loading y error
export interface BaseState {
  isLoading?: boolean;
  error?: string | null;
}

// Tipo helper para selectors tipados
export type StoreSelector<T, R> = (state: T) => R;