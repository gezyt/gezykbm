import * as migration_20261217_014615_initial_mariadb from './20261217_014615_initial_mariadb';
import * as migration_20261217_085538_sso_gezylogin from './20261217_085538_sso_gezylogin';

export const migrations = [
  {
    up: migration_20261217_014615_initial_mariadb.up,
    down: migration_20261217_014615_initial_mariadb.down,
    name: '20261217_014615_initial_mariadb',
  },
  {
    up: migration_20261217_085538_sso_gezylogin.up,
    down: migration_20261217_085538_sso_gezylogin.down,
    name: '20261217_085538_sso_gezylogin'
  },
];
