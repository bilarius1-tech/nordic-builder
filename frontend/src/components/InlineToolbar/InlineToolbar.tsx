import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { resolveTokensFromGlobalDesign } from '@/utils/designTokens';
import type { InlineAction, ElementType, Element, TextElement, ButtonElement, ImageElement, IconElement, ContainerElement } from '@/types/elements';
import NbIcon from '@/components/UI/NbIcon';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeftRight,
  ArrowUpDown,
  Bold,
  Crop,
  Grid3X3,
  Image,
  Italic,
  Link2,
  Palette,
  Plus,
  RotateCw,
  Shapes,
  SlidersHorizontal,
  Type,
  Underline,
} from 'lucide-react';

interface InlineToolbarProps {
  elementId: string;
  elementType: ElementType;
}

/**
 * InlineToolbar - панель инструментов для быстрого редактирования
 * Вдохновлён Editor.js inline toolbar
 * 
 * Показывается при выборе элемента, предоставляет быстрый доступ:
 * - Text: Bold, Italic, Link, Alignment
 * - Button: Icon picker, Link editor
 * - Image: Replace, Crop, Filters
 * - Container: Layout switch
 */
export function InlineToolbar({ elementId, elementType }: InlineToolbarProps) {
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [showButtonColors, setShowButtonColors] = useState(false);
  const [showTextColors, setShowTextColors] = useState(false);
  const [showFontSize, setShowFontSize] = useState(false);
  const [showIconColor, setShowIconColor] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [linkEditor, setLinkEditor] = useState<{ open: boolean; type: 'text' | 'button' | 'image' } | null>(null);
  const selectedElement = useEditorStore(s => s.selectedElement);
  const updateElement = useEditorStore(s => s.updateElement);
  const project = useEditorStore(s => s.project);
  
  useEffect(() => {
    // Позиционируем toolbar над выбранным элементом
    const updatePosition = () => {
      const element = document.querySelector(`[data-element-id="${elementId}"]`);
      if (element) {
        const rect = element.getBoundingClientRect();
        setPosition({
          x: rect.left + rect.width / 2,
          y: rect.top - 50, // 50px выше элемента
        });
      }
    };
    
    updatePosition();
    window.addEventListener('scroll', updatePosition);
    window.addEventListener('resize', updatePosition);
    
    return () => {
      window.removeEventListener('scroll', updatePosition);
      window.removeEventListener('resize', updatePosition);
    };
  }, [elementId]);

  // Клавиатурные шорткаты для текстовых элементов: Ctrl+B/I/U/K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!selectedElement || selectedElement.element.type !== 'text') return;
      const { blockId } = selectedElement;
      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;
      if (['b','i','u','k'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
      switch (e.key.toLowerCase()) {
        case 'b': {
          updateElement(blockId, elementId, (el: Element) => {
            if (el.type !== 'text') return {};
            const t = el as TextElement;
            return { type: 'text', content: toggleFormat(t.content || '', 'bold') };
          });
          break;
        }
        case 'i': {
          updateElement(blockId, elementId, (el: Element) => {
            if (el.type !== 'text') return {};
            const t = el as TextElement;
            return { type: 'text', content: toggleFormat(t.content || '', 'italic') };
          });
          break;
        }
        case 'u': {
          updateElement(blockId, elementId, (el: Element) => {
            if (el.type !== 'text') return {};
            const t = el as TextElement;
            return { type: 'text', content: toggleFormat(t.content || '', 'underline') };
          });
          break;
        }
        case 'k': { // link
          const url = window.prompt('Введите ссылку (http..., #anchor):') || '';
          updateElement(blockId, elementId, (el: Element) => {
            if (el.type !== 'text') return {};
            const t = el as TextElement;
            return { type: 'text', content: applyLink(t.content || '', url) };
          });
          break;
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedElement, elementId, updateElement]);
  
  if (!position) return null;
  
  return (
    <>
    <div
      className="fixed z-50 bg-gray-900 text-white rounded-lg shadow-xl px-2 py-1.5 flex items-center gap-1"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translateX(-50%)',
      }}
    >
      {elementType === 'text' && (
        <TextToolbar 
          onAction={(action) => {
            if (!selectedElement) return;
            const { blockId } = selectedElement;
            if (action === 'align-left' || action === 'align-center' || action === 'align-right') {
              const align = action === 'align-left' ? 'left' : action === 'align-center' ? 'center' : 'right';
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type !== 'text') return {};
                const t = el as TextElement;
                return { type: 'text', props: { ...t.props, textAlign: align } };
              });
              return;
            }
            if (action === 'bold' || action === 'italic' || action === 'underline') {
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type !== 'text') return {};
                const t = el as TextElement;
                return { type: 'text', content: toggleFormat(t.content || '', action) };
              });
              return;
            }
            if (action === 'link') {
              setLinkEditor({ open: true, type: 'text' });
              return;
            }
            if (action === 'clear-format') {
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type !== 'text') return {};
                const t = el as TextElement;
                return { type: 'text', content: stripFormatting(t.content || '') };
              });
            }
          }}
          onToggleColors={() => {
            setShowTextColors(v => !v);
            setShowFontSize(false);
          }}
          onToggleFontSize={() => {
            setShowFontSize(v => !v);
            setShowTextColors(false);
          }}
        />
      )}
      {elementType === 'button' && (
        <ButtonToolbar onAction={(action) => {
          if (!selectedElement) return;
          const { blockId } = selectedElement;
          if (action === 'edit-link') {
            setLinkEditor({ open: true, type: 'button' });
          } else if (action === 'add-icon') {
            const icon = window.prompt('Класс иконки (например, fa-rocket):') || '';
            const posInput = window.prompt('Позиция иконки (left/right):', 'right') || 'right';
            const iconPosition: ButtonElement['props']['iconPosition'] = posInput === 'left' ? 'left' : 'right';
            updateElement(blockId, elementId, (el: Element) => {
              if (el.type !== 'button') return {};
              const b = el as ButtonElement;
              return { type: 'button', props: { ...b.props, icon, iconPosition } };
            });
          } else if (action === 'edit-colors') {
            setShowButtonColors(v => !v);
            setShowTextColors(false);
            setShowFontSize(false);
          } else if (action === 'font-size') {
            setShowFontSize(v => !v);
            setShowButtonColors(false);
            setShowTextColors(false);
          }
        }} />
      )}
      {elementType === 'image' && (
        <ImageToolbar onAction={(action) => {
          if (!selectedElement) return;
          const { blockId } = selectedElement;
          if (action === 'replace') {
            const src = window.prompt('URL изображения:') || '';
            updateElement(blockId, elementId, (el: Element) => {
              if (el.type !== 'image') return {};
              const im = el as ImageElement;
              return { type: 'image', props: { ...im.props, src } };
            });
          } else if (action === 'link') {
            setLinkEditor({ open: true, type: 'image' });
          }
        }} />
      )}
      {elementType === 'icon' && (
        <IconToolbar onAction={(action) => {
          if (!selectedElement) return;
          const { blockId } = selectedElement;
          if (action === 'color') {
            setShowIconColor(v => !v);
          } else if (action === 'change-icon') {
            setShowIconPicker(v => !v);
          } else if (action === 'rotate') {
            const current = selectedElement.element;
            const defRot = current.type === 'icon' ? String((current as IconElement).props.rotation || 0) : '0';
            const deg = parseInt(window.prompt('Поворот (градусы):', defRot) || defRot, 10);
            updateElement(blockId, elementId, (el: Element) => {
              if (el.type !== 'icon') return {};
              const ic = el as IconElement;
              return { type: 'icon', props: { ...ic.props, rotation: isNaN(deg) ? 0 : deg } };
            });
          }
        }} />
      )}
      {elementType === 'container' && (
        <ContainerToolbar onAction={(action) => {
          if (!selectedElement) return;
          const { blockId } = selectedElement;
          if (action === 'flex-row') {
            updateElement(blockId, elementId, (el: Element) => {
              if (el.type !== 'container') return {};
              const c = el as ContainerElement;
              return { type: 'container', props: { ...c.props, layout: 'flex', direction: 'row' } };
            });
          } else if (action === 'flex-column') {
            updateElement(blockId, elementId, (el: Element) => {
              if (el.type !== 'container') return {};
              const c = el as ContainerElement;
              return { type: 'container', props: { ...c.props, layout: 'flex', direction: 'column' } };
            });
          } else if (action === 'grid') {
            const cols = parseInt(window.prompt('Кол-во колонок:', '3') || '3', 10);
            updateElement(blockId, elementId, (el: Element) => {
              if (el.type !== 'container') return {};
              const c = el as ContainerElement;
              return { type: 'container', props: { ...c.props, layout: 'grid', gridColumns: isNaN(cols) ? 3 : cols } };
            });
          }
        }} />
      )}
    </div>

    {/* Размер шрифта (text + button) */}
    {(elementType === 'text' || elementType === 'button') && showFontSize && (
      <div
        className="fixed z-50 mt-2 bg-gray-900 text-white rounded-lg shadow-xl px-3 py-2 flex items-center gap-2"
        style={{ left: `${position!.x}px`, top: `${position!.y + 44}px`, transform: 'translateX(-50%)' }}
      >
        <button
          className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-xs"
          title="Уменьшить"
          onClick={() => {
            if (!selectedElement) return;
            const { blockId } = selectedElement;
            updateElement(blockId, elementId, (el: Element) => {
              if (el.type === 'text') {
                const t = el as TextElement;
                const cur = t.props.fontSize || 16;
                return { type: 'text', props: { ...t.props, fontSize: Math.max(10, cur - 2) } };
              }
              if (el.type === 'button') {
                const b = el as ButtonElement;
                const cur = b.props.fontSize || 16;
                return { type: 'button', props: { ...b.props, fontSize: Math.max(10, cur - 2) } };
              }
              return {};
            });
          }}
        >
          −
        </button>

        {getFontSizePresets().map((sz) => (
          <button
            key={sz}
            className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-xs"
            onClick={() => {
              if (!selectedElement) return;
              const { blockId } = selectedElement;
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type === 'text') {
                  const t = el as TextElement;
                  return { type: 'text', props: { ...t.props, fontSize: sz } };
                }
                if (el.type === 'button') {
                  const b = el as ButtonElement;
                  return { type: 'button', props: { ...b.props, fontSize: sz } };
                }
                return {};
              });
            }}
          >
            {sz}
          </button>
        ))}

        <button
          className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-xs"
          title="Увеличить"
          onClick={() => {
            if (!selectedElement) return;
            const { blockId } = selectedElement;
            updateElement(blockId, elementId, (el: Element) => {
              if (el.type === 'text') {
                const t = el as TextElement;
                const cur = t.props.fontSize || 16;
                return { type: 'text', props: { ...t.props, fontSize: Math.min(200, cur + 2) } };
              }
              if (el.type === 'button') {
                const b = el as ButtonElement;
                const cur = b.props.fontSize || 16;
                return { type: 'button', props: { ...b.props, fontSize: Math.min(200, cur + 2) } };
              }
              return {};
            });
          }}
        >
          +
        </button>
      </div>
    )}

    {/* Цвет текста (text + button) */}
    {(elementType === 'text' || elementType === 'button') && showTextColors && (
      <div
        className="fixed z-50 mt-2 bg-gray-900 text-white rounded-lg shadow-xl px-3 py-2 flex items-center gap-2"
        style={{ left: `${position!.x}px`, top: `${position!.y + 44}px`, transform: 'translateX(-50%)' }}
      >
        {getTextColorPresets(project).map((c) => (
          <button
            key={c}
            className="w-6 h-6 rounded border border-white/20"
            style={{ backgroundColor: c }}
            onClick={() => {
              if (!selectedElement) return;
              const { blockId } = selectedElement;
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type === 'text') {
                  const t = el as TextElement;
                  return { type: 'text', props: { ...t.props, color: c } };
                }
                if (el.type === 'button') {
                  const b = el as ButtonElement;
                  return { type: 'button', props: { ...b.props, textColor: c } };
                }
                return {};
              });
            }}
            title={c}
          />
        ))}
        <input
          type="color"
          className="w-8 h-8 rounded border border-white/20"
          onChange={(e) => {
            if (!selectedElement) return;
            const { blockId } = selectedElement;
            const color = e.target.value;
            updateElement(blockId, elementId, (el: Element) => {
              if (el.type === 'text') {
                const t = el as TextElement;
                return { type: 'text', props: { ...t.props, color } };
              }
              if (el.type === 'button') {
                const b = el as ButtonElement;
                return { type: 'button', props: { ...b.props, textColor: color } };
              }
              return {};
            });
          }}
        />
      </div>
    )}
    {/* Палитра цветов для кнопок */}
    {elementType === 'button' && showButtonColors && (
      <div className="fixed z-50 mt-2 bg-gray-900 text-white rounded-lg shadow-xl px-3 py-2 flex items-center gap-2"
        style={{ left: `${position!.x}px`, top: `${position!.y + 44}px`, transform: 'translateX(-50%)' }}
      >
        {getButtonPalettes(project).map((p, idx) => (
          <button
            key={idx}
            title={p.label}
            className="w-6 h-6 rounded border border-white/20"
            style={{ backgroundColor: p.bg }}
            onClick={() => {
              if (!selectedElement) return;
              const { blockId } = selectedElement;
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type !== 'button') return {};
                const b = el as ButtonElement;
                return { type: 'button', props: { ...b.props, backgroundColor: p.bg, textColor: p.fg } };
              });
            }}
          />
        ))}
      </div>
    )}
    {/* Пикер цвета для иконок */}
    {elementType === 'icon' && showIconColor && (
      <div className="fixed z-50 mt-2 bg-gray-900 text-white rounded-lg shadow-xl px-3 py-2 flex items-center gap-2"
        style={{ left: `${position!.x}px`, top: `${position!.y + 44}px`, transform: 'translateX(-50%)' }}
      >
        {['#000000','#1A1A1A','#293ACC','#17E6E6','#2C5F2D','#FFFFFF'].map((c) => (
          <button key={c} className="w-6 h-6 rounded border border-white/20" style={{ backgroundColor: c }}
            onClick={() => {
              if (!selectedElement) return;
              const { blockId } = selectedElement;
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type !== 'icon') return {};
                const ic = el as IconElement;
                return { type: 'icon', props: { ...ic.props, color: c } };
              });
            }}
          />
        ))}
        <input
          type="color"
          className="w-8 h-8 rounded border border-white/20"
          onChange={(e) => {
            if (!selectedElement) return;
            const { blockId } = selectedElement;
            const color = e.target.value;
            updateElement(blockId, elementId, (el: Element) => {
              if (el.type !== 'icon') return {};
              const ic = el as IconElement;
              return { type: 'icon', props: { ...ic.props, color } };
            });
          }}
        />
      </div>
    )}
    {/* Пикер FA-иконок */}
    {elementType === 'icon' && showIconPicker && (
      <div className="fixed z-50 mt-2 bg-gray-900 text-white rounded-lg shadow-xl px-3 py-2 grid grid-cols-6 gap-2"
        style={{ left: `${position!.x}px`, top: `${position!.y + 44}px`, transform: 'translateX(-50%)' }}
      >
        {getFaIcons().map((icn) => (
          <button key={icn} className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-800"
            title={icn}
            onClick={() => {
              if (!selectedElement) return;
              const { blockId } = selectedElement;
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type !== 'icon') return {};
                const ic = el as IconElement;
                return { type: 'icon', props: { ...ic.props, icon: icn } };
              });
            }}
          >
            <NbIcon icon={`fas ${icn}`} size={16} />
          </button>
        ))}
      </div>
    )}
    {/* Линк-редактор */}
    {linkEditor?.open && (
      <div className="fixed z-50 mt-2 bg-gray-900 text-white rounded-lg shadow-xl px-3 py-2 flex items-center gap-2"
        style={{ left: `${position!.x}px`, top: `${position!.y + 44}px`, transform: 'translateX(-50%)' }}
      >
        <input
          placeholder={linkEditor.type === 'text' ? 'http:// или #anchor' : 'http:// или #anchor'}
          className="px-2 py-1 rounded bg-gray-800 text-white text-sm border border-gray-700"
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            const url = (e.target as HTMLInputElement).value || '';
            if (!selectedElement) return;
            const { blockId } = selectedElement;
            if (linkEditor.type === 'text') {
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type !== 'text') return {};
                const t = el as TextElement;
                return { type: 'text', content: applyLink(t.content || '', url) };
              });
            } else if (linkEditor.type === 'button') {
              const linkType: ButtonElement['props']['linkType'] = url.startsWith('http') ? 'external' : url.startsWith('#') ? 'scroll' : 'internal';
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type !== 'button') return {};
                const b = el as ButtonElement;
                return { type: 'button', props: { ...b.props, link: url, linkType } };
              });
            } else if (linkEditor.type === 'image') {
              updateElement(blockId, elementId, (el: Element) => {
                if (el.type !== 'image') return {};
                const im = el as ImageElement;
                return { type: 'image', props: { ...im.props, link: url, linkTarget: url.startsWith('http') ? '_blank' : '_self' } };
              });
            }
            setLinkEditor(null);
          }}
        />
        <button className="px-2 py-1 rounded bg-blue-600 text-white text-xs"
          onClick={() => setLinkEditor(null)}
        >Закрыть</button>
      </div>
    )}
    </>
  );
}

