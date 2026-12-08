import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { authApiSeedDemoUsers, authApiUsersList } from '@utils/authApi'

type Row = Awaited<ReturnType<typeof authApiUsersList>>['users'][number]

export default function UsersPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [users, setUsers] = useState<Row[]>([])
  const [page, setPage] = useState(1)
  const [limit] = useState(25)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError(null)

    const offset = Math.max(0, (page - 1) * limit)
    void authApiUsersList(limit, offset)
      .then((r) => {
        if (!mounted) return
        setUsers(r.users || [])
        setTotal(typeof r.total === 'number' ? r.total : 0)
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
  }, [page, limit])

  return (
    <div className="min-h-screen bg-snow">
      <header className="bg-white shadow-nordic">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition">
            <div className="w-10 h-10 bg-pine rounded-lg flex items-center justify-center text-white font-bold text-xl">N</div>
            <div>
              <div className="text-2xl font-heading font-bold text-night">Nordic Builder</div>
              <div className="text-xs text-slate">Пользователи</div>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/admin" className="btn btn-secondary">Админка</Link>
            <Link to="/account" className="btn btn-primary">Кабинет</Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-10 max-w-6xl">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-heading font-bold text-night">Пользователи</h1>
            <p className="mt-2 text-slate">Список доступен только администратору.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="btn btn-secondary"
              disabled={loading}
              onClick={() => {
                if (loading) return
                setLoading(true)
                setError(null)
                void authApiSeedDemoUsers(3)
                  .then(() => authApiUsersList(limit, Math.max(0, (page - 1) * limit)))
                  .then((r) => {
                    setUsers(r.users || [])
                    setTotal(typeof r.total === 'number' ? r.total : 0)
                  })
                  .catch((e: unknown) => setError(e instanceof Error ? e.message : 'unknown error'))
                  .finally(() => setLoading(false))
              }}
            >
              + Демо
            </button>
            <div className="text-sm text-slate">Всего: {total}</div>
          </div>
        </div>

        <div className="mt-6 card overflow-x-auto">
          {loading ? (
            <div className="text-slate">Загрузка…</div>
          ) : error ? (
            <div>
              <div className="text-red-600 font-semibold">Ошибка</div>
              <div className="mt-2 text-slate">{error}</div>
              <div className="mt-3 text-xs text-slate">Если видите 403/forbidden — вы не админ, либо не вошли.</div>
            </div>
          ) : users.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate border-b border-light-gray">
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Имя</th>
                  <th className="py-2 pr-3">Роль</th>
                  <th className="py-2 pr-3">Провайдеры</th>
                  <th className="py-2 pr-3">Создан</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-light-gray/60 last:border-b-0">
                    <td className="py-2 pr-3 tabular-nums">{u.id}</td>
                    <td className="py-2 pr-3 font-medium text-night">{u.email || '—'}</td>
                    <td className="py-2 pr-3">{u.name || '—'}</td>
                    <td className="py-2 pr-3">
                      <span className={
                        'px-2 py-1 rounded text-xs font-semibold ' +
                        (u.role === 'admin' ? 'bg-night/10 text-night' : 'bg-light-gray text-slate')
                      }>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2 pr-3">
                      <div className="flex flex-wrap gap-2">
                        {u.providers?.yandex ? (
                          <span className="px-2 py-1 rounded bg-pine/10 text-pine text-xs font-semibold">Yandex</span>
                        ) : null}
                        {u.providers?.password ? (
                          <span className="px-2 py-1 rounded bg-amber-100 text-amber-900 text-xs font-semibold">Password</span>
                        ) : null}
                        {!u.providers?.yandex && !u.providers?.password ? (
                          <span className="text-xs text-slate">—</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="py-2 pr-3 text-xs text-slate tabular-nums">{u.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-slate">Пока нет пользователей.</div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            className="btn btn-secondary"
            disabled={loading || page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ← Назад
          </button>
          <div className="text-xs text-slate">Страница {page} • limit {limit}</div>
          <button
            className="btn btn-secondary"
            disabled={loading || page * limit >= total}
            onClick={() => setPage((p) => p + 1)}
          >
            Вперёд →
          </button>
        </div>
      </main>
    </div>
  )
}
