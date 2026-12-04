import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, View, type LayoutChangeEvent } from 'react-native';

/**
 * The laid-out width of a view, for bands that travel a known distance. React
 * Native Web's layout event is not delivered in every environment, so on web
 * the node is measured directly and kept current with a ResizeObserver; native
 * keeps its layout event.
 */
export function useMeasuredWidth() {
  const nodeRef = useRef<ComponentRef<typeof View>>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = nodeRef.current as unknown as HTMLElement | null;
    if (!node?.getBoundingClientRect) return;
    const measure = () => {
      const next = node.getBoundingClientRect().width;
      if (next <= 0) return;
      setWidth((current) => (Math.round(current) === Math.round(next) ? current : next));
    };
    measure();
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    return () => observer?.disconnect();
  }, []);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return { nodeRef, width, onLayout: Platform.OS === 'web' ? undefined : onLayout };
}
