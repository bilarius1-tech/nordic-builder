import React from 'react';
import { useElement } from '@/hooks/useElement';
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver';
import { useEditorStore } from '@/store/editorStore';
import NbIcon from '@components/UI/NbIcon'
import type { 
  Element, 
  TextElement, 
  ButtonElement, 
  ImageElement, 
  IconElement, 
  ContainerElement, 
  SpacerElement 
} from '@/types/elements';

interface ElementRendererProps {
  blockId: string;
  element: Element;
}

/**
 * ElementRenderer - универсальный рендерер элементов
 * Вдохновлён Craft.js архитектурой
 * 
 * Рендерит элементы в зависимости от их типа:
 * - text: заголовки и параграфы
 * - button: кнопки с hover-эффектами
 * - image: изображения с lazy loading
 * - icon: Font Awesome иконки
 * - container: контейнеры с flex/grid
 * - spacer: отступы между элементами
 */
export function ElementRenderer({ blockId, element }: ElementRendererProps) {
  const { isSelected, connectors, actions } = useElement(blockId, element.id);
  const project = useEditorStore((s) => s.project);

  const shadowsEnabled = (project?.globalDesign as any)?.effects?.enableShadows !== false
  
  // Не рендерим невидимые элементы
  if (!element.visible) return null;
  
  // Базовые классы для выделения
  // selectedClass removed (was unused)
  
  switch (element.type) {
    case 'text':
      return <TextElementRenderer element={element} isSelected={isSelected} connectors={connectors} actions={actions} shadowsEnabled={shadowsEnabled} />;
    
    case 'button':
      return <ButtonElementRenderer element={element} isSelected={isSelected} connectors={connectors} actions={actions} shadowsEnabled={shadowsEnabled} />;
    
    case 'image':
      return <ImageElementRenderer element={element} isSelected={isSelected} connectors={connectors} shadowsEnabled={shadowsEnabled} />;
    
    case 'icon':
      return <IconElementRenderer element={element} isSelected={isSelected} connectors={connectors} />;
    
    case 'container':
      return <ContainerElementRenderer blockId={blockId} element={element} isSelected={isSelected} connectors={connectors} shadowsEnabled={shadowsEnabled} />;
    
    case 'spacer':
      return <SpacerElementRenderer element={element} isSelected={isSelected} connectors={connectors} />;
    
    default:
      return (
        <div className="p-4 bg-red-50 border-2 border-red-300 rounded">
          ⚠️ Неизвестный тип элемента: {(element as any).type}
        </div>
      );
  }
}

function toCssLength(value?: number | string): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value === 'number') return `${value}px`
  const v = String(value).trim()
  return v || undefined
}

/**
 * TextElementRenderer - рендер текстовых элементов
 */
