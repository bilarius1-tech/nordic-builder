import type { BlockDefinition } from '@/types'
import { mediaVideoSpotlight01Default } from './data'
import { mediaVideoSpotlight01Schema } from './schema'
import { MediaVideoSpotlight01Editor } from './Editor'

export const MediaVideoSpotlight01: BlockDefinition = {
  id: 'media-video-spotlight-01',
  name: 'Медиа — Видео + текст',
  category: 'media',
  icon: 'fa-circle-play',
  description: 'Ключевое видео с описанием и списком преимуществ.',
  version: '1.0.0',
  tags: ['media', 'video', 'spotlight'],
  schema: mediaVideoSpotlight01Schema,
  getDefaultData: () => mediaVideoSpotlight01Default,
  Editor: MediaVideoSpotlight01Editor,
}

export default MediaVideoSpotlight01
