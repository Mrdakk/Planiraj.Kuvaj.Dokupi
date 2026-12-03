import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * Sheets are drawn here, over the whole app but in its own window. React Native's `Modal` is
 * a separate Android dialog that neither shrinks for the keyboard nor reports it.
 *
 * Each sheet is its own small store entry, so a sheet inside another one can update without
 * re-rendering the one around it.
 */
function createSheetStore() {
  const nodes = new Map<string, ReactNode>();
  const listeners = new Set<() => void>();
  let order: readonly string[] = [];
  const notify = () => listeners.forEach((listener) => listener());
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    order: () => order,
    node: (id: string) => nodes.get(id) ?? null,
    set(id: string, node: ReactNode) {
      if (!nodes.has(id)) order = [...order, id];
      nodes.set(id, node);
      notify();
    },
    remove(id: string) {
      nodes.delete(id);
      order = order.filter((entry) => entry !== id);
      notify();
    },
  };
}

type SheetStore = ReturnType<typeof createSheetStore>;

const SheetContext = createContext<SheetStore | null>(null);

export function SheetHost({ children }: { children: ReactNode }) {
  const [store] = useState(createSheetStore);
  return (
    <SheetContext.Provider value={store}>
      <View style={styles.fill}>
        <Background store={store}>{children}</Background>
        <Layers store={store} />
      </View>
    </SheetContext.Provider>
  );
}

/** The app under the sheets: out of reach for screen readers while one is open. */
function Background({ store, children }: { store: SheetStore; children: ReactNode }) {
  const covered = useSyncExternalStore(store.subscribe, () => store.order().length > 0);
  return (
    <View
      style={styles.fill}
      importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={covered}
    >
      {children}
    </View>
  );
}

function Layers({ store }: { store: SheetStore }) {
  const order = useSyncExternalStore(store.subscribe, store.order);
  return order.map((id) => <Layer key={id} id={id} store={store} />);
}

function Layer({ id, store }: { id: string; store: SheetStore }) {
  const node = useSyncExternalStore(store.subscribe, () => store.node(id));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {node}
    </View>
  );
}

/** Draws its children in the host, above everything that was opened before. */
export function SheetPortal({ children }: { children: ReactNode }) {
  const store = useContext(SheetContext);
  if (!store) throw new Error('SheetPortal needs a SheetHost above it.');
  const id = useId();
  useLayoutEffect(() => store.set(id, children), [store, id, children]);
  useLayoutEffect(() => () => store.remove(id), [store, id]);
  return null;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