function TextElementRenderer({ element, isSelected, connectors, actions, shadowsEnabled }: { 
  element: TextElement; 
  isSelected: boolean; 
  connectors: any;
  actions: any;
  shadowsEnabled: boolean;
}) {
  const Tag = element.props.tag || 'p';
  const canEdit = isSelected;
  const initialHtml = element.content || '';

  const clampPx = (mobilePx?: number, desktopPx?: number) => {
    const d = typeof desktopPx === 'number' && Number.isFinite(desktopPx) ? desktopPx : undefined
    const m = typeof mobilePx === 'number' && Number.isFinite(mobilePx) ? mobilePx : undefined
    if (!d) return undefined
    if (!m || m === d) return `${d}px`

    const min = Math.min(m, d)
    const max = Math.max(m, d)
    // Linear fluid scaling between 360px and 1280px.
    const slope = (max - min) / (1280 - 360)
    const yAxis = min - slope * 360
    const preferred = `calc(${yAxis.toFixed(4)}px + ${(slope * 100).toFixed(4)}vw)`
    return `clamp(${min}px, ${preferred}, ${max}px)`
  }

  const isHeading = String(Tag).toLowerCase().startsWith('h')
  const scaleVar = isHeading ? '--heading-scale' : '--subheading-scale'
  const desktopSize = element.props.fontSize
  const mobileSize = element.props.fontSizeMobile
  const baseSize = clampPx(mobileSize, desktopSize)
  const fontSizeCss = baseSize ? `calc(${baseSize} * var(${scaleVar}, 1))` : undefined
  
  const style: React.CSSProperties = {
    fontFamily: element.props.fontFamily,
    fontSize: fontSizeCss,
    lineHeight: element.props.lineHeight,
    letterSpacing: element.props.letterSpacing ? `${element.props.letterSpacing}px` : undefined,
    color: element.props.color,
    textAlign: element.props.textAlign,
    textTransform: element.props.textTransform,
    textDecoration: element.props.textDecoration,
    textShadow: shadowsEnabled ? element.props.textShadow : undefined,
    maxWidth: element.props.maxWidth ? `${element.props.maxWidth}px` : undefined,
    marginTop: element.props.margin?.[0] ? `${element.props.margin[0]}px` : undefined,
    marginRight: element.props.margin?.[1] ? `${element.props.margin[1]}px` : undefined,
    marginBottom: element.props.margin?.[2] ? `${element.props.margin[2]}px` : undefined,
    marginLeft: element.props.margin?.[3] ? `${element.props.margin[3]}px` : undefined,
    paddingTop: element.props.padding?.[0] ? `${element.props.padding[0]}px` : undefined,
    paddingRight: element.props.padding?.[1] ? `${element.props.padding[1]}px` : undefined,
    paddingBottom: element.props.padding?.[2] ? `${element.props.padding[2]}px` : undefined,
    paddingLeft: element.props.padding?.[3] ? `${element.props.padding[3]}px` : undefined,
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (!canEdit) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      (e.currentTarget as HTMLElement).innerHTML = initialHtml;
      (e.currentTarget as HTMLElement).blur();
      return;
    }

    // Для заголовков/inline-тегов — Enter завершает редактирование.
    const tag = (element.props.tag || '').toLowerCase();
    const isHeading = tag.startsWith('h');
    const isInline = tag === 'span' || tag === 'strong' || tag === 'em';
    if (e.key === 'Enter' && (isHeading || isInline)) {
      e.preventDefault();
      (e.currentTarget as HTMLElement).blur();
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLElement>) => {
    if (!canEdit) return;
    const nextHtml = (e.currentTarget as HTMLElement).innerHTML;
    if (nextHtml === initialHtml) return;

    actions.updateProps(() => ({ content: nextHtml }));
  };

  return (
    <Tag
      ref={connectors.select}
      data-element-id={element.id}
      style={style}
      className={`${isSelected ? 'outline outline-2 outline-blue-500 outline-offset-2' : ''} transition-all cursor-pointer`}
      contentEditable={canEdit}
      suppressContentEditableWarning
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      dangerouslySetInnerHTML={{ __html: initialHtml }}
    />
  );
}

/**
 * ButtonElementRenderer - рендер кнопок
 */
