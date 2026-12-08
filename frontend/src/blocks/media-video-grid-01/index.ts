import type { BlockDefinition } from '@/types'
import { mediaVideoGrid01Default } from './data'
import { mediaVideoGrid01Schema } from './schema'
import { MediaVideoGrid01Editor } from './Editor'

export const MediaVideoGrid01: BlockDefinition = {
  id: 'media-video-grid-01',
  name: 'Медиа — Видео сетка',
  category: 'media',
  icon: 'fa-video',
  description: 'Сетка стандартных видео из VK/Rutube/Kinescope.',
  version: '1.0.0',
  tags: ['media', 'video', 'grid'],
  schema: mediaVideoGrid01Schema,
  getDefaultData: () => mediaVideoGrid01Default,
  Editor: MediaVideoGrid01Editor,
}

export default MediaVideoGrid01