/**
 * TextToolbar - инструменты для текстовых элементов
 */
type TextToolbarExtraProps = {
  onToggleColors: () => void;
  onToggleFontSize: () => void;
};

function TextToolbar({ onAction, onToggleColors, onToggleFontSize }: { onAction: (a: InlineAction) => void } & TextToolbarExtraProps) {
  const handleAction = (action: InlineAction) => onAction(action);

  return (
    <>
      <ToolbarButton icon={<Bold size={16} />} label="Bold" onClick={() => handleAction('bold')} />
      <ToolbarButton icon={<Italic size={16} />} label="Italic" onClick={() => handleAction('italic')} />
      <ToolbarButton icon={<Underline size={16} />} label="Underline" onClick={() => handleAction('underline')} />
      <div className="w-px h-6 bg-gray-700 mx-1" />
      <ToolbarButton icon={<Link2 size={16} />} label="Link" onClick={() => handleAction('link')} />
      <div className="w-px h-6 bg-gray-700 mx-1" />
      <ToolbarButton icon={<AlignLeft size={16} />} label="Left" onClick={() => handleAction('align-left')} />
      <ToolbarButton icon={<AlignCenter size={16} />} label="Center" onClick={() => handleAction('align-center')} />
      <ToolbarButton icon={<AlignRight size={16} />} label="Right" onClick={() => handleAction('align-right')} />
      <div className="w-px h-6 bg-gray-700 mx-1" />
      <ToolbarButton icon={<Type size={16} />} label="Font size" onClick={onToggleFontSize} />
      <ToolbarButton icon={<Palette size={16} />} label="Text color" onClick={onToggleColors} />
    </>
  );
}

