import { useEditorStore } from '@store/editorStore'
import NbIcon from '@components/UI/NbIcon'

interface FavoritesModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function FavoritesModal({ isOpen, onClose }: FavoritesModalProps) {
  const { project, addBlockFromFavorite, removeFromFavorites } = useEditorStore()

  if (!isOpen) return null

  const favorites = project?.favoriteBlocks || []

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-night/50 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-nordic-lg max-w-4xl w-full max-h-[80vh] overflow-hidden">
        {/* Заголовок */}
        <div className="px-6 py-4 border-b border-light-gray flex items-center justify-between">
          <h2 className="text-xl font-heading font-bold text-night">
            <NbIcon icon="fa-star" className="w-5 h-5 text-wood mr-2 inline-block" />
            Избранные блоки
          </h2>
          <button
            onClick={onClose}
            className="text-slate hover:text-night transition"
          >
            <NbIcon icon="fa-times" className="w-5 h-5" />
          </button>
        </div>

        {/* Содержимое */}
        <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
          {favorites.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-24 h-24 bg-light-gray rounded-full flex items-center justify-center mx-auto mb-4">
                <NbIcon icon="fa-star" className="w-10 h-10 text-slate" />
              </div>
              <h3 className="text-lg font-semibold text-night mb-2">
                Здесь пока пусто
              </h3>
              <p className="text-slate text-sm max-w-md mx-auto">
                Сохраняйте понравившиеся блоки в избранное, чтобы быстро использовать их в других проектах
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {favorites.map((favorite) => (
                <div
                  key={favorite.id}
                  className="border border-light-gray rounded-lg p-4 hover:shadow-nordic transition group"
                >
                  {/* Превью */}
                  <div className="aspect-video bg-light-gray rounded mb-3 flex items-center justify-center overflow-hidden">
                    {favorite.thumbnail ? (
                      <img 
                        src={favorite.thumbnail} 
                        alt={favorite.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-4xl">📄</span>
                    )}
                  </div>

                  {/* Информация */}
                  <div className="mb-3">
                    <h4 className="font-semibold text-night mb-1">{favorite.name}</h4>
                    <p className="text-xs text-slate">
                      {favorite.type} • {new Date(favorite.createdAt).toLocaleDateString('ru-RU')}
                    </p>
                  </div>

                  {/* Действия */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        addBlockFromFavorite(favorite.id)
                        onClose()
                      }}
                      className="flex-1 px-3 py-2 bg-pine text-white rounded-lg hover:bg-pine/90 transition text-sm font-medium"
                    >
                      <NbIcon icon="fa-plus" className="w-4 h-4 mr-2 inline-block" />
                      Добавить
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Удалить "${favorite.name}" из избранного?`)) {
                          removeFromFavorites(favorite.id)
                        }
                      }}
                      className="px-3 py-2 border border-light-gray rounded-lg hover:bg-light-gray transition text-sm"
                      title="Удалить"
                    >
                      <NbIcon icon="fa-trash" className="w-4 h-4 text-slate" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
