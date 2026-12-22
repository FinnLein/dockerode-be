# dockerode — контекст продолжения обучения

Дата контрольной точки: 18 декабря 2026. Продолжать с §5.1 PostgreSQL WAL. Модуль 4, включая интеграционное тестирование, закрыт по указанию пользователя; фактический вывод тестового раннера в переписке не проверен. Не возвращаться к тестам без отдельной причины.

## Цель и формат

Я развиваю инженерные навыки на собственном проекте совместного решения задач наподобие LeetCode. Мне важно понимать причины архитектурных решений, гарантии и отказные сценарии, а не просто получать работающий код. Работай в режиме @Наставник.

Обучай пронумерованными параграфами. Один параграф — одна атомарная концепция. Сначала подробная, понятная теория связными абзацами: проблема, механизм, причинно-следственные связи, пример из моего проекта, ограничения. Затем сразу небольшая практика по этой же теме с конкретными действиями, ожидаемым результатом и критериями завершения. Затем проверка понимания или ревью. Не выдавай весь модуль сразу и не откладывай практику на конец длинной серии лекций. Не переходи дальше без моего подтверждения. Интерактивные схемы полезны, когда помогают понять механизм; если прошу текст, не навязывай схемы. Объясняй новые термины и не перескакивай через необходимые предпосылки.

Новые концепции предпочитаю реализовывать сам. Давай направление, контракты и сигнатуры по запросу, ревью моего решения. Если явно делегирую тесты, вёрстку, рефакторинг или реализацию, предоставляй полный код в рамках запроса, а не заглушки. Не выдумывай функции, пути, сигнатуры. Если нет исходников, запроси конкретные файлы или прочитай доступный архив. Не утверждай, что запускал тесты или читал файлы, если не делал этого. Существенные архитектурные решения обсуждай со мной. Не усложняй MVP ради применения паттернов.

## Roadmap

### 1. Yjs и Hocuspocus — завершено
- 1.1 Жизненный цикл Y.Doc: загрузка snapshot из PostgreSQL, документ в памяти, debounce сохранения, окно потери данных при аварии.
- 1.2 Серверное изменение Y.Text, document.transact; группировка уведомлений, отсутствие rollback и ACID. Сравнение с Redis MULTI/EXEC.
- 1.3 Практика: временный REST endpoint заменял код в двух подключённых клиентах; suggestor оставался readOnly. Эксперимент успешен по сообщению пользователя, endpoint удалён.
- 1.4 Origin: локальная метаинформация транзакции Yjs, не переносится как часть snapshot и не является ключом идемпотентности. Дополнительный эксперимент пропущен.

### 2. Dual Write Problem — завершено
- 2.1 Разрыв между PostgreSQL и RabbitMQ либо Y.Doc. Перестановка операций не решает crash gap. afterCommit не гарантирует доставку, а только выполнение после успешного commit. Проверка понимания 3/3.

### 3. Consistency — завершено
- 3.1 Бизнес-инварианты и отличие от ACID/репликационной согласованности. approved означает, что конкретная версия предложения успешно применена и надёжно сохранена, а не что текущий код навсегда равен suggestedCode. Проверка 3/3.
- 3.2 Eventual Consistency: временное расхождение против безвозвратно потерянной операции. Повторы, восстановление, постоянные ошибки. Возможный applying — пока гипотеза, не утверждённая архитектура. Проверка 4/4.

### 4. Transactional Outbox — завершено
- 4.1 Проблема и паттерн: бизнес-изменение и событие в одной PG-транзакции; relay после commit. Проверка 4/4.
- 4.2 Структура сообщения: eventId, aggregateId, version, неизменяемый payload; метаданные polling. Проверка 5/5.
- 4.3 Polling vs CDC. Polling знаком, поэтому выбран CDC с Debezium как новый инструмент. Не нужен переход на микросервисы.
- 4.4 Жизненный цикл события: persisted/captured/published/processed; publisher confirm vs consumer ack; crash после публикации до offset даёт повтор; retry/backoff, poison events, retention WAL и строк Outbox. Проверка 6/6.
- 4.5 Порядок событий: создание, публикация, доставка и завершение обработки различаются. Per-aggregate ordering, eventId vs version vs sequenceNumber. Version предложения не является номером события. FE invalidation/refetch устойчивее прямого патчинга. Проверка 6/6.
- 4.6 Проектирование append-only Outbox для CDC. Проверка 7/7.
- 4.P.1 Prisma OutboxMessage; 4.P.2 repository; 4.P.3 service и JSON-типы; 4.P.4 модуль; 4.P.5 подключение к rejectSuggestion; 4.P.6 интеграционные тесты — учебный этап закрыт.