/**
 * ButtonToolbar - инструменты для кнопок
 */
function ButtonToolbar({ onAction }: { onAction: (action: string) => void }) {
  const handleAction = (action: string) => onAction(action);
  
  return (
    <>
      <ToolbarButton 
        icon={<Link2 size={16} />} 
        label="Edit Link" 
        onClick={() => handleAction('edit-link')}
      />
      <ToolbarButton 
        icon={<Shapes size={16} />} 
        label="Add Icon" 
        onClick={() => handleAction('add-icon')}
      />
      <ToolbarButton
        icon={<Type size={16} />}
        label="Font size"
        onClick={() => handleAction('font-size')}
      />
      <ToolbarButton 
        icon={<Palette size={16} />} 
        label="Colors" 
        onClick={() => handleAction('edit-colors')}
      />
    </>
  );
}

/**
 * ImageToolbar - инструменты для изображений
 */
function ImageToolbar({ onAction }: { onAction: (action: string) => void }) {
  const handleAction = (action: string) => onAction(action);
  
  return (
    <>
      <ToolbarButton 
        icon={<Image size={16} />} 
        label="Replace" 
        onClick={() => handleAction('replace')}
      />
      <ToolbarButton 
        icon={<Crop size={16} />} 
        label="Crop" 
        onClick={() => handleAction('crop')}
      />
      <ToolbarButton 
        icon={<SlidersHorizontal size={16} />} 
        label="Filters" 
        onClick={() => handleAction('filters')}
      />
      <ToolbarButton 
        icon={<Link2 size={16} />} 
        label="Link" 
        onClick={() => handleAction('link')}
      />
    </>
  );
}

