# Откат и восстановление проекта (Nordic Builder)

Этот документ — практическая инструкция «как вернуться назад» и «как восстановиться с нуля».

Цели:
- быстро откатить код к известной рабочей точке;
- восстановить проект даже если удалённый репозиторий недоступен;
- восстановить не только код, но и runtime-данные (`server-data/`).

## Важная идея

Код и данные — это разные вещи:
- **Код** живёт в git (коммиты/теги).
- **Данные и секреты** обычно живут вне git (папка `server-data/`).

Поэтому для надёжного восстановления нужны **оба** слоя.

## Anti-loss по умолчанию (рекомендуемый режим)

Чтобы «вчерашние» правки не пропадали после `reset/clean/switch`, используйте safe-команды:

```bash
npm run wip:checkpoint -- --label manual
npm run git:safe:reset
npm run git:safe:clean
npm run git:safe -- switch <branch>
npm run git:safe -- checkout <path-or-branch>
```

Что делает `git:safe`:
- если дерево грязное, сначала запускает `wip:checkpoint`;
- сохраняет snapshot в `_wip/checkpoints/<timestamp>-<label>/`;
- и только потом выполняет рискованную git-команду.

Checkpoint содержит:
- `WIP_DIFF.patch`
- `WIP_DIFF_STAGED.patch`
- `UNTRACKED.txt` и архив `UNTRACKED.tar.gz`
- `STATUS.txt`, `HEAD.txt`, `BRANCH.txt`, `META.json`

## Термины

- **Коммит** — сохранённое состояние кода.
- **Тег (safepoint)** — «закладка» на конкретный коммит, чтобы не искать его руками.
- **git bundle** — один файл, содержащий историю репозитория (можно восстановиться без remote).

## Наш safepoint

На проекте зафиксирован тег:
- `safepoint-20260210-192049`

В `_backups/` лежат артефакты:
- `SAFEPOINT_20260210-192049.txt` — что было на момент safepoint (лог/статус/хэш);
- `repo_safepoint_20260210-192049.bundle` — автономный бэкап git-истории;
- `server-data_20260210-192049.tar.gz` — архив runtime-данных.

## Сценарий A: быстрый откат к safepoint (на этом же сервере)

Этот сценарий подходит, если нужно просто вернуть код к «точке, где всё работало».

1) Убедитесь, что нет незакоммиченных правок:

```bash
git status
```

Если есть изменения — либо закоммитьте их, либо сохраните отдельно.

2) Откатить код к safepoint (жёстко):

```bash
git reset --hard safepoint-20260210-192049
```

3) Если нужны именно данные того момента — восстановите `server-data/` из архива:

```bash
rm -rf server-data
mkdir -p server-data
tar -xzf _backups/server-data_20260210-192049.tar.gz
```

4) Проверка:

```bash
npm run build:check
```

## Сценарий B: восстановление проекта с нуля из bundle (без remote)

Подходит, если:
- папка проекта была удалена/повреждена;
- нет доступа к удалённому репозиторию;
- нужно восстановиться из локального файла.

1) Создайте новую папку и восстановите git из bundle:

```bash
mkdir -p /var/www/www-root/data/www/nordic-builder-restored
cd /var/www/www-root/data/www/nordic-builder-restored

git clone /var/www/www-root/data/www/nordic-builder.ru/_backups/repo_safepoint_20260210-192049.bundle .
```

2) Переключитесь на нужную ветку (обычно `master`):

```bash
git checkout master
```

3) Восстановите `server-data/`:

```bash
tar -xzf /var/www/www-root/data/www/nordic-builder.ru/_backups/server-data_20260210-192049.tar.gz
```

4) Установите зависимости и проверьте сборку:

```bash
npm ci
npm run build:check
```

## Сценарий C: откат только одного “куска” изменений

Если проблема только в одном логическом коммите, иногда лучше отменить именно его.

Варианты:
- **Откатить один коммит, сохранив историю** (безопаснее для shared-репо):

```bash
git revert <hash>
```

- **Вернуться назад в истории (переписать историю)** (только если вы точно понимаете последствия, и если это не ломает чужую работу):

```bash
git reset --hard <hash>
```

## Рекомендованный «правильный» процесс перед рискованными изменениями

1) Убедиться, что рабочее дерево чистое:
```bash
git status
```

2) Создать safepoint-тег (новый):
```bash
git tag -a safepoint-YYYYMMDD-HHMMSS -m "Safepoint"
```

3) Создать bundle:
```bash
git bundle create _backups/repo_safepoint_YYYYMMDD-HHMMSS.bundle --all
```

4) Заархивировать `server-data/`:
```bash
tar -czf _backups/server-data_YYYYMMDD-HHMMSS.tar.gz server-data
```

## Примечания по безопасности

- `server-data/` может содержать токены/секреты. Храните архивы `_backups/` в месте с ограниченным доступом.
- Не публикуйте содержимое `_backups/` в открытые репозитории.
