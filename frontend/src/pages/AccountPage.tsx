import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { authApiLogout, authApiLoginPassword, authApiMe, authApiRegister, authLoginUrl, authApiAdminSecretLogin, authApiGuestLogin } from '@utils/authApi'
import SiteHeader from '@components/SiteChrome/SiteHeader'
import SiteFooter from '@components/SiteChrome/SiteFooter'

type User = NonNullable<Awaited<ReturnType<typeof authApiMe>>['user']>

export default function AccountPage() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<User | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [adminSecret, setAdminSecret] = useState('')
  const [adminSecretLoading, setAdminSecretLoading] = useState(false)
  const [adminSecretError, setAdminSecretError] = useState<string | null>(null)
  const [guestLoading, setGuestLoading] = useState(false)
  const [guestError, setGuestError] = useState<string | null>(null)
  const [formLoading, setFormLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError(null)

    void authApiMe()
      .then((r) => {
        if (!mounted) return
        setUser(r.user)
      })
      .catch((e: unknown) => {
        if (!mounted) return
        setError(e instanceof Error ? e.message : 'unknown error')
      })
      .finally(() => {
        if (!mounted) return
        setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  const isAdmin = useMemo(() => (user?.role || 'user') === 'admin', [user])

  return (
    <div className="min-h-screen bg-snow">
      <SiteHeader subtitle="Личный кабинет" />

      <main className="container mx-auto px-6 py-10 max-w-3xl">
        <h1 className="text-4xl font-heading font-bold text-night">Кабинет</h1>

        <div className="mt-6 card">
          {loading ? (
            <div className="text-slate">Проверяю вход…</div>
          ) : error ? (
            <div>
              <div className="text-red-600 font-semibold">Ошибка</div>
              <div className="mt-2 text-slate">{error}</div>
            </div>
          ) : user ? (
            <div className="space-y-3">
              <div className="text-slate">Вы вошли через Яндекс.</div>
              <div className="grid gap-2">
                <div>
                  <div className="text-xs text-slate">Имя</div>
                  <div className="font-semibold text-night">{user.name || '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-slate">Email</div>
                  <div className="font-semibold text-night">{user.email || '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-slate">Роль</div>
                  <div className="font-semibold text-night">{user.role}</div>
                </div>
                <div>
                  <div className="text-xs text-slate">Покупки</div>
                  <div className="font-semibold text-night">Скоро</div>
                </div>
              </div>

              <div className="pt-3 flex flex-wrap gap-3">
                {isAdmin ? (
                  <>
                    <Link to="/admin" className="btn btn-primary">Открыть админку</Link>
                    <Link to="/users" className="btn btn-secondary">Пользователи</Link>
                  </>
                ) : (
                  <div className="text-slate">Админка доступна только администратору.</div>
                )}
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    void authApiLogout().finally(() => window.location.reload())
                  }}
                >
                  Выйти
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-slate">Вы не вошли.</div>

              <div className="flex flex-wrap gap-3">
                <a href={authLoginUrl()} className="btn btn-primary">Войти через Яндекс</a>
                <Link to="/" className="btn btn-secondary">Вернуться на главную</Link>
              </div>

              <div className="mt-4">
                <div className="card" style={{ borderColor: '#c3c4c7' }}>
                  <div className="text-sm font-semibold text-night">Гостевой вход (без регистрации)</div>
                  <div className="mt-1 text-xs text-slate">
                    Создаёт анонимную сессию в этом браузере. Подходит для подключения Telegram к форме без аккаунта.
                  </div>
                  <div className="mt-3 grid gap-2">
                    {guestError ? <div className="text-sm text-red-600">{guestError}</div> : null}
                    <button
                      className="btn btn-secondary"
                      disabled={guestLoading}
                      onClick={() => {
                        if (guestLoading) return
                        setGuestLoading(true)
                        setGuestError(null)
                        void authApiGuestLogin(null)
                          .then(() => window.location.reload())
                          .catch((e: unknown) => setGuestError(e instanceof Error ? e.message : 'unknown error'))
                          .finally(() => setGuestLoading(false))
                      }}
                    >
                      {guestLoading ? 'Вхожу…' : 'Продолжить как гость'}
                    </button>
                  </div>
                </div>

                <div className="card" style={{ borderColor: '#c3c4c7' }}>
                  <div className="text-sm font-semibold text-night">Вход админа по ключу (без регистрации)</div>
                  <div className="mt-1 text-xs text-slate">
                    Если на сервере задан <span className="font-mono">NB_ADMIN_SECRET</span>, можно войти одним ключом и использовать функции админа/Telegram.
                  </div>
                  <div className="mt-3 grid gap-2">
                    <input
                      className="w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                      type="password"
                      value={adminSecret}
                      onChange={(e) => setAdminSecret(e.target.value)}
                      placeholder="Вставьте admin secret"
                      autoComplete="current-password"
                    />
                    {adminSecretError ? <div className="text-sm text-red-600">{adminSecretError}</div> : null}
                    <button
                      className="btn btn-primary"
                      disabled={adminSecretLoading}
                      onClick={() => {
                        if (adminSecretLoading) return
                        setAdminSecretLoading(true)
                        setAdminSecretError(null)
                        void authApiAdminSecretLogin(adminSecret)
                          .then(() => window.location.reload())
                          .catch((e: unknown) => setAdminSecretError(e instanceof Error ? e.message : 'unknown error'))
                          .finally(() => setAdminSecretLoading(false))
                      }}
                    >
                      {adminSecretLoading ? 'Вхожу…' : 'Войти как админ'}
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    className={tab === 'login' ? 'btn btn-secondary' : 'btn btn-secondary opacity-70'}
                    onClick={() => {
                      setTab('login')
                      setFormError(null)
                    }}
                  >
                    Вход по паролю
                  </button>
                  <button
                    type="button"
                    className={tab === 'register' ? 'btn btn-secondary' : 'btn btn-secondary opacity-70'}
                    onClick={() => {
                      setTab('register')
                      setFormError(null)
                    }}
                  >
                    Регистрация
                  </button>
                </div>

                <div className="mt-3 grid gap-3">
                  {tab === 'register' ? (
                    <div>
                      <div className="text-xs text-slate">Имя (необязательно)</div>
                      <input
                        className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Иван"
                        autoComplete="name"
                      />
                    </div>
                  ) : null}

                  <div>
                    <div className="text-xs text-slate">Email</div>
                    <input
                      className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                    />
                  </div>

                  <div>
                    <div className="text-xs text-slate">Пароль</div>
                    <input
                      type="password"
                      className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Минимум 8 символов"
                      autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                    />
                  </div>

                  {formError ? (
                    <div className="text-sm text-red-600">{formError}</div>
                  ) : null}

                  <div className="flex flex-wrap gap-3">
                    <button
                      className="btn btn-primary"
                      disabled={formLoading}
                      onClick={() => {
                        if (formLoading) return
                        setFormLoading(true)
                        setFormError(null)

                        const run = async () => {
                          if (tab === 'register') {
                            await authApiRegister(email, password, name || null)
                          } else {
                            await authApiLoginPassword(email, password)
                          }
                        }

                        void run()
                          .then(() => window.location.reload())
                          .catch((e: unknown) => setFormError(e instanceof Error ? e.message : 'unknown error'))
                          .finally(() => setFormLoading(false))
                      }}
                    >
                      {tab === 'register' ? 'Зарегистрироваться' : 'Войти'}
                    </button>
                  </div>

                  <div className="text-xs text-slate">
                    Вход нужен для будущих покупок (экспорт/импорт) и облачных функций.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 card">
          <h2 className="text-xl font-heading font-bold text-night">Статус</h2>
          <p className="mt-2 text-slate">
            Сейчас это минимальный кабинет: авторизация через Яндекс, сессия и роль.
            Дальше сюда добавим: покупки экспорта/импорта, проекты в облаке.
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