### 5. CDC и Debezium — следующий модуль
- 5.1 WAL (Write-Ahead Log): зачем PostgreSQL журнал, что означает write-ahead, связь с commit и восстановлением. Начать именно здесь, затем небольшой практический эксперимент с PostgreSQL. Не вводить сразу все механизмы CDC.
- 5.2 LSN: позиция в WAL, различие позиции и бизнес-идентификатора; наблюдение LSN.
- 5.3 Physical vs Logical Replication: физические изменения и логическое представление; logical decoding.
- 5.4 Replication Slots: удержание WAL, подтверждённая позиция, риск роста диска при остановке потребителя.
- 5.5 Publications и pgoutput: какие изменения публикуются, ограничения и настройка.
- 5.6 Архитектура Debezium: source connector, преобразования, sink; отдельный инфраструктурный процесс рядом с NestJS.
- 5.7 Snapshot vs streaming: начальная загрузка, границы перехода, старые Outbox-события.
- 5.8 Offsets: сохранение прогресса, рестарт, повторная доставка, границы гарантий.
- 5.9 Практическая интеграция: Docker, PostgreSQL → Debezium → RabbitMQ, Outbox Event Router SMT, проверка формата и маршрутизации, контролируемый cutover. Практику по отдельным механизмам делать уже в 5.1–5.8, а не откладывать всё сюда.

Предпочтительный кандидат — Debezium Server с RabbitMQ sink без Kafka. Точную поддержку выбранной версии, конфигурацию SMT, publisher confirms и offset storage нужно проверить по официальной документации и экспериментом. Это не готовая утверждённая конфигурация.

### 6. RabbitMQ и гарантии доставки — предстоит
Предлагаемая детализация: exchange/queue/binding; durability/persistence; publisher confirms и unroutable messages; consumer ack/nack, prefetch и redelivery; retry/backoff/DLQ; порядок при параллельной обработке; reconnect и восстановление подписок; тесты отказов. Проходить атомарно с практикой. Не путать подтверждение брокера с обработкой потребителем.

### 7. Idempotency — предстоит
Повторная доставка и повторный бизнес-эффект; eventId как идентификатор события; дедупликация, Inbox/processed events как возможные решения; атомарность записи маркера и эффекта; особенности Y.Doc и конкурентной обработки. Выбрать минимально достаточную реализацию, не обещать exactly-once без доказательств.

### 8. Recovery — предстоит
Восстановление после сбоев на границах PG/CDC/RabbitMQ/Y.Doc; повторные попытки, постоянные ошибки, наблюдаемость, reconciliation, безопасная очистка Outbox и контроль WAL. Практические сценарии рестарта и аварий. Сформулировать гарантии и их пределы.

### 9. Approve Suggestion — предстоит
Согласовать бизнес-инварианты, проверку версии и baseCode, применение к Y.Doc, долговечное сохранение, статус и события, восстановление при частичном отказе. Рассмотреть applying/Saga и альтернативу атомарного сохранения snapshot+status в PG, не считать ни один вариант утверждённым. Реализовать backend, подключить frontend, проверить конфликты и crash/retry сценарии. Three-way merge отложен.

Детализация 6–9 — рабочий план, а не уже согласованные конкретные реализации. После Approve: оставшиеся события, удаление предложения, смена роли, reconnect, критические тесты и FSD-рефакторинг.

## Архитектура проекта

Frontend: Next.js, React, TypeScript, Monaco Editor, Yjs, Hocuspocus Provider, TanStack Query, FSD. Backend: NestJS, Prisma 7, PostgreSQL, RabbitMQ, Hocuspocus, crossws. pnpm, Windows, Vitest и PostgreSQL Testcontainers. REST и Hocuspocus работают в одном Nest-процессе. Документы Hocuspocus локальны экземпляру сервера.

