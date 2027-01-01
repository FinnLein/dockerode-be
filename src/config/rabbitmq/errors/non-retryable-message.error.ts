export class NonRetryableMessageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);

    this.name = NonRetryableMessageError.name;
  }
}