/**
 * IconToolbar - инструменты для иконок
 */
function IconToolbar({ onAction }: { onAction: (action: string) => void }) {
  const handleAction = (action: string) => onAction(action);
  
  return (
    <>
      <ToolbarButton 
        icon={<Shapes size={16} />} 
        label="Change Icon" 
        onClick={() => handleAction('change-icon')}
      />
      <ToolbarButton 
        icon={<Palette size={16} />} 
        label="Color" 
        onClick={() => handleAction('color')}
      />
      <ToolbarButton 
        icon={<RotateCw size={16} />} 
        label="Rotate" 
        onClick={() => handleAction('rotate')}
      />
    </>
  );
}

/**
 * ContainerToolbar - инструменты для контейнеров
 */
function ContainerToolbar({ onAction }: { onAction: (action: string) => void }) {
  const handleAction = (action: string) => onAction(action);
  
  return (
    <>
      <ToolbarButton 
        icon={<ArrowLeftRight size={16} />} 
        label="Flex Row" 
        onClick={() => handleAction('flex-row')}
      />
      <ToolbarButton 
        icon={<ArrowUpDown size={16} />} 
        label="Flex Column" 
        onClick={() => handleAction('flex-column')}
      />
      <ToolbarButton 
        icon={<Grid3X3 size={16} />} 
        label="Grid" 
        onClick={() => handleAction('grid')}
      />
      <div className="w-px h-6 bg-gray-700 mx-1" />
      <ToolbarButton 
        icon={<Plus size={16} />} 
        label="Add Element" 
        onClick={() => handleAction('add-element')}
      />
    </>
  );
}

