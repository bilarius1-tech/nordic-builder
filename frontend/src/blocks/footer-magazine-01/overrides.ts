export function getFooterMagazine01ElementOverrides(rawOverrides: any) {
  if (!rawOverrides || typeof rawOverrides !== 'object') return {}
  
  // Новый формат (вложенный) - приоритет
  if (rawOverrides.elements && typeof rawOverrides.elements === 'object') {
    return rawOverrides.elements
  }
  
  // Старый формат (плоский) - слой совместимости
  return {}
}
