import { create } from 'zustand';
import { devtools, loggerMiddleware } from '../middleware';
import { ExampleState, ExampleActions, ExampleItem } from './types';

type ExampleStore = ExampleState & ExampleActions;

const initialState: ExampleState = {
  items: [],
  selectedId: null,
  isLoading: false,
  error: null,
};

export const useExampleStore = create<ExampleStore>()(
  devtools(
    loggerMiddleware(
      (set, /* get */) => ({  // Commented out unused parameter
        ...initialState,

        addItem: (item: ExampleItem) => {
          set((state) => ({
            items: [...state.items, item],
          }));
        },

        removeItem: (id: string) => {
          set((state) => ({
            items: state.items.filter((item) => item.id !== id),
            selectedId: state.selectedId === id ? null : state.selectedId,
          }));
        },

        selectItem: (id: string) => {
          set({
            selectedId: id,
          });
        },

        clearSelection: () => {
          set({
            selectedId: null,
          });
        },
      }),
      'Example'
    )
  )
);