/**
 * ToolbarButton - кнопка в toolbar
 */
interface ToolbarButtonProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  isActive?: boolean;
}

function ToolbarButton({ icon, label, onClick, isActive = false }: ToolbarButtonProps) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`
        p-2 rounded hover:bg-gray-800 transition-colors
        ${isActive ? 'bg-blue-600 text-white' : 'text-gray-300'}
      `}
    >
      {icon}
    </button>
  );
}

// ===== Helpers for text formatting =====
function toggleFormat(html: string, action: InlineAction): string {
  // naive full-content toggle
  if (!html) return html;
  if (action === 'bold') return toggleWrap(html, 'strong');
  if (action === 'italic') return toggleWrap(html, 'em');
  if (action === 'underline') return toggleWrap(html, 'u');
  return html;
}

function applyLink(html: string, href: string): string {
  if (!html) return html;
  const stripped = stripTag(html, 'a');
  if (!href) return stripped;
  return `<a href="${href}">${stripped}</a>`;
}

function stripFormatting(html: string): string {
  return ['strong', 'em', 'u', 'a'].reduce((acc, tag) => stripTag(acc, tag), html);
}

function toggleWrap(html: string, tag: string): string {
  const open = new RegExp(`^<${tag}[^>]*>`);
  const close = new RegExp(`</${tag}>$`);
  if (open.test(html) && close.test(html)) {
    return html.replace(open, '').replace(close, '');
  }
  return `<${tag}>${html}</${tag}>`;
}

