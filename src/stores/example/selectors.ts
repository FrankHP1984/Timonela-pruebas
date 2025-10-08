import { ExampleState, ExampleItem } from './types';
import { StoreSelector } from '../types';

export const selectItems: StoreSelector<ExampleState, ExampleItem[]> = (state) => state.items;

export const selectSelectedItem: StoreSelector<ExampleState, ExampleItem | undefined> = (state) =>
  state.items.find((item) => item.id === state.selectedId);

export const selectIsLoading: StoreSelector<ExampleState, boolean> = (state) =>
  state.isLoading ?? false;

export const selectError: StoreSelector<ExampleState, string | null> = (state) =>
  state.error ?? null;