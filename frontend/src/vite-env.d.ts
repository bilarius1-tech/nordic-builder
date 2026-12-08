/// <reference types="vite/client" />

interface ImportMetaEnv {
	readonly VITE_ALLOW_GOOGLE_FONTS?: string
}

interface ImportMeta {
	readonly env: ImportMetaEnv
}

declare module '*?raw' {
	const content: string
	export default content
}

declare const __NB_ENABLE_GOOGLE_FONTS__: boolean
declare const __NB_GOOGLE_FONTS_CSS2_ORIGIN__: string
declare const __NB_GOOGLE_FONTS_STATIC_ORIGIN__: string
