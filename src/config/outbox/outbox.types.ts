import { Prisma } from 'src/generated/prisma/client'
import { JsonObject } from 'src/shared/types'

interface CreateOutboxMessageInput {
	aggregateType: string
	aggregateId: string
	type: string
	payload: Prisma.InputJsonValue
}

interface OutboxEvent {
	aggregateType: string
	aggregateId: string
	type: string
	payload: JsonObject
}

export type { CreateOutboxMessageInput, OutboxEvent }

