import {
  elementScroll,
  observeElementOffset,
  observeElementRect,
  Virtualizer,
  type VirtualItem,
} from '@tanstack/react-virtual';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

export function useVirtualList(params: {
  count: number;
  scrollRef: RefObject<HTMLDivElement | null>;
  estimateSize?: number;
  overscan?: number;
}) {
  const { count, scrollRef, estimateSize = 72, overscan = 8 } = params;
  const instanceRef = useRef<Virtualizer<HTMLDivElement, Element> | null>(null);
  const [snapshot, setSnapshot] = useState<{ items: VirtualItem[]; totalSize: number }>({
    items: [],
    totalSize: 0,
  });

  useEffect(() => {
    const instance = new Virtualizer<HTMLDivElement, Element>({
      count: 0,
      getScrollElement: () => scrollRef.current,
      estimateSize: () => estimateSize,
      overscan,
      observeElementRect,
      observeElementOffset,
      scrollToFn: elementScroll,
      onChange: (inst) => {
        setSnapshot({ items: inst.getVirtualItems(), totalSize: inst.getTotalSize() });
      },
    });
    instanceRef.current = instance;
    const cleanup = instance._didMount();
    instance._willUpdate();
    return () => {
      cleanup();
      instanceRef.current = null;
    };
  }, [estimateSize, overscan, scrollRef]);

  useEffect(() => {
    const instance = instanceRef.current;
    if (!instance) return;
    instance.setOptions({
      ...instance.options,
      count,
      estimateSize: () => estimateSize,
      overscan,
    });
    instance._willUpdate();
    setSnapshot({ items: instance.getVirtualItems(), totalSize: instance.getTotalSize() });
  }, [count, estimateSize, overscan]);

  const measureElement = useCallback((el: Element | null) => {
    instanceRef.current?.measureElement(el);
  }, []);

  const scrollToIndex = useCallback((index: number, align: 'center' | 'end' = 'end') => {
    instanceRef.current?.scrollToIndex(index, { align });
  }, []);

  return {
    virtualItems: snapshot.items,
    totalSize: snapshot.totalSize,
    measureElement,
    scrollToIndex,
  };
}
