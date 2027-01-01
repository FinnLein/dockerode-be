export class RabbitMQPublisherOverloadedError extends Error {
  constructor(message: string) {
    super(message);

    this.name = RabbitMQPublisherOverloadedError.name;
  }
}
