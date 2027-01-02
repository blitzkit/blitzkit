import { uniq } from "lodash-es";
import { ClientProvider } from "./clientProvider";

export class MixedProvider extends ClientProvider {
  constructor(private providers: ClientProvider[]) {
    super();
  }

  async versions() {
    const versions = await Promise.all(
      this.providers.map((provider) => provider.versions()),
    );

    return uniq(versions.flat()).sort(Bun.semver.order);
  }
}
