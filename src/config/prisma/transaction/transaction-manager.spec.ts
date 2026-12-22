import { Logger } from '@nestjs/common';
import type { Prisma } from 'src/generated/prisma/client';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import type { PrismaService } from '../prisma.service';
import { TransactionContext } from './transaction-context';
import { TransactionManager } from './transaction-manager';
import type { TransactionState } from './types';

describe('TransactionManager', () => {
  let context: TransactionContext
  let prisma: {
    $transaction: ReturnType<typeof vi.fn>
  }
  let client: Prisma.TransactionClient
  let transactionManager: TransactionManager

  beforeEach(() => {
    context = new TransactionContext()

    client = {} as Prisma.TransactionClient

    prisma = {
      $transaction: vi.fn()
    }

    prisma.$transaction.mockImplementation(
      (callback: (tx: Prisma.TransactionClient) => Promise<unknown>) => {
        return callback(client)
      }
    )

    transactionManager = new TransactionManager(
      context,
      prisma as unknown as PrismaService
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Управление транзакциями', () => {
    it('должен открывать транзакцию при отсутствии активного контекста', async () => {
      const result = await transactionManager.run(async () => {
        expect(context.getClient()).toBe(client)
        expect(context.getState()?.afterCommitCallbacks).toEqual([])

        return 42
      })

      expect(result).toBe(42)
      expect(prisma.$transaction).toHaveBeenCalledTimes(1)
      expect(context.getClient()).toBeUndefined()
      expect(context.getState()).toBeUndefined()
    })

    it('должен переиспользовать существующую транзакцию', async () => {
      const state: TransactionState = {
        client,
        afterCommitCallbacks: [],
      }

      await context.run(state, async () => {
        const result = await transactionManager.run(() => {
          expect(context.getClient()).toBe(client)
          expect(context.getState()).toBe(state)

          return Promise.resolve(42)
        })

        expect(result).toBe(42)
        expect(prisma.$transaction).not.toHaveBeenCalled()
      })
    })

    it('должен переиспользовать транзакцию при вложенных вызовах run', async () => {
      const result = await transactionManager.run(async () => {
        const state = context.getState()

        expect(context.getClient()).toBe(client)

        return transactionManager.run(() => {
          expect(context.getClient()).toBe(client)
          expect(context.getState()).toBe(state)

          return Promise.resolve(42)
        })
      })

      expect(result).toBe(42)
      expect(prisma.$transaction).toHaveBeenCalledTimes(1)
      expect(context.getState()).toBeUndefined()
    })

    it('должен пробрасывать исключение callback и восстанавливать контекст', async () => {
      const error = new Error('Test error')

      const result = transactionManager.run(() => {
        expect(context.getClient()).toBe(client)

        return Promise.reject(error)
      })

      await expect(result).rejects.toBe(error)

      expect(prisma.$transaction).toHaveBeenCalledTimes(1)
      expect(context.getState()).toBeUndefined()
    })

    it('должен пробрасывать ошибку открытия транзакции без выполнения callback', async () => {
      const error = new Error('Transaction failed')

      prisma.$transaction.mockRejectedValueOnce(error)

      const callback = vi.fn(() => Promise.resolve(42))

      await expect(transactionManager.run(callback)).rejects.toBe(error)

      expect(callback).not.toHaveBeenCalled()
      expect(context.getState()).toBeUndefined()
    })
  })

  describe('After-commit callbacks', () => {
    it('должен запрещать регистрацию callback вне транзакции', () => {
      const callback = vi.fn(() => Promise.resolve())

      expect(() => {
        transactionManager.afterCommit(callback)
      }).toThrow(
        'Невозможно зарегистрировать after-commit callback вне активной транзакции.'
      )

      expect(callback).not.toHaveBeenCalled()
    })

    it('должен регистрировать callback без немедленного выполнения', async () => {
      const callback = vi.fn(() => Promise.resolve())

      await transactionManager.run(async () => {
        transactionManager.afterCommit(callback)

        expect(context.getState()?.afterCommitCallbacks)
          .toEqual([callback])

        expect(callback).not.toHaveBeenCalled()
      })

      expect(callback).toHaveBeenCalledTimes(1)
    })

    it('должен выполнять callback только после успешного коммита', async () => {
      const executionOrder: string[] = []

      prisma.$transaction.mockImplementationOnce(
        async (
          callback: (tx: Prisma.TransactionClient) => Promise<unknown>
        ) => {
          executionOrder.push('transaction:start')

          const result = await callback(client)

          executionOrder.push('transaction:commit')

          return result
        }
      )

      const callback = vi.fn(async () => {
        executionOrder.push('afterCommit')

        expect(context.getState()).toBeUndefined()
        expect(context.getClient()).toBeUndefined()
      })

      const result = await transactionManager.run(async () => {
        executionOrder.push('business:logic')

        transactionManager.afterCommit(callback)

        expect(callback).not.toHaveBeenCalled()

        return 42
      })

      expect(result).toBe(42)
      expect(callback).toHaveBeenCalledTimes(1)

      expect(executionOrder).toEqual([
        'transaction:start',
        'business:logic',
        'transaction:commit',
        'afterCommit',
      ])
    })

    it('не должен выполнять callbacks при откате транзакции', async () => {
      const callback = vi.fn(() => Promise.resolve())
      const error = new Error('Rollback')

      const result = transactionManager.run(async () => {
        transactionManager.afterCommit(callback)

        throw error
      })

      await expect(result).rejects.toBe(error)

      expect(callback).not.toHaveBeenCalled()
      expect(context.getState()).toBeUndefined()
    })

    it('не должен выполнять callbacks при ошибке коммита', async () => {
      const callback = vi.fn(() => Promise.resolve())
      const error = new Error('Commit failed')

      prisma.$transaction.mockImplementationOnce(
        async (
          transactionCallback: (
            tx: Prisma.TransactionClient
          ) => Promise<unknown>
        ) => {
          await transactionCallback(client)

          throw error
        }
      )

      const result = transactionManager.run(async () => {
        transactionManager.afterCommit(callback)

        return 42
      })

      await expect(result).rejects.toBe(error)

      expect(callback).not.toHaveBeenCalled()
      expect(context.getState()).toBeUndefined()
    })

    it('должен выполнять callbacks в порядке регистрации', async () => {
      const executionOrder: string[] = []

      const firstCallback = vi.fn(async () => {
        executionOrder.push('first:start')

        await Promise.resolve()

        executionOrder.push('first:end')
      })

      const secondCallback = vi.fn(async () => {
        executionOrder.push('second:start')

        await Promise.resolve()

        executionOrder.push('second:end')
      })

      await transactionManager.run(async () => {
        transactionManager.afterCommit(firstCallback)
        transactionManager.afterCommit(secondCallback)
      })

      expect(executionOrder).toEqual([
        'first:start',
        'first:end',
        'second:start',
        'second:end',
      ])

      expect(firstCallback).toHaveBeenCalledTimes(1)
      expect(secondCallback).toHaveBeenCalledTimes(1)
    })

    it('должен выполнять callbacks вложенных транзакций только после завершения внешней транзакции', async () => {
      const outerCallback = vi.fn(() => Promise.resolve())
      const innerCallback = vi.fn(() => Promise.resolve())

      await transactionManager.run(async () => {
        transactionManager.afterCommit(outerCallback)

        await transactionManager.run(async () => {
          transactionManager.afterCommit(innerCallback)

          expect(innerCallback).not.toHaveBeenCalled()
        })

        expect(outerCallback).not.toHaveBeenCalled()
        expect(innerCallback).not.toHaveBeenCalled()

        expect(context.getState()?.afterCommitCallbacks).toEqual([
          outerCallback,
          innerCallback,
        ])
      })

      expect(prisma.$transaction).toHaveBeenCalledTimes(1)

      expect(outerCallback).toHaveBeenCalledTimes(1)
      expect(innerCallback).toHaveBeenCalledTimes(1)
    })

    it('должен изолировать callbacks параллельных транзакций', async () => {
      const callbackA = vi.fn(() => Promise.resolve())
      const callbackB = vi.fn(() => Promise.resolve())

      const clientB = {} as Prisma.TransactionClient

      prisma.$transaction
        .mockImplementationOnce(
          (callback: (tx: Prisma.TransactionClient) => Promise<unknown>) => {
            return callback(client)
          }
        )
        .mockImplementationOnce(
          (callback: (tx: Prisma.TransactionClient) => Promise<unknown>) => {
            return callback(clientB)
          }
        )

      const error = new Error('Transaction B rollback')

      const results = await Promise.allSettled([
        transactionManager.run(async () => {
          transactionManager.afterCommit(callbackA)

          await Promise.resolve()

          expect(context.getClient()).toBe(client)

          expect(context.getState()?.afterCommitCallbacks)
            .toEqual([callbackA])

          return 'A'
        }),

        transactionManager.run(async () => {
          transactionManager.afterCommit(callbackB)

          await Promise.resolve()

          expect(context.getClient()).toBe(clientB)

          expect(context.getState()?.afterCommitCallbacks)
            .toEqual([callbackB])

          throw error
        }),
      ])

      expect(results).toEqual([
        {
          status: 'fulfilled',
          value: 'A',
        },
        {
          status: 'rejected',
          reason: error,
        },
      ])

      expect(prisma.$transaction).toHaveBeenCalledTimes(2)
      expect(callbackA).toHaveBeenCalledTimes(1)
      expect(callbackB).not.toHaveBeenCalled()
      expect(context.getState()).toBeUndefined()
    })

    it('должен логировать ошибку callback и продолжать выполнение остальных callbacks', async () => {
      const error = new Error('RabbitMQ unavailable')

      const loggerSpy = vi
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => {})

      const firstCallback = vi.fn(() => Promise.resolve())
      const failedCallback = vi.fn(() => Promise.reject(error))
      const lastCallback = vi.fn(() => Promise.resolve())

      const result = await transactionManager.run(async () => {
        transactionManager.afterCommit(firstCallback)
        transactionManager.afterCommit(failedCallback)
        transactionManager.afterCommit(lastCallback)

        return 42
      })

      expect(result).toBe(42)

      expect(firstCallback).toHaveBeenCalledTimes(1)
      expect(failedCallback).toHaveBeenCalledTimes(1)
      expect(lastCallback).toHaveBeenCalledTimes(1)

      expect(loggerSpy).toHaveBeenCalledTimes(1)

      expect(loggerSpy.mock.calls[0]?.[0]).toEqual(
        expect.stringContaining(error.message)
      )

      expect(context.getState()).toBeUndefined()
    })
  })
})