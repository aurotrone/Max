import fs from "node:fs";
import {
  installDatabaseProcessRole,
  withEngineStoreAdmission,
} from "../infra/database-engine/admission-scope.js";
import { resolveDatabaseEngineSelection } from "../infra/database-engine/config.js";
import { installDatabaseEngineSelection } from "../infra/database-engine/context.js";
import { closeMaxStateDatabaseAsync } from "../state/max-state-db-cache.js";
import { openMaxStateDatabase } from "../state/max-state-db.js";

installDatabaseProcessRole("cli-oneshot");
const config = JSON.parse(fs.readFileSync(process.env.MAX_CONFIG_PATH!, "utf8"));
installDatabaseEngineSelection(await resolveDatabaseEngineSelection(config));
withEngineStoreAdmission(() => openMaxStateDatabase());
await closeMaxStateDatabaseAsync();