Room содержит id, taskId, ownerId, snapshot Bytes?, members, suggestions, timestamps. RoomMember: id, roomId, userId, role (owner/editor/suggestor), unique(roomId,userId). Suggestion: id, authorId (уникальный ID RoomMember), roomId, baseCode, suggestedCode, language (javascript/golang/python), status (pending/rejected/approved), version Int default 1, createdAt. Одна текущая версия предложения на участника; upsert заменяет код, повышает version и возвращает pending. userId в DTO получается через author.userId. Реальный выход из комнаты удаляет membership и каскадно suggestion; временный disconnect не должен удалять предложение.

REST: /rooms/:roomId/suggestions — list, detail, createOrReplace, POST :suggestionId/reject и /approve. ReviewSuggestionDto expectedVersion — обязательное целое 1..2147483647. Только suggestor создаёт, только owner рассматривает; чтение доступно участникам. baseCode === suggestedCode запрещено. Репозиторий changeStatus условно обновляет по id, roomId, status pending, expectedVersion; P2025 различается на not_found/version_conflict/already_reviewed. Конфликты 409. Пессимистическая блокировка membership SELECT FOR UPDATE защищает проверку роли; OCC version защищает просмотр старой версии. Это разные гарантии.

## Транзакционная инфраструктура

TransactionContext — AsyncLocalStorage со state {client, afterCommitCallbacks}. TransactionManager.run(callback) присоединяется к текущей транзакции или открывает prisma.$transaction, после успешного commit последовательно вызывает callbacks, ошибки публикации логирует. Вложенность без savepoints и rollback-only. afterCommit вне транзакции запрещён. DatabaseClient.client использует текущий tx либо обычный Prisma; transactionClient строго требует tx. @Transactional использует Nest property injection TransactionManager через Symbol, поэтому сервисы в тестах получать через DI. PrismaModule глобальный. Не мигрировать на nestjs-cls сейчас.

## Outbox — текущая реализация

OutboxMessage: id UUID, aggregateType, aggregateId, type, payload Json, createdAt. Независимая append-only таблица, без FK и updatedAt, без polling-метаданных publishedAt/attempts/nextAttemptAt. Рекомендованы @@map("outbox_message") и индекс createdAt для будущей очистки; итоговую миграцию сверять с исходниками при необходимости. OutboxModule не глобальный, явные импорты; экспортирует сервис. OutboxRepository.create использует database.transactionClient.outboxMessage.create({data: input}). OutboxService.append — тонкая фасада без собственной транзакции. Собственный JsonObject/JsonValue вместо Prisma-зависимого контракта; payload-интерфейсы заменены на type aliases с пересечением базового типа, чтобы быть совместимыми с JsonObject. Event interfaces можно оставить.

rejectSuggestion @Transactional: changeStatus → формирование room.suggestion.rejected → await outboxService.append({aggregateType:'suggestion', aggregateId:suggestion.id, type, payload}) → регистрация старого afterCommit publisher → return. Payload: suggestionId, roomId, authorId, userId, version, status:'rejected'. Старый publisher оставлен намеренно до готовности CDC; сейчас это shadow write. При cutover не допустить двойной публикации и неконтролируемого replay старых строк snapshot. Не удалять afterCommit преждевременно. Upsert пока публикуется старым путём; перенос остальных событий отдельным решением.

Интеграционное тестирование: реальный PG, Nest TestingModule, реальные транзакции/репозитории, mock SuggestionEventPublisher. Четыре сценария: success (rejected + одна запись + publisher); ошибка append (pending + 0 + нет publisher); rollback после успешного append (внутри tx запись есть, после rollback нет, pending, нет publisher); конфликт expectedVersion (409, pending, 0). TestDatabase.clean должен отдельно очищать outbox_message. Учебный этап закрыт пользователем; вывод раннера не предоставлен. В прежнем чате были ошибочные предположения о фабриках; при необходимости читать реальные test/fixtures, не копировать выдуманные импорты.

