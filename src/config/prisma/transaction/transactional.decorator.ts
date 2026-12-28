import { Inject } from '@nestjs/common';
import { TransactionManager } from './transaction-manager';

type AsyncMethod = (this: unknown, ...args: unknown[]) => Promise<unknown>;

interface TransactionalThis {
  [TRANSACTION_MANAGER_KEY]?: TransactionManager;
}

const TRANSACTION_MANAGER_KEY = Symbol('TRANSACTION_MANAGER_KEY');

const Transactional = (): MethodDecorator => {
  const injectManager = Inject(TransactionManager);

  return function (
    target: object,
    _propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) {
    const origMethod = descriptor.value as AsyncMethod;

    injectManager(target, TRANSACTION_MANAGER_KEY);

    descriptor.value = async function (
      this: TransactionalThis,
      ...args: unknown[]
    ) {
      const transactionManager = this[TRANSACTION_MANAGER_KEY];

      if (!transactionManager) {
        throw new Error(
          'TransactionManager не внедрён. ' +
            'Убедитесь, что класс с @Transactional() управляется контейнером NestJS.',
        );
      }

      return transactionManager.run(() => origMethod.apply(this, args));
    };
  };
};

export { Transactional };
