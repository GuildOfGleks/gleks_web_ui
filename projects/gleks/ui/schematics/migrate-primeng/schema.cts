export interface Schema {
  /** Rules to run, by name (`button,tooltip`). All of them when empty. */
  components?: string;
  /** The folder to migrate, from the workspace root. The whole workspace when empty. */
  path?: string;
  /** Where the report is written. */
  report?: string;
}
