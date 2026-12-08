import { useCallback } from 'react';
import { useEditorStore } from '../store/editorStore';
import type { Element } from '../types/elements';

/**
 * useElement Hook
 * 
 * Inspired by Craft.js useNode() pattern.
 * Provides element interaction API for selection, updates, and state.
 * 
 * Usage:
 * ```tsx
 * const { isSelected, connectors, actions } = useElement('title-1');
 * <div ref={connectors.select} className={isSelected ? 'selected' : ''}>
 *   {element.content}
 * </div>
 * ```
 */
export function useElement(blockId: string, elementId: string) {
  const selectedElement = useEditorStore((state) => state.selectedElement);
  const selectElement = useEditorStore((state) => state.selectElement);
  const updateElement = useEditorStore((state) => state.updateElement);

  const isSelected = 
    selectedElement?.blockId === blockId && 
    selectedElement?.elementId === elementId;

  // Connector for selecting element on click
  const connectors = {
    select: useCallback((node: HTMLElement | null) => {
      if (!node) return;
      
      const handleClick = (e: MouseEvent) => {
        e.stopPropagation();
        selectElement(blockId, elementId);
      };
      
      node.addEventListener('click', handleClick);
      return () => node.removeEventListener('click', handleClick);
    }, [blockId, elementId, selectElement])
  };

  // Actions for updating element props
  const actions = {
    updateProps: useCallback((updater: (element: Element) => Partial<Element>) => {
      updateElement(blockId, elementId, updater);
    }, [blockId, elementId, updateElement])
  };

  return {
    isSelected,
    connectors,
    actions
  };
}
