 
import { SchemaField } from '@/types'
import { TextFieldRenderer } from './TextFieldRenderer'
import { TextareaFieldRenderer } from './TextareaFieldRenderer'
import { RichTextFieldRenderer } from './RichTextFieldRenderer'
import { SelectFieldRenderer } from './SelectFieldRenderer'
import { BooleanFieldRenderer } from './BooleanFieldRenderer'
import { ColorFieldRenderer } from './ColorFieldRenderer'
import { ImageFieldRenderer } from './ImageFieldRenderer'
import { FileFieldRenderer } from './FileFieldRenderer'
import { IconFieldRenderer } from './IconFieldRenderer'
import { LinkFieldRenderer } from './LinkFieldRenderer'
import { SpacingFieldRenderer } from './SpacingFieldRenderer'
import { ObjectGroupFieldRenderer } from './ObjectGroupFieldRenderer'
import { RepeaterFieldRenderer } from './RepeaterFieldRenderer'
import { NumberFieldRenderer } from './NumberFieldRenderer'
import { ProjectFormFieldRenderer } from './ProjectFormFieldRenderer'

interface SchemaFieldRendererProps {
  fieldKey: string
  field: SchemaField
  value: any
  onChange: (value: any) => void
  disabled?: boolean // 🔥 NEW: Для disabledIf
  rootData?: any
  uiVariant?: 'default' | 'compact'
}

/**
 * Универсальный рендерер полей на основе schema
 * Автоматически выбирает нужный компонент по типу поля
 */
export const SchemaFieldRenderer: React.FC<SchemaFieldRendererProps> = ({
  fieldKey,
  field,
  value,
  onChange,
  disabled = false,
  rootData,
  uiVariant = 'default',
}) => {
  switch (field.type) {
    case 'text':
      return <TextFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} uiVariant={uiVariant} />

    case 'textarea':
      return <TextareaFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} uiVariant={uiVariant} />

    case 'richtext':
      return <RichTextFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} />

    case 'select':
      return (
        <SelectFieldRenderer
          fieldKey={fieldKey}
          field={field}
          value={value}
          onChange={onChange}
          disabled={disabled}
          uiVariant={uiVariant}
          rootData={rootData}
        />
      )

    case 'boolean':
      return <BooleanFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} uiVariant={uiVariant} />

    case 'color':
      return <ColorFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} uiVariant={uiVariant} />

    case 'image':
      return <ImageFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} />

    case 'file':
      return <FileFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} />

    case 'icon':
      return <IconFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} />

    case 'link':
      return <LinkFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} />

    case 'number':
      return <NumberFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} uiVariant={uiVariant} />

    case 'spacing':
      return <SpacingFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} uiVariant={uiVariant} />

    case 'group':
    case 'object':
      return (
        <ObjectGroupFieldRenderer
          fieldKey={fieldKey}
          field={field}
          value={value}
          rootData={rootData ?? {}}
          onChange={onChange}
          disabled={disabled}
          uiVariant={uiVariant}
          renderField={({ fieldKey, field, value, onChange, disabled, rootData }) => (
            <SchemaFieldRenderer
              fieldKey={fieldKey}
              field={field}
              value={value}
              onChange={onChange}
              disabled={disabled}
              rootData={rootData}
              uiVariant={uiVariant}
            />
          )}
        />
      )

    // TODO: Доработать repeater
    case 'repeater':
      return (
        <RepeaterFieldRenderer
          fieldKey={fieldKey}
          field={field}
          value={value}
          rootData={rootData ?? {}}
          onChange={onChange}
          disabled={disabled}
          renderField={({ fieldKey, field, value, onChange, disabled, rootData }) => (
            <SchemaFieldRenderer
              fieldKey={fieldKey}
              field={field}
              value={value}
              onChange={onChange}
              disabled={disabled}
              rootData={rootData}
              uiVariant={uiVariant}
            />
          )}
        />
      )

    case 'projectForm':
      return <ProjectFormFieldRenderer field={field} value={value} onChange={onChange} disabled={disabled} />

    default:
      console.error(`❌ [SchemaFieldRenderer] Неизвестный тип поля: ${field.type}`)
      return (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-[13px] text-red-800">
          Неизвестный тип поля: {field.type}
        </div>
      )
  }
}
