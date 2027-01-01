export class RetryableMessageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);

    this.name = RetryableMessageError.name;
  }
}
