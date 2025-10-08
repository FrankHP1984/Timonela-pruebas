import { BaseState } from '../types';

export interface ExampleItem {
  id: string;
  title: string;
  description: string;
}

export interface ExampleState extends BaseState {
  items: ExampleItem[];
  selectedId: string | null;
}

export interface ExampleActions {
  addItem: (item: ExampleItem) => void;
  removeItem: (id: string) => void;
  selectItem: (id: string) => void;
  clearSelection: () => void;
}