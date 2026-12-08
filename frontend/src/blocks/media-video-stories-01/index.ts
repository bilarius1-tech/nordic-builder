import type { BlockDefinition } from '@/types'
import { mediaVideoStories01Default } from './data'
import { mediaVideoStories01Schema } from './schema'
import { MediaVideoStories01Editor } from './Editor'

export const MediaVideoStories01: BlockDefinition = {
  id: 'media-video-stories-01',
  name: 'Медиа — Видео‑сторис',
  category: 'media',
  icon: 'fa-clapperboard',
  description: 'Горизонтальная лента вертикальных клипов 9:16.',
  version: '1.0.0',
  tags: ['media', 'video', 'stories'],
  schema: mediaVideoStories01Schema,
  getDefaultData: () => mediaVideoStories01Default,
  Editor: MediaVideoStories01Editor,
}

export default MediaVideoStories01