function stripTag(html: string, tag: string): string {
  const open = new RegExp(`<${tag}[^>]*>`, 'g');
  const close = new RegExp(`</${tag}>`, 'g');
  return html.replace(open, '').replace(close, '');
}

// ===== Palette helpers =====
function getButtonPalettes(project: any): Array<{ bg: string; fg: string; label: string }> {
  const palettes: Array<{ bg: string; fg: string; label: string }> = [
    { bg: '#2C5F2D', fg: '#ffffff', label: 'Forest' },
    { bg: '#1A1A1A', fg: '#ffffff', label: 'Night' },
    { bg: '#293ACC', fg: '#ffffff', label: 'Nordic Blue' },
    { bg: '#17E6E6', fg: '#0E2E2E', label: 'Ocean' },
    { bg: '#FFFFFF', fg: '#1A1A1A', label: 'Light' },
  ];
  const t = resolveTokensFromGlobalDesign(project?.globalDesign)
  if (t?.colors?.primary) palettes.unshift({ bg: t.colors.primary, fg: '#FFFFFF', label: 'Primary' })
  if (t?.colors?.accent) palettes.push({ bg: t.colors.accent, fg: '#FFFFFF', label: 'Accent' })
  return palettes;
}

function getFontSizePresets(): number[] {
  return [12, 14, 16, 18, 20, 24, 28, 32];
}

function getTextColorPresets(project: any): string[] {
  const base = ['#1A1A1A', '#111827', '#334155', '#64748B', '#2C5F2D', '#293ACC', '#17E6E6', '#FFFFFF'];
  const t = resolveTokensFromGlobalDesign(project?.globalDesign)
  const fromTokens = [t?.colors?.primary, t?.colors?.accent, t?.colors?.text, t?.colors?.background].filter(Boolean)
  return Array.from(new Set([...fromTokens, ...base]))
}

// ===== FA Icon picker helpers =====
function getFaIcons(): string[] {
  return [
    'fa-star','fa-heart','fa-rocket','fa-leaf','fa-snowflake','fa-mountain',
    'fa-camera','fa-image','fa-user','fa-users','fa-phone','fa-envelope',
    'fa-check','fa-times','fa-plus','fa-minus','fa-arrow-right','fa-arrow-left'
  ];
}
