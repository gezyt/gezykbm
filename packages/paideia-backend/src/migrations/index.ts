import * as migration_20261217_014615_initial_mariadb from './20261217_014615_initial_mariadb';

export const migrations = [
  {
    up: migration_20261217_014615_initial_mariadb.up,
    down: migration_20261217_014615_initial_mariadb.down,
    name: '20261217_014615_initial_mariadb'
  },
];