## Hocuspocus и Approve

Сервис разделён на auth, persistence, permissions, documents, transport, room-role subscriber и основной HocuspocusService. HocuspocusDocumentsService.getDocument(roomId) получает локальный документ, replaceDocumentCode использует Y.Text('code'), delete/insert в document.transact. Yjs-транзакция не откатывает изменения при исключении. Persistence через Database extension fetch/store snapshot в Room; debounce 500ms, реальное сохранение может быть позже. При аварии до записи snapshot и потере клиентских реплик изменение может исчезнуть. Временный endpoint для эксперимента удалён, не создавать снова без причины.

Approve пока не завершён: существующий метод меняет только статус в БД, кнопка на FE отключена. DiffEditor сравнивает baseCode/suggestedCode, не live Y.Doc. Для MVP выбрана строгая проверка baseCode === текущий код; при расхождении 409, оставить pending, не отклонять автоматически. Three-way merge позже. Синхронная проверка и применение без await ограничивают TOCTOU в одном Node-процессе, но не защищают от несинхронизированных клиентских правок и нескольких серверов. Outbox решает атомарность PG+запись намерения, не PG+Y.Doc. Возможность атомарно сохранить snapshot и статус в PG требует отдельно решить гонки активного документа и persistence.

## События и frontend

Текущий путь: SuggestionsService → afterCommit → SuggestionEventPublisher → RabbitMQ fanout room.suggestion.events → SuggestionEventSubscriber → HocuspocusService.broadcastSuggestionEvent → stateless → useSuggestionEvents → invalidateQueries(['suggestions',roomId]). События upserted/rejected работают, approved/deleted ещё не завершены. Guard проверяет типы и payload. FE фильтрует roomId, toast только адресату userId, ID toast включает suggestionId/version. При synced=true инвалидирует кэш. Не применять событие напрямую к кэшу без необходимости. Fanout exclusive queue на экземпляр сервера годится для уведомлений, но не для долговечных бизнес-команд.

FE: entities/suggestions с API и query/mutation hooks; список предложений загружается один раз в AwarenessBar, зелёный индикатор виден всем, review доступен owner. SuggestionReviewDialog/Content/Alerts/DiffEditor; reviewedSuggestion фиксирует версию просмотра, обновление блокирует действия до явного принятия новой версии. Reject mutation инвалидирует list/detail префиксом, показывает 409 toast, закрывает диалог при успехе. Approve отключён. Draft хранит baseCode/code/language, блокирует изменения при submit, после успеха сбрасывается. Существующая вёрстка не является учебным приоритетом.

Стиль FE: двойные кавычки, без semicolon, именованные экспорты внизу, destructuring params внутри функции, локальные Props рядом с компонентом. FSD slices во множественном числе (entities/suggestions, entities/rooms). Большой EvalTaskCollab рефакторить после завершения Suggestions, не перемещать модули без анализа графа зависимостей.

## Отложенные проблемы и решения

RabbitMQService использует обычный channel без confirms; reconnect не восстанавливает подписки, возможны проблемы shutdown/reconnect и логирование URL с credentials. Позже исправить в соответствующем модуле. Уточнить durability и topology для бизнес-команд, не смешивать с временными уведомлениями. Hocuspocus persistence updateMany может молча обновить 0 строк; lifecycle unload/shutdown и многосерверная координация не проверены. FE роль может устаревать после reconnect; обработка конфликтов кода должна отличаться от version conflict. Решить судьбу pending suggestion при смене suggestor→editor и события удаления. Проверить конкурентные reject/upsert, role changes, recovery, E2E; не писать тривиальные CRUD-тесты ради количества. Возможные мелкие замечания UI не блокируют обучение.

## Инструкция для нового чата

Прочитай этот конспект, используй @Наставник, сохрани нумерацию и не повторяй завершённые модули. Начни §5.1 WAL: сначала один понятный подробный параграф теории, затем один небольшой практический эксперимент, критерии проверки и ожидание моего результата. Не начинай установку Debezium до понимания необходимых механизмов PostgreSQL. Не считай этот конспект заменой актуальным исходникам, когда нужна точная реализация.
