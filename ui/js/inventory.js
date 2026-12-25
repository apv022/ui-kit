// Use stable, account-scoped IDs. Labels can change or collide.
// Resolving against current inventory drops stale shortcuts and refreshes labels/actions.
export function resolvePins(ids, inventory) {
  if (!Array.isArray(ids)) return [];
  const available = new Map(inventory.map(item => [item.id, item]));
  return [...new Set(ids)].flatMap(id => available.has(id) ? [available.get(id)] : []);
}

// One display group per installation, one row per capability and scope.
// Repeated observations never imply an authorization decision.
export function groupPermissions(records) {
  const groups = new Map();
  for (const record of records) {
    const {appId, capability, scope} = record;
    if (!groups.has(appId)) groups.set(appId, new Map());
    groups.get(appId).set(JSON.stringify([capability, scope]), record);
  }
  return Array.from(groups, ([appId, rows]) => ({appId, permissions:[...rows.values()]}));
}
