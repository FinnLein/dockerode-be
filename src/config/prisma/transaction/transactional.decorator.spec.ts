import { Injectable } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TransactionManager } from './transaction-manager';
import { Transactional } from './transactional.decorator';

@Injectable()
class TestService {
  private readonly multiplier = 10;

  @Transactional()
  calculate(value: number): Promise<number> {
    return Promise.resolve(value * this.multiplier);
  }

  @Transactional()
  fail(): Promise<never> {
    return Promise.reject(new Error('Test error'));
  }
}

describe('TransactionalDecorator', () => {
  let testModule: TestingModule;
  let testService: TestService;
  let transactionManagerMock: {
    run: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    transactionManagerMock = {
      run: vi.fn().mockImplementation(<T>(callback: () => Promise<T>) => {
        return callback();
      }),
    };

    testModule = await Test.createTestingModule({
      providers: [
        TestService,
        {
          provide: TransactionManager,
          useValue: transactionManagerMock,
        },
      ],
    }).compile();

    testService = testModule.get(TestService);
  });

  afterEach(async () => {
    await testModule.close();
  });

  it('должен выполнять оригинальный метод через TransactionManager', async () => {
    const result = await testService.calculate(5);

    expect(result).toBe(50);
    expect(transactionManagerMock.run).toHaveBeenCalledTimes(1);
    expect(transactionManagerMock.run).toHaveBeenCalledWith(
      expect.any(Function),
    );
  });

  it('должен пробрасывать ошибку оригинального метода', async () => {
    await expect(testService.fail()).rejects.toThrow('Test error');

    expect(transactionManagerMock.run).toHaveBeenCalledTimes(1);
  });

  it('должен выбрасывать ошибку при отсутствии TransactionManager', async () => {
    const service = new TestService();

    await expect(service.calculate(5)).rejects.toThrow(
      'TransactionManager не внедрён.',
    );

    expect(transactionManagerMock.run).not.toHaveBeenCalled();
  });
});
