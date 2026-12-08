import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { Suspense, lazy, useEffect } from 'react'
import { useAdminStore } from '@store/adminStore'
import { useGlobalDesign } from '@utils/useGlobalDesign'
import { usePublicSiteHead } from '@utils/usePublicSiteHead'
import SupportChatButtons from '@components/SupportChatButtons'
import { SEO_LANDING_PATHS } from '@/seo/landings'
import { useAuthStore } from '@/store/authStore'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const BlogPage = lazy(() => import('./pages/BlogPage'))
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'))
const EditorPage = lazy(() => import('./pages/EditorPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const UsersPage = lazy(() => import('./pages/UsersPage'))
const ProPage = lazy(() => import('./pages/ProPage'))
const PollPage = lazy(() => import('./pages/PollPage'))
const DocsPage = lazy(() => import('./pages/DocsPage'))
const BlockPreviewsPage = lazy(() => import('./pages/BlockPreviewsPage'))
const TypographySmokePage = lazy(() => import('./pages/TypographySmokePage'))
const ProtoPage = lazy(() => import('./pages/ProtoPage'))
const SeoLandingPage = lazy(() => import('./pages/SeoLandingPage'))
const SeoLandingsIndexPage = lazy(() => import('./pages/SeoLandingsIndexPage'))
const SiteMapPage = lazy(() => import('./pages/SiteMapPage'))
const SeoAuditPage = lazy(() => import('./pages/SeoAuditPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const MediaGalleryModals = lazy(() => import('@components/MediaGallery/MediaGalleryModals'))

const HelpIndexPage = lazy(() => import('./pages/help/HelpIndexPage'))
const HelpQuickStartPage = lazy(() => import('./pages/help/HelpQuickStartPage'))
const HelpPhilosophyPage = lazy(() => import('./pages/help/HelpPhilosophyPage'))
const HelpArchitecturePage = lazy(() => import('./pages/help/HelpArchitecturePage'))
const HelpExportSeoPage = lazy(() => import('./pages/help/HelpExportSeoPage'))
const HelpExportPage = lazy(() => import('./pages/help/HelpExportPage'))
const HelpSeoPrerenderPage = lazy(() => import('./pages/help/HelpSeoPrerenderPage'))
const HelpDesignSystemPage = lazy(() => import('./pages/help/HelpDesignSystemPage'))

function RouteLoading() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center bg-snow">
      <div className="text-center">
        <div className="animate-spin w-10 h-10 border-4 border-pine border-t-transparent rounded-full mx-auto mb-3"></div>
        <div className="text-sm text-slate">Загрузка…</div>
      </div>
    </div>
  )
}

function App() {
  const bootstrapFromPublic = useAdminStore((s) => s.bootstrapFromPublic)
  const refreshMe = useAuthStore((s) => s.refresh)

  // Apply typography/buttons/etc from Global Design on all pages (not only /editor)
  useGlobalDesign()

  useEffect(() => {
    void bootstrapFromPublic()
  }, [bootstrapFromPublic])

  useEffect(() => {
    // Ensure session is loaded (guest or logged-in) after hard reload.
    void refreshMe()
  }, [refreshMe])

  function PublicHead() {
    usePublicSiteHead()
    return null
  }

  return (
    <>
      <BrowserRouter>
        <PublicHead />
        <SupportChatButtons
          maxUrl="https://max.ru/join/EmVxaadn5GxQNTErVmbyRKcQAZDNHjEhxcPQqSTR9wA"
          telegramUrl="https://t.me/nordic_builders"
          maxIconSrc="/max-messenger-sign-logo.svg"
          telegramIconSrc="/telegram.svg"
        />
        <Suspense fallback={<RouteLoading />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/karta-saita" element={<SiteMapPage />} />
            <Route path="/konstruktor-saitov" element={<SeoLandingsIndexPage />} />
            {SEO_LANDING_PATHS.map((p) => (
              <Route key={p} path={p} element={<SeoLandingPage />} />
            ))}
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/editor" element={<EditorPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/pro" element={<ProPage />} />
            <Route path="/poll" element={<PollPage />} />
            <Route path="/docs" element={<DocsPage />} />
            <Route path="/help" element={<HelpIndexPage />} />
            <Route path="/help/quick-start" element={<HelpQuickStartPage />} />
            <Route path="/help/philosophy" element={<HelpPhilosophyPage />} />
            <Route path="/help/architecture" element={<HelpArchitecturePage />} />
            <Route path="/help/export" element={<HelpExportPage />} />
            <Route path="/help/seo-prerender" element={<HelpSeoPrerenderPage />} />
            <Route path="/help/export-seo" element={<HelpExportSeoPage />} />
            <Route path="/help/design-system" element={<HelpDesignSystemPage />} />
            <Route path="/__block-previews" element={<BlockPreviewsPage />} />
            <Route path="/__proto" element={<ProtoPage />} />
            <Route path="/__typography-smoke" element={<TypographySmokePage />} />
            <Route path="/__seo-audit" element={<SeoAuditPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Suspense fallback={null}>
        <MediaGalleryModals />
      </Suspense>
      <Toaster 
        position="bottom-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1A1A1A',
            color: '#F5F5F5',
            borderRadius: '8px',
            padding: '12px 16px',
          },
          success: {
            iconTheme: {
              primary: '#2C5F2D',
              secondary: '#F5F5F5',
            },
          },
        }}
      />
    </>
  )
}

export default App
