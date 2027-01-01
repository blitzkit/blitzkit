export abstract class ClientProvider {
  abstract versions(): Promise<string[]>;
}