function ButtonElementRenderer({ element, isSelected, connectors, actions, shadowsEnabled }: { 
  element: ButtonElement; 
  isSelected: boolean; 
  connectors: any;
  actions: any;
  shadowsEnabled: boolean;
}) {
  const [isHovered, setIsHovered] = React.useState(false);

  const clampPx = (mobilePx?: number, desktopPx?: number) => {
    const d = typeof desktopPx === 'number' && Number.isFinite(desktopPx) ? desktopPx : undefined
    const m = typeof mobilePx === 'number' && Number.isFinite(mobilePx) ? mobilePx : undefined
    if (!d) return undefined
    if (!m || m === d) return `${d}px`

    const min = Math.min(m, d)
    const max = Math.max(m, d)
    const slope = (max - min) / (1280 - 360)
    const yAxis = min - slope * 360
    const preferred = `calc(${yAxis.toFixed(4)}px + ${(slope * 100).toFixed(4)}vw)`
    return `clamp(${min}px, ${preferred}, ${max}px)`
  }

  const baseSize = clampPx(element.props.fontSizeMobile, element.props.fontSize)
  const fontSizeCss = baseSize ? `calc(${baseSize} * var(--button-scale, 1) * var(--button-size-scale, 1))` : undefined
  
  const style: React.CSSProperties = {
    backgroundColor: isHovered && element.props.hoverBackgroundColor 
      ? element.props.hoverBackgroundColor 
      : element.props.backgroundColor,
    color: isHovered && element.props.hoverTextColor 
      ? element.props.hoverTextColor 
      : element.props.textColor,
    fontSize: fontSizeCss,
    fontWeight: element.props.fontWeight,
    paddingTop: element.props.padding?.[0] ? `${element.props.padding[0]}px` : undefined,
    paddingRight: element.props.padding?.[1] ? `${element.props.padding[1]}px` : undefined,
    paddingBottom: element.props.padding?.[2] ? `${element.props.padding[2]}px` : undefined,
    paddingLeft: element.props.padding?.[3] ? `${element.props.padding[3]}px` : undefined,
    borderRadius: toCssLength(element.props.borderRadius),
    borderWidth: element.props.borderWidth ? `${element.props.borderWidth}px` : undefined,
    borderColor: element.props.borderColor,
    borderStyle: element.props.borderWidth ? 'solid' : 'none',
    boxShadow: shadowsEnabled ? element.props.boxShadow : undefined,
    marginTop: element.props.margin?.[0] ? `${element.props.margin[0]}px` : undefined,
    marginRight: element.props.margin?.[1] ? `${element.props.margin[1]}px` : undefined,
    marginBottom: element.props.margin?.[2] ? `${element.props.margin[2]}px` : undefined,
    marginLeft: element.props.margin?.[3] ? `${element.props.margin[3]}px` : undefined,
    width: element.props.width === 'full' ? '100%' : element.props.width === 'auto' ? 'auto' : `${element.props.width}px`,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    transition: element.props.transition || 'all 0.3s ease',
    transform: isHovered && element.props.hoverTransform ? element.props.hoverTransform : undefined,
    cursor: 'pointer',
  };
  
  const canEdit = isSelected;

  const handleClick = (e: React.MouseEvent) => {
    if (canEdit) {
      e.preventDefault();
      return;
    }
    if (element.props.link) {
      if (element.props.linkType === 'external') {
        window.open(element.props.link, element.props.target || '_self');
      } else if (element.props.linkType === 'scroll') {
        e.preventDefault();
        const targetElement = document.querySelector(element.props.link);
        targetElement?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handleLabelKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
    if (!canEdit) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      (e.currentTarget as HTMLSpanElement).blur();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.currentTarget.textContent = element.props.text || '';
      (e.currentTarget as HTMLSpanElement).blur();
    }
  };

  const handleLabelBlur = (e: React.FocusEvent<HTMLSpanElement>) => {
    if (!canEdit) return;
    const nextText = (e.currentTarget.textContent || '').trim();
    if (nextText === (element.props.text || '')) return;
    actions.updateProps(() => ({ props: { ...element.props, text: nextText } }));
  };
  
  return (
    <button
      ref={connectors.select}
      data-element-id={element.id}
      style={style}
      className={`${isSelected ? 'outline outline-2 outline-blue-500 outline-offset-4' : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
    >
      {element.props.icon && element.props.iconPosition === 'left' && (
        <NbIcon icon={element.props.icon} className="inline-block" />
      )}
      <span
        contentEditable={canEdit}
        suppressContentEditableWarning
        onKeyDown={handleLabelKeyDown}
        onBlur={handleLabelBlur}
      >
        {element.props.text}
      </span>
      {element.props.icon && element.props.iconPosition === 'right' && (
        <NbIcon icon={element.props.icon} className="inline-block" />
      )}
    </button>
  );
}

/**
 * ImageElementRenderer - рендер изображений
 */
function ImageElementRenderer({ element, isSelected, connectors, shadowsEnabled }: { 
  element: ImageElement; 
  isSelected: boolean; 
  connectors: any;
  shadowsEnabled: boolean;
}) {
  const resolveUrl = useAssetUrlResolver();
  const style: React.CSSProperties = {
    width: element.props.width ? `${element.props.width}px` : '100%',
    height: element.props.height ? `${element.props.height}px` : 'auto',
    objectFit: element.props.objectFit,
    borderRadius: toCssLength(element.props.borderRadius),
    boxShadow: shadowsEnabled ? element.props.boxShadow : undefined,
    marginTop: element.props.margin?.[0] ? `${element.props.margin[0]}px` : undefined,
    marginRight: element.props.margin?.[1] ? `${element.props.margin[1]}px` : undefined,
    marginBottom: element.props.margin?.[2] ? `${element.props.margin[2]}px` : undefined,
    marginLeft: element.props.margin?.[3] ? `${element.props.margin[3]}px` : undefined,
    filter: element.props.filter,
    opacity: element.props.opacity,
  };
  
  const img = (
    <img
      ref={connectors.select}
      data-element-id={element.id}
      src={resolveUrl(element.props.src) || 'https://via.placeholder.com/1200x800?text=Loading'}
      alt={element.props.alt || ''}
      style={style}
      loading={element.props.loading || 'lazy'}
      className={`${isSelected ? 'outline outline-2 outline-blue-500 outline-offset-2' : ''} transition-all cursor-pointer`}
    />
  );
  
  // Wrap in link if specified
  if (element.props.link) {
    return (
      <a href={resolveUrl(element.props.link) || element.props.link} target={element.props.linkTarget || '_self'}>
        {img}
      </a>
    );
  }
  
  return img;
}

/**
 * IconElementRenderer - рендер иконок (legacy FA refs через NbIcon)
 */
function IconElementRenderer({ element, isSelected, connectors }: { 
  element: IconElement; 
  isSelected: boolean; 
  connectors: any;
}) {
  const style: React.CSSProperties = {
    color: element.props.color,
    backgroundColor: element.props.backgroundColor,
    borderRadius: toCssLength(element.props.borderRadius),
    padding: typeof element.props.padding === 'number' ? `${element.props.padding}px` : undefined,
    marginTop: element.props.margin?.[0] ? `${element.props.margin[0]}px` : undefined,
    marginRight: element.props.margin?.[1] ? `${element.props.margin[1]}px` : undefined,
    marginBottom: element.props.margin?.[2] ? `${element.props.margin[2]}px` : undefined,
    marginLeft: element.props.margin?.[3] ? `${element.props.margin[3]}px` : undefined,
    transform: element.props.rotation ? `rotate(${element.props.rotation}deg)` : undefined,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  };
  
  const animationClass = element.props.animation === 'spin' 
    ? 'animate-spin' 
    : element.props.animation === 'pulse' 
    ? 'animate-pulse' 
    : '';
  
  return (
    <span
      ref={connectors.select}
      data-element-id={element.id}
      className={`${isSelected ? 'outline outline-2 outline-blue-500 outline-offset-2' : ''} cursor-pointer`}
      style={style}
    >
      <NbIcon icon={`${element.props.iconStyle || 'fas'} ${element.props.icon}`} size={element.props.size} className={animationClass || undefined} />
    </span>
  );
}

/**
 * ContainerElementRenderer - рендер контейнеров с вложенными элементами
 */
function ContainerElementRenderer({ blockId, element, isSelected, connectors, shadowsEnabled }: { 
  blockId: string;
  element: ContainerElement; 
  isSelected: boolean; 
  connectors: any;
  shadowsEnabled: boolean;
}) {
  const style: React.CSSProperties = {
    display: element.props.layout === 'flex' ? 'flex' : element.props.layout === 'grid' ? 'grid' : 'block',
    flexDirection: element.props.direction,
    alignItems: element.props.alignItems,
    justifyContent: element.props.justifyContent,
    gap: element.props.gap ? `${element.props.gap}px` : undefined,
    gridTemplateColumns: element.props.layout === 'grid' && element.props.gridColumns 
      ? `repeat(${element.props.gridColumns}, 1fr)` 
      : undefined,
    backgroundColor: element.props.backgroundColor,
    paddingTop: element.props.padding?.[0] ? `${element.props.padding[0]}px` : undefined,
    paddingRight: element.props.padding?.[1] ? `${element.props.padding[1]}px` : undefined,
    paddingBottom: element.props.padding?.[2] ? `${element.props.padding[2]}px` : undefined,
    paddingLeft: element.props.padding?.[3] ? `${element.props.padding[3]}px` : undefined,
    borderRadius: toCssLength(element.props.borderRadius),
    boxShadow: shadowsEnabled ? element.props.boxShadow : undefined,
    maxWidth: element.props.maxWidth ? `${element.props.maxWidth}px` : undefined,
  };
  
  return (
    <div
      ref={connectors.select}
      data-element-id={element.id}
      style={style}
      className={`${isSelected ? 'outline outline-2 outline-blue-500 outline-offset-2' : ''} transition-all cursor-pointer`}
    >
      {element.children?.map((childElement) => (
        <ElementRenderer 
          key={childElement.id} 
          blockId={blockId}
          element={childElement} 
        />
      ))}
    </div>
  );
}

/**
 * SpacerElementRenderer - рендер отступов
 */
function SpacerElementRenderer({ element, isSelected, connectors }: { 
  element: SpacerElement; 
  isSelected: boolean; 
  connectors: any;
}) {
  const style: React.CSSProperties = {
    height: element.props.height ? `${element.props.height}px` : undefined,
    width: element.props.width || '100%',
  };
  
  return (
    <div
      ref={connectors.select}
      data-element-id={element.id}
      style={style}
      className={`${isSelected ? 'outline outline-2 outline-blue-500 outline-offset-2 bg-blue-50' : ''} cursor-pointer`}
    />
  );
}